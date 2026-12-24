-- Migration: payments test mode
-- Date: 2026-12-23
--
-- Until Razorpay is set up, system_settings.payments_mode = 'test' lets an owner activate any
-- plan from the checkout without a real payment (the checkout says so before it does it).
-- Go live: UPDATE public.system_settings SET value = 'live' WHERE key = 'payments_mode';
-- (with RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET set and the verify-payment function deployed).

INSERT INTO public.system_settings (key, value) VALUES ('payments_mode', 'test')
ON CONFLICT (key) DO NOTHING;

-- Readable by the browser: 'test' or 'live'.
CREATE OR REPLACE FUNCTION public.payments_mode()
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT value FROM public.system_settings WHERE key = 'payments_mode'), 'live');
$$;
REVOKE ALL ON FUNCTION public.payments_mode() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.payments_mode() TO anon, authenticated, service_role;

-- Test-mode checkout: same plan/term rules as apply_plan_payment, no money involved.
-- Works only while payments_mode = 'test'.
CREATE OR REPLACE FUNCTION public.activate_plan_test_mode(p_plan_type TEXT, p_billing_cycle TEXT DEFAULT 'monthly')
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_rest public.restaurants;
  v_now TIMESTAMPTZ := NOW();
  v_base TIMESTAMPTZ;
  v_end TIMESTAMPTZ;
  v_amount INTEGER;
BEGIN
  IF public.payments_mode() <> 'test' THEN
    RAISE EXCEPTION 'Test payments are switched off' USING ERRCODE = '42501';
  END IF;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;

  v_amount := CASE
    WHEN p_plan_type = 'basic' AND p_billing_cycle = 'monthly' THEN 199
    WHEN p_plan_type = 'basic' AND p_billing_cycle = 'yearly' THEN 2149
    WHEN p_plan_type = 'standard' AND p_billing_cycle = 'monthly' THEN 499
    WHEN p_plan_type = 'standard' AND p_billing_cycle = 'yearly' THEN 5389
    WHEN p_plan_type = 'scale' AND p_billing_cycle = 'monthly' THEN 2899
    WHEN p_plan_type = 'scale' AND p_billing_cycle = 'yearly' THEN 31309
    WHEN p_plan_type = 'pro' AND p_billing_cycle = 'monthly' THEN 10000
  END;
  IF v_amount IS NULL THEN
    RAISE EXCEPTION 'Unknown plan or billing cycle' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_rest FROM public.restaurants
  WHERE owner_id = v_uid ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No restaurant found for this account' USING ERRCODE = 'P0002';
  END IF;

  IF v_rest.plan_end_date > v_now AND (v_rest.plan_type = p_plan_type OR p_plan_type = 'basic') THEN
    v_base := v_rest.plan_end_date;
  ELSE
    v_base := v_now;
  END IF;
  v_end := v_base + CASE WHEN p_billing_cycle = 'yearly' THEN INTERVAL '1 year' ELSE INTERVAL '1 month' END;

  UPDATE public.restaurants
  SET plan_type = p_plan_type,
      plan_start_date = v_now,
      plan_end_date = v_end,
      razorpay_payment_id = 'TEST-' || substr(md5(random()::text), 1, 12),
      last_payment_amount = v_amount
  WHERE id = v_rest.id;

  RETURN jsonb_build_object('plan_type', p_plan_type, 'plan_start_date', v_now, 'plan_end_date', v_end, 'test_mode', true);
END;
$$;
REVOKE ALL ON FUNCTION public.activate_plan_test_mode(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_plan_test_mode(TEXT, TEXT) TO authenticated;
