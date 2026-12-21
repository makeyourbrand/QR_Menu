-- Migration: server-verified Razorpay plan payments
-- Date: 2026-12-22
--
-- Used by the `verify-payment` edge function:
--   create_order : server fixes the amount for the chosen plan, creates a
--                  Razorpay order and stores a row here with status 'created'.
--   verify       : checks the Razorpay signature (HMAC-SHA256 with the key
--                  secret), flips the row to 'paid' exactly once and only then
--                  activates/extends the plan on public.restaurants.
-- Rows are written only by the service role. Owners can read their own rows
-- (payment history).

CREATE TABLE IF NOT EXISTS public.plan_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  plan_type TEXT NOT NULL,
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  amount_inr INTEGER NOT NULL CHECK (amount_inr > 0),
  razorpay_order_id TEXT NOT NULL UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid')),
  plan_end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_plan_payments_restaurant
  ON public.plan_payments(restaurant_id, created_at DESC);

ALTER TABLE public.plan_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can view own plan payments" ON public.plan_payments;
CREATE POLICY "Owners can view own plan payments" ON public.plan_payments
  FOR SELECT TO authenticated
  USING (
    restaurant_id IN (
      SELECT id FROM public.restaurants WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins can view all plan payments" ON public.plan_payments;
CREATE POLICY "Admins can view all plan payments" ON public.plan_payments
  FOR SELECT TO authenticated
  USING (public.is_admin());

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.plan_payments FROM anon, authenticated;
