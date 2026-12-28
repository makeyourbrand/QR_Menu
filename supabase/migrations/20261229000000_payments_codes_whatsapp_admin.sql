-- =====================================================================================
-- Make a Brand — 29 Dec 2026
--  1. Admin: changing a plan in the admin panel now always saves (all outlets of that owner).
--  2. Offer claim codes: every birthday / welcome / campaign offer gets a code (e.g. BDAY-7KQ3MX).
--     The guest types it at checkout on the QR menu to get the discount.
--  3. Online payment on the QR menu (Razorpay, paid into the restaurant's own Razorpay account).
--  4. WhatsApp: guest messages from the restaurant's own number (when connected), owner
--     messages from the company number. Owner picks which WhatsApp alerts he gets.
--  5. Daily schedule: birthday wishes every morning + owner daily brief.
-- ADDITIVE ONLY. Safe to run more than once.
-- =====================================================================================

-- ------------------------------------------------------------------ 1. admin plan change
-- One call, checked on the server: the admin flag, then every outlet of that owner.
CREATE OR REPLACE FUNCTION public.admin_set_plan(
  p_restaurant UUID, p_plan TEXT, p_end TIMESTAMPTZ, p_amount NUMERIC, p_all_outlets BOOLEAN DEFAULT true)
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  owner UUID;
  n INT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin can change plans' USING ERRCODE = '42501';
  END IF;
  IF p_plan NOT IN ('free', 'basic', 'standard', 'scale', 'pro') THEN
    RAISE EXCEPTION 'Unknown plan %', p_plan;
  END IF;
  SELECT owner_id INTO owner FROM public.restaurants WHERE id = p_restaurant;
  IF NOT FOUND THEN RAISE EXCEPTION 'Restaurant not found'; END IF;
  UPDATE public.restaurants
     SET plan_type = p_plan,
         plan_start_date = CASE WHEN p_plan = 'free' THEN NULL ELSE now() END,
         plan_end_date = CASE WHEN p_plan = 'free' THEN NULL ELSE p_end END,
         last_payment_amount = p_amount
   WHERE id = p_restaurant
      OR (p_all_outlets AND owner IS NOT NULL AND owner_id = owner);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_plan(UUID, TEXT, TIMESTAMPTZ, NUMERIC, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_plan(UUID, TEXT, TIMESTAMPTZ, NUMERIC, BOOLEAN) TO authenticated;

-- ------------------------------------------------------------------ 2. claim codes
ALTER TABLE public.guest_rewards ADD COLUMN IF NOT EXISTS code TEXT;
ALTER TABLE public.guest_rewards ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS idx_guest_rewards_code ON public.guest_rewards(restaurant_id, code);

-- No 0/O/1/I/L so codes are easy to read out and type.
CREATE OR REPLACE FUNCTION public.new_offer_code(p_kind TEXT)
RETURNS TEXT LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  abc CONSTANT TEXT := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  s TEXT := '';
BEGIN
  FOR i IN 1..6 LOOP
    s := s || substr(abc, 1 + floor(random() * length(abc))::int, 1);
  END LOOP;
  RETURN CASE p_kind WHEN 'birthday' THEN 'BDAY' WHEN 'welcome' THEN 'WELCOME' ELSE 'OFFER' END || '-' || s;
END;
$$;

CREATE OR REPLACE FUNCTION public.guest_rewards_set_code()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
DECLARE tries INT := 0;
BEGIN
  IF NEW.code IS NULL OR NEW.code = '' THEN
    LOOP
      NEW.code := public.new_offer_code(NEW.kind);
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.guest_rewards WHERE restaurant_id = NEW.restaurant_id AND code = NEW.code);
      tries := tries + 1;
      EXIT WHEN tries > 20;
    END LOOP;
  END IF;
  NEW.code := upper(NEW.code);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_guest_rewards_code ON public.guest_rewards;
CREATE TRIGGER trg_guest_rewards_code BEFORE INSERT ON public.guest_rewards
  FOR EACH ROW EXECUTE FUNCTION public.guest_rewards_set_code();
UPDATE public.guest_rewards SET code = public.new_offer_code(kind) WHERE code IS NULL;

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS code_attempts INT NOT NULL DEFAULT 0;

-- Guest types a code at checkout. Works until the order is paid; 8 tries per order.
CREATE OR REPLACE FUNCTION public.guest_redeem_code(p_order UUID, p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders;
  r public.guest_rewards;
  today DATE := (now() AT TIME ZONE 'Asia/Kolkata')::date;
  c TEXT := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
  amt NUMERIC;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL OR o.created_at < now() - interval '3 hours' THEN RETURN jsonb_build_object('ok', false, 'error', 'order_not_found'); END IF;
  IF o.payment_status = 'paid' THEN RETURN jsonb_build_object('ok', false, 'error', 'paid'); END IF;
  IF o.reward_id IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'already_applied'); END IF;
  IF o.code_attempts >= 8 THEN RETURN jsonb_build_object('ok', false, 'error', 'too_many'); END IF;
  UPDATE public.orders SET code_attempts = code_attempts + 1 WHERE id = o.id;
  IF c !~ '-' AND length(c) > 6 THEN
    -- people often skip the dash: BDAY7KQ3MX -> BDAY-7KQ3MX
    c := regexp_replace(c, '^(BDAY|WELCOME|OFFER)', '\1-');
  END IF;
  SELECT * INTO r FROM public.guest_rewards WHERE restaurant_id = o.restaurant_id AND code = c FOR UPDATE;
  IF r.id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
  IF r.used_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'used'); END IF;
  IF today < r.valid_from THEN RETURN jsonb_build_object('ok', false, 'error', 'not_yet', 'valid_from', r.valid_from); END IF;
  IF today > r.valid_until THEN RETURN jsonb_build_object('ok', false, 'error', 'expired'); END IF;
  amt := round(o.total_amount * r.pct / 100.0, 2);
  UPDATE public.orders SET discount_pct = r.pct, discount_amount = amt,
         total_amount = greatest(total_amount - amt, 0), reward_id = r.id, updated_at = now()
   WHERE id = o.id RETURNING * INTO o;
  UPDATE public.guest_rewards SET used_at = now(), order_id = o.id WHERE id = r.id;
  UPDATE public.guests SET last_seen_at = now() WHERE id = r.guest_id;
  RETURN jsonb_build_object('ok', true, 'pct', r.pct, 'kind', r.kind, 'discount', amt, 'total', o.total_amount);
END;
$$;
GRANT EXECUTE ON FUNCTION public.guest_redeem_code(UUID, TEXT) TO anon, authenticated;

-- After-order details: offers now come with a code, so saving details no longer applies them.
CREATE OR REPLACE FUNCTION public.guest_order_details(p_order UUID, p_name TEXT, p_phone TEXT, p_dob DATE, p_opt_in BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders;
  ph TEXT := public.clean_in_phone(p_phone);
  nm TEXT := nullif(left(trim(coalesce(p_name, '')), 80), '');
  joined JSONB := '{}'::jsonb;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL OR o.created_at < now() - interval '3 hours' THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
  IF coalesce(trim(p_phone), '') <> '' AND ph IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'bad_phone'); END IF;
  IF ph IS NOT NULL AND o.customer_phone IS NOT NULL AND o.customer_phone <> ''
     AND public.clean_in_phone(o.customer_phone) IS DISTINCT FROM ph THEN
    RETURN jsonb_build_object('ok', false, 'error', 'phone_locked');
  END IF;
  UPDATE public.orders
     SET customer_name = coalesce(nm, customer_name),
         customer_phone = coalesce(ph, nullif(customer_phone, '')),
         updated_at = now()
   WHERE id = o.id;
  IF ph IS NOT NULL AND public.is_ultra(o.restaurant_id) THEN
    joined := public.guest_join(o.restaurant_id, nm, ph, p_dob, coalesce(p_opt_in, false));
  END IF;
  SELECT * INTO o FROM public.orders WHERE id = o.id;
  RETURN jsonb_build_object('ok', true, 'total', o.total_amount, 'discount_pct', o.discount_pct, 'discount', o.discount_amount,
                            'welcome_pct', joined->'welcome_pct', 'valid_from', joined->'valid_from');
END;
$$;

-- ------------------------------------------------------------------ 3. online payments
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS paid_amount NUMERIC;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS bill_sent_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_rzp_payment ON public.orders(razorpay_payment_id) WHERE razorpay_payment_id IS NOT NULL;

-- Each restaurant's own Razorpay account: payments go straight to the restaurant.
-- No browser access at all (RLS on, no policies); only edge functions and the admin RPCs below.
CREATE TABLE IF NOT EXISTS public.restaurant_payment_accounts (
  restaurant_id UUID PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
  key_id        TEXT NOT NULL,
  key_secret    TEXT NOT NULL,
  enabled       BOOLEAN NOT NULL DEFAULT true,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.restaurant_payment_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.restaurant_payment_accounts FROM anon, authenticated;

-- The restaurant's own WhatsApp number for guest messages (bills, birthdays, offers).
-- config: {"provider":"authkey","api_key":"…(blank = company key)","wids":{"order_confirm":"…",…}}
--      or {"provider":"meta","phone_number_id":"…","token":"…(blank = company token)","templates":{…},"lang":"en"}
CREATE TABLE IF NOT EXISTS public.restaurant_wa_senders (
  restaurant_id  UUID PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
  display_number TEXT,
  config         JSONB NOT NULL DEFAULT '{}'::jsonb,
  enabled        BOOLEAN NOT NULL DEFAULT true,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.restaurant_wa_senders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.restaurant_wa_senders FROM anon, authenticated;

-- Admin panel: save keys (blank secret = keep the saved one). Secrets are never sent back.
CREATE OR REPLACE FUNCTION public.admin_set_payment_account(p_restaurant UUID, p_key_id TEXT, p_key_secret TEXT, p_enabled BOOLEAN)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only an admin can do this' USING ERRCODE = '42501'; END IF;
  IF coalesce(trim(p_key_id), '') = '' THEN
    DELETE FROM public.restaurant_payment_accounts WHERE restaurant_id = p_restaurant;
    RETURN true;
  END IF;
  IF trim(p_key_id) !~ '^rzp_(test|live)_[A-Za-z0-9]+$' THEN RAISE EXCEPTION 'That does not look like a Razorpay Key ID (rzp_live_… or rzp_test_…)'; END IF;
  INSERT INTO public.restaurant_payment_accounts (restaurant_id, key_id, key_secret, enabled)
  VALUES (p_restaurant, trim(p_key_id), coalesce(nullif(trim(p_key_secret), ''), ''), coalesce(p_enabled, true))
  ON CONFLICT (restaurant_id) DO UPDATE SET
    key_id = EXCLUDED.key_id,
    key_secret = coalesce(nullif(trim(p_key_secret), ''), public.restaurant_payment_accounts.key_secret),
    enabled = EXCLUDED.enabled,
    updated_at = now();
  IF (SELECT key_secret FROM public.restaurant_payment_accounts WHERE restaurant_id = p_restaurant) = '' THEN
    RAISE EXCEPTION 'Please enter the Razorpay Key Secret';
  END IF;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_wa_sender(p_restaurant UUID, p_display TEXT, p_config JSONB, p_enabled BOOLEAN)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE old JSONB;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only an admin can do this' USING ERRCODE = '42501'; END IF;
  IF p_config IS NULL OR coalesce(p_config->>'provider', '') = '' THEN
    DELETE FROM public.restaurant_wa_senders WHERE restaurant_id = p_restaurant;
    RETURN true;
  END IF;
  SELECT config INTO old FROM public.restaurant_wa_senders WHERE restaurant_id = p_restaurant;
  -- keep saved secrets when the admin leaves them blank
  IF coalesce(p_config->>'api_key', '') = '' AND old ? 'api_key' THEN p_config := p_config || jsonb_build_object('api_key', old->'api_key'); END IF;
  IF coalesce(p_config->>'token', '') = '' AND old ? 'token' THEN p_config := p_config || jsonb_build_object('token', old->'token'); END IF;
  INSERT INTO public.restaurant_wa_senders (restaurant_id, display_number, config, enabled)
  VALUES (p_restaurant, nullif(trim(p_display), ''), p_config, coalesce(p_enabled, true))
  ON CONFLICT (restaurant_id) DO UPDATE SET display_number = EXCLUDED.display_number, config = EXCLUDED.config,
    enabled = EXCLUDED.enabled, updated_at = now();
  RETURN true;
END;
$$;

-- What the admin panel shows: no secrets, only whether they are saved.
CREATE OR REPLACE FUNCTION public.admin_get_integrations(p_restaurant UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.restaurant_payment_accounts; w public.restaurant_wa_senders;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only an admin can do this' USING ERRCODE = '42501'; END IF;
  SELECT * INTO p FROM public.restaurant_payment_accounts WHERE restaurant_id = p_restaurant;
  SELECT * INTO w FROM public.restaurant_wa_senders WHERE restaurant_id = p_restaurant;
  RETURN jsonb_build_object(
    'payments', CASE WHEN p.restaurant_id IS NULL THEN NULL ELSE jsonb_build_object('key_id', p.key_id, 'enabled', p.enabled, 'secret_saved', p.key_secret <> '') END,
    'whatsapp', CASE WHEN w.restaurant_id IS NULL THEN NULL ELSE jsonb_build_object(
      'display_number', w.display_number, 'enabled', w.enabled,
      'config', (w.config - 'api_key' - 'token'),
      'api_key_saved', coalesce(w.config->>'api_key', '') <> '', 'token_saved', coalesce(w.config->>'token', '') <> '') END);
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_payment_account(UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_wa_sender(UUID, TEXT, JSONB, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_get_integrations(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_payment_account(UUID, TEXT, TEXT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_wa_sender(UUID, TEXT, JSONB, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_integrations(UUID) TO authenticated;

-- The QR menu asks: can guests pay online here?
CREATE OR REPLACE FUNCTION public.guest_payment_available(p_restaurant UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.restaurant_payment_accounts
                  WHERE restaurant_id = p_restaurant AND enabled AND key_secret <> '');
$$;
GRANT EXECUTE ON FUNCTION public.guest_payment_available(UUID) TO anon, authenticated;

-- ------------------------------------------------------------------ 4. owner WhatsApp choices
ALTER TABLE public.ultra_settings ADD COLUMN IF NOT EXISTS whatsapp_alerts BOOLEAN NOT NULL DEFAULT true; -- master switch
ALTER TABLE public.ultra_settings ADD COLUMN IF NOT EXISTS payment_alerts BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.ultra_settings ADD COLUMN IF NOT EXISTS stock_alerts BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS wa_sent_at TIMESTAMPTZ;

-- ------------------------------------------------------------------ 5. daily schedule
-- Birthday wishes at 8:05 am IST and the owner's daily brief (checked hourly).
-- Uses pg_cron + pg_net. If this part errors with "extension not available", turn on
-- pg_cron and pg_net in Dashboard → Database → Extensions and run the file again.
-- The x-cron-secret below must match the CRON_SECRET function secret.
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;
SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname IN ('mab-daily-brief', 'mab-birthdays');
SELECT cron.schedule('mab-daily-brief', '1 * * * *', $cron$
  SELECT net.http_post(
    url := 'https://adyzowqrzribvknbymiw.supabase.co/functions/v1/owner-whatsapp',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "__CRON_SECRET__"}'::jsonb,
    body := '{"action": "brief_cron"}'::jsonb);
$cron$);
SELECT cron.schedule('mab-birthdays', '35 2 * * *', $cron$
  SELECT net.http_post(
    url := 'https://adyzowqrzribvknbymiw.supabase.co/functions/v1/guest-messages',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "__CRON_SECRET__"}'::jsonb,
    body := '{"action": "daily_cron"}'::jsonb);
$cron$);
