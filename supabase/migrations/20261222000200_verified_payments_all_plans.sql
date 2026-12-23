-- Migration: server-verified payments for ALL paid plans + one-time free trial
-- Date: 2026-12-22
--
-- Before this migration only Ultra Pro ('pro') was protected. Starter ('basic')
-- and Growth ('standard') were activated by the browser writing plan_type /
-- plan_end_date itself after Razorpay Checkout, so any signed-in owner could
-- give themselves a paid plan with one API call. This migration:
--
--   1. public.free_trials — remembers which owner has already had the free
--      first month (one per owner account). Backfilled with every existing
--      owner, because every restaurant created so far already got its trial.
--   2. public.guard_restaurant_plan() trigger (replaces guard_ultra_pro_plan):
--      owners (anon/authenticated, non-admin) can no longer set or change
--      plan_type, plan_start_date, plan_end_date, razorpay_payment_id or
--      last_payment_amount. On INSERT those columns are reset to their empty
--      defaults. Allowed: the service role (verify-payment edge function),
--      master admins (public.is_admin(), admin panel), SECURITY DEFINER
--      functions below, and direct SQL (SQL editor / migrations).
--   3. public.start_free_trial(restaurant_id) — SECURITY DEFINER, callable by a
--      signed-in owner for their own restaurant, grants the free first month
--      once per owner, and only to a restaurant that has no plan yet.
--   4. public.apply_plan_payment(payment_row_id, razorpay_payment_id) — used by
--      the verify-payment edge function (service role only) to mark a verified
--      payment as paid and activate/extend the plan in ONE transaction, with
--      row locks, exactly once (idempotent on retry).
--   5. Closes a privilege-escalation hole: the "Users can update own profile"
--      policy let any owner set profiles.is_admin = true on their own row
--      (which would bypass every check above). Only admins / server-side code
--      can change is_admin now.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1. free_trials
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.free_trials (
  owner_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE SET NULL,
  plan_type TEXT NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.free_trials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can view own free trial" ON public.free_trials;
CREATE POLICY "Owners can view own free trial" ON public.free_trials
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "Admins can view all free trials" ON public.free_trials;
CREATE POLICY "Admins can view all free trials" ON public.free_trials
  FOR SELECT TO authenticated
  USING (public.is_admin());

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.free_trials FROM anon, authenticated;

-- Every existing owner already received the 30-day trial when their first
-- restaurant was created, so mark them as used.
INSERT INTO public.free_trials (owner_id, restaurant_id, plan_type, granted_at)
SELECT DISTINCT ON (r.owner_id) r.owner_id, r.id, COALESCE(r.plan_type, 'free'), r.created_at
FROM public.restaurants r
WHERE r.owner_id IS NOT NULL
  AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id = r.owner_id)
ORDER BY r.owner_id, r.created_at
ON CONFLICT (owner_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 2. Plan guard for every plan (replaces the Ultra-Pro-only guard)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_restaurant_plan()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- current_user is 'anon' / 'authenticated' for browser requests through the
  -- Supabase API, 'service_role' for the edge function, and the function owner
  -- (postgres) inside SECURITY DEFINER functions and in the SQL editor.
  -- Deliberately NOT a SECURITY DEFINER function itself.
  IF current_user NOT IN ('anon', 'authenticated') OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Offline sync upserts whole rows; if the row already exists the
    -- BEFORE UPDATE branch below decides what the ON CONFLICT update may do.
    IF EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = NEW.id) THEN
      RETURN NEW;
    END IF;
    -- New restaurant from the browser: never trust plan fields. The free
    -- first month is granted by public.start_free_trial().
    NEW.plan_type := 'free';
    NEW.plan_start_date := NULL;
    NEW.plan_end_date := NULL;
    NEW.razorpay_payment_id := NULL;
    NEW.last_payment_amount := NULL;
    RETURN NEW;
  END IF;

  -- UPDATE
  IF NEW.plan_type IS DISTINCT FROM OLD.plan_type
     OR NEW.plan_start_date IS DISTINCT FROM OLD.plan_start_date
     OR NEW.plan_end_date IS DISTINCT FROM OLD.plan_end_date
     OR NEW.razorpay_payment_id IS DISTINCT FROM OLD.razorpay_payment_id
     OR NEW.last_payment_amount IS DISTINCT FROM OLD.last_payment_amount THEN
    RAISE EXCEPTION 'Plans can only be activated or extended after a verified payment'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS restaurants_guard_ultra_pro ON public.restaurants;
DROP TRIGGER IF EXISTS restaurants_guard_plan ON public.restaurants;
CREATE TRIGGER restaurants_guard_plan
  BEFORE INSERT OR UPDATE ON public.restaurants
  FOR EACH ROW EXECUTE FUNCTION public.guard_restaurant_plan();

DROP FUNCTION IF EXISTS public.guard_ultra_pro_plan();

-- ---------------------------------------------------------------------------
-- 3. One-time free trial (first month free), called by the signed-in owner
-- ---------------------------------------------------------------------------
-- Grants the same trial the sign-up page used to write itself: Growth
-- ('standard') features for 30 days, no payment.
CREATE OR REPLACE FUNCTION public.start_free_trial(p_restaurant_id UUID)
RETURNS public.restaurants
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_rest public.restaurants;
  v_inserted INTEGER;
  c_trial_plan CONSTANT TEXT := 'standard';
  c_trial_length CONSTANT INTERVAL := INTERVAL '30 days';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_rest
  FROM public.restaurants
  WHERE id = p_restaurant_id AND owner_id = v_uid
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_rest.plan_end_date IS NOT NULL OR COALESCE(v_rest.plan_type, 'free') <> 'free' THEN
    RAISE EXCEPTION 'This restaurant already has a plan' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.free_trials (owner_id, restaurant_id, plan_type)
  VALUES (v_uid, p_restaurant_id, c_trial_plan)
  ON CONFLICT (owner_id) DO NOTHING;
  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 0 THEN
    RAISE EXCEPTION 'The free trial has already been used on this account' USING ERRCODE = '42501';
  END IF;

  UPDATE public.restaurants
  SET plan_type = c_trial_plan,
      plan_start_date = NOW(),
      plan_end_date = NOW() + c_trial_length
  WHERE id = p_restaurant_id
  RETURNING * INTO v_rest;

  RETURN v_rest;
END;
$$;

REVOKE ALL ON FUNCTION public.start_free_trial(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_free_trial(UUID) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. Apply a verified payment (service role only, from verify-payment)
-- ---------------------------------------------------------------------------
-- The edge function checks the Razorpay signature and the payment amount/state
-- with Razorpay BEFORE calling this. This function then, in one transaction:
--   * locks the plan_payments row; if it is already paid with the same
--     payment id it returns the stored result (idempotent retry), and with a
--     different payment id it refuses;
--   * locks the restaurant row and works out the new period (see below);
--   * marks the payment paid and activates the plan.
CREATE OR REPLACE FUNCTION public.apply_plan_payment(
  p_payment_row_id UUID,
  p_razorpay_payment_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_pay public.plan_payments;
  v_rest public.restaurants;
  v_now TIMESTAMPTZ := NOW();
  v_base TIMESTAMPTZ;
  v_end TIMESTAMPTZ;
  v_year INTEGER;
BEGIN
  IF p_razorpay_payment_id IS NULL OR p_razorpay_payment_id = '' THEN
    RAISE EXCEPTION 'missing_payment_id';
  END IF;

  SELECT * INTO v_pay FROM public.plan_payments WHERE id = p_payment_row_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'order_not_found';
  END IF;

  IF v_pay.status = 'paid' THEN
    IF v_pay.razorpay_payment_id IS DISTINCT FROM p_razorpay_payment_id THEN
      RAISE EXCEPTION 'already_paid';
    END IF;
    RETURN jsonb_build_object(
      'plan_type', v_pay.plan_type,
      'plan_end_date', v_pay.plan_end_date,
      'already_applied', true
    );
  END IF;

  IF v_pay.plan_type NOT IN ('basic', 'standard', 'pro')
     OR v_pay.billing_cycle NOT IN ('monthly', 'yearly') THEN
    RAISE EXCEPTION 'bad_plan';
  END IF;

  SELECT * INTO v_rest FROM public.restaurants WHERE id = v_pay.restaurant_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'restaurant_not_found';
  END IF;

  -- Same rules as the old browser checkout:
  --   * renewing the same plan while it is still active extends it;
  --   * Starter bought while any plan (e.g. the free trial) is still active
  --     starts when the current period ends, so no paid/trial days are lost;
  --   * moving up to Growth / Ultra Pro starts fresh today.
  IF v_rest.plan_end_date > v_now
     AND (v_rest.plan_type = v_pay.plan_type OR v_pay.plan_type = 'basic') THEN
    v_base := v_rest.plan_end_date;
  ELSE
    v_base := v_now;
  END IF;

  IF v_pay.billing_cycle = 'yearly' THEN
    -- 365 or 366 days depending on the current year (matches the old client code).
    v_year := EXTRACT(YEAR FROM (v_now AT TIME ZONE 'UTC'))::INTEGER;
    v_end := v_base + make_interval(days => CASE
      WHEN (v_year % 4 = 0 AND v_year % 100 <> 0) OR v_year % 400 = 0 THEN 366 ELSE 365 END);
  ELSE
    v_end := v_base + INTERVAL '1 month';
  END IF;

  UPDATE public.plan_payments
  SET status = 'paid',
      razorpay_payment_id = p_razorpay_payment_id,
      paid_at = v_now,
      plan_end_date = v_end
  WHERE id = v_pay.id;

  UPDATE public.restaurants
  SET plan_type = v_pay.plan_type,
      plan_start_date = v_now,
      plan_end_date = v_end,
      razorpay_payment_id = p_razorpay_payment_id,
      last_payment_amount = v_pay.amount_inr
  WHERE id = v_rest.id;

  RETURN jsonb_build_object(
    'plan_type', v_pay.plan_type,
    'plan_start_date', v_now,
    'plan_end_date', v_end,
    'already_applied', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.apply_plan_payment(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_plan_payment(UUID, TEXT) TO service_role;

-- ---------------------------------------------------------------------------
-- 5. Owners must not be able to make themselves admin
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_admin_flag()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF COALESCE(NEW.is_admin, FALSE) THEN
      RAISE EXCEPTION 'Only an admin can grant admin access' USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.is_admin IS DISTINCT FROM OLD.is_admin THEN
    RAISE EXCEPTION 'Only an admin can change admin access' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS owner_profiles_guard_admin_flag ON public.owner_profiles;
CREATE TRIGGER owner_profiles_guard_admin_flag
  BEFORE INSERT OR UPDATE ON public.owner_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_admin_flag();
