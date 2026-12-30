-- Custom plan requests from the pricing page.
-- Safe to run more than once. Adds two columns to sales_leads and one function.

ALTER TABLE public.sales_leads ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'lead';
ALTER TABLE public.sales_leads ADD COLUMN IF NOT EXISTS request TEXT;
ALTER TABLE public.sales_leads ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.sales_leads ADD COLUMN IF NOT EXISTS outlets INT;

-- Visitors send a custom plan request through this function only (they can't read leads).
CREATE OR REPLACE FUNCTION public.submit_custom_plan(
  p_name TEXT, p_business TEXT, p_phone TEXT, p_needs TEXT,
  p_outlets INT DEFAULT NULL, p_email TEXT DEFAULT NULL, p_page TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ph TEXT := public.clean_in_phone(p_phone);
  n TEXT := left(trim(coalesce(p_name, '')), 80);
  b TEXT := left(trim(coalesce(p_business, '')), 120);
  needs TEXT := left(trim(coalesce(p_needs, '')), 2000);
  em TEXT := nullif(left(trim(coalesce(p_email, '')), 160), '');
BEGIN
  IF n = '' OR b = '' OR needs = '' THEN RETURN jsonb_build_object('ok', false, 'error', 'missing'); END IF;
  IF ph IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'bad_phone'); END IF;
  IF em IS NOT NULL AND em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RETURN jsonb_build_object('ok', false, 'error', 'bad_email'); END IF;
  IF (SELECT count(*) FROM public.sales_leads WHERE created_at > now() - interval '1 minute') > 30 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'busy');
  END IF;
  -- same number again within a day: update that request instead of adding a duplicate
  UPDATE public.sales_leads
     SET name = n, business_name = b, request = needs, email = coalesce(em, email),
         outlets = coalesce(greatest(p_outlets, 1), outlets), kind = 'custom', page = left(p_page, 200), updated_at = now()
   WHERE phone = ph AND kind = 'custom' AND created_at > now() - interval '1 day';
  IF NOT FOUND THEN
    INSERT INTO public.sales_leads (name, business_name, phone, page, kind, request, email, outlets)
    VALUES (n, b, ph, left(p_page, 200), 'custom', needs, em, greatest(p_outlets, 1));
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE ALL ON FUNCTION public.submit_custom_plan(TEXT, TEXT, TEXT, TEXT, INT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_custom_plan(TEXT, TEXT, TEXT, TEXT, INT, TEXT, TEXT) TO anon, authenticated;
