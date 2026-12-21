-- Migration: Ultra Pro plan (AI assistant) — usage tracking + plan guard
-- Date: 2026-12-22
--
-- Plan mapping: Ultra Pro re-uses the existing plan_type value 'pro'
-- (previously shown as "Scale"). restaurants.plan_type is free TEXT with no
-- CHECK constraint, so no column change is needed.
--
-- This migration:
--   1. Creates public.ai_usage (monthly AI request/token counters per restaurant).
--      Owners can READ their own rows. Only the service role (inside the
--      `ai-assistant` edge function) writes.
--   2. Adds SQL helpers the edge function uses to reserve / release / record
--      usage atomically. EXECUTE is granted to service_role only.
--   3. Adds a guard trigger so a restaurant owner cannot give themselves the
--      'pro' (Ultra Pro) plan from the browser. Only admins (is_admin()) and the
--      service role (verified-payment edge function) can set or extend it.
--      Starter ('basic') and Growth ('standard') are NOT changed by this
--      migration, so the existing checkout flow keeps working.

-- ---------------------------------------------------------------------------
-- 1. ai_usage table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_usage (
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  month TEXT NOT NULL CHECK (month ~ '^\d{4}-\d{2}$'), -- 'YYYY-MM' in IST
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  input_tokens BIGINT NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens BIGINT NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (restaurant_id, month)
);

ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can view own AI usage" ON public.ai_usage;
CREATE POLICY "Owners can view own AI usage" ON public.ai_usage
  FOR SELECT TO authenticated
  USING (
    restaurant_id IN (
      SELECT id FROM public.restaurants WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins can view all AI usage" ON public.ai_usage;
CREATE POLICY "Admins can view all AI usage" ON public.ai_usage
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- No INSERT/UPDATE/DELETE policies: anon/authenticated cannot write.
-- Belt and braces: remove table write privileges from client roles too.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.ai_usage FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Usage helpers (called by the edge function with the service role key)
-- ---------------------------------------------------------------------------

-- Reserve one request slot for this month if under the cap.
-- Returns the new request_count, or NULL if the cap is already reached.
CREATE OR REPLACE FUNCTION public.ai_usage_reserve(
  p_restaurant_id UUID,
  p_month TEXT,
  p_cap INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  INSERT INTO public.ai_usage (restaurant_id, month, request_count)
  VALUES (p_restaurant_id, p_month, 0)
  ON CONFLICT (restaurant_id, month) DO NOTHING;

  UPDATE public.ai_usage
  SET request_count = request_count + 1,
      updated_at = NOW()
  WHERE restaurant_id = p_restaurant_id
    AND month = p_month
    AND request_count < p_cap
  RETURNING request_count INTO new_count;

  RETURN new_count; -- NULL when the cap was reached
END;
$$;

-- Give a reserved slot back (used when the Anthropic call fails).
CREATE OR REPLACE FUNCTION public.ai_usage_release(
  p_restaurant_id UUID,
  p_month TEXT
)
RETURNS VOID
LANGUAGE sql
SET search_path = public
AS $$
  UPDATE public.ai_usage
  SET request_count = GREATEST(request_count - 1, 0),
      updated_at = NOW()
  WHERE restaurant_id = p_restaurant_id AND month = p_month;
$$;

-- Add token counts after a successful Anthropic call.
CREATE OR REPLACE FUNCTION public.ai_usage_add_tokens(
  p_restaurant_id UUID,
  p_month TEXT,
  p_input_tokens INTEGER,
  p_output_tokens INTEGER
)
RETURNS VOID
LANGUAGE sql
SET search_path = public
AS $$
  UPDATE public.ai_usage
  SET input_tokens = input_tokens + GREATEST(p_input_tokens, 0),
      output_tokens = output_tokens + GREATEST(p_output_tokens, 0),
      updated_at = NOW()
  WHERE restaurant_id = p_restaurant_id AND month = p_month;
$$;

REVOKE ALL ON FUNCTION public.ai_usage_reserve(UUID, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ai_usage_release(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ai_usage_add_tokens(UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_usage_reserve(UUID, TEXT, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.ai_usage_release(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.ai_usage_add_tokens(UUID, TEXT, INTEGER, INTEGER) TO service_role;

-- ---------------------------------------------------------------------------
-- 3. Ultra Pro guard: owners cannot self-assign or self-extend plan 'pro'
-- ---------------------------------------------------------------------------
-- Why: the restaurants UPDATE policy lets an owner change any column on their
-- own row, and today the browser writes plan_type/plan_end_date itself after
-- Razorpay checkout. For the ₹10,000 Ultra Pro tier (which also spends
-- Anthropic credits) that is not acceptable, so 'pro' can only be set by:
--   * the service role (verify-payment edge function, after checking the
--     Razorpay signature), or
--   * a master admin (admin panel), or
--   * direct SQL (no JWT, e.g. the Supabase SQL editor / migrations).
CREATE OR REPLACE FUNCTION public.guard_ultra_pro_plan()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  jwt_role TEXT := COALESCE(
    NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    ''
  );
BEGIN
  -- Only police browser (anon/authenticated) requests from non-admins.
  IF jwt_role NOT IN ('anon', 'authenticated') OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Offline sync upserts the whole row; if the row already exists the
    -- BEFORE UPDATE branch below decides.
    IF NEW.plan_type = 'pro'
       AND NOT EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = NEW.id) THEN
      RAISE EXCEPTION 'Ultra Pro can only be activated after a verified payment'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE
  IF NEW.plan_type = 'pro' AND (
       OLD.plan_type IS DISTINCT FROM 'pro'
       OR NEW.plan_end_date IS DISTINCT FROM OLD.plan_end_date
       OR NEW.plan_start_date IS DISTINCT FROM OLD.plan_start_date
     ) THEN
    RAISE EXCEPTION 'Ultra Pro can only be activated or extended after a verified payment'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS restaurants_guard_ultra_pro ON public.restaurants;
CREATE TRIGGER restaurants_guard_ultra_pro
  BEFORE INSERT OR UPDATE ON public.restaurants
  FOR EACH ROW EXECUTE FUNCTION public.guard_ultra_pro_plan();
