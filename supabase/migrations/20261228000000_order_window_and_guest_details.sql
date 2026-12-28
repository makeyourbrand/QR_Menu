-- =====================================================================================
-- Make a Brand — 28 Dec 2026
--  1. 30-second "add more" window after a guest places an order on the QR menu.
--     Items added in the window join the same order: one ticket, one bill.
--     The kitchen sees the ticket when the window ends (or the guest taps "Send now").
--  2. After-order details: name, WhatsApp number and birthday, all optional.
--     The number gets the bill on WhatsApp; offers only if the guest ticks the box.
-- ADDITIVE ONLY. Safe to run more than once. Needs the 27 Dec Ultra file (guest_join etc.).
-- =====================================================================================

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS confirm_at TIMESTAMPTZ;   -- end of the add-more window
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_name TEXT;

-- Add items to an order while its window is open (plus 10 seconds' grace for slow networks).
-- items = [{"product_id": "...", "quantity": 2}, ...]; prices come from the menu, not the phone.
CREATE OR REPLACE FUNCTION public.guest_order_add_items(p_order UUID, p_items JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders;
  it JSONB;
  p public.products;
  q INT;
  added NUMERIC := 0;
  n INT := 0;
  pct NUMERIC;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
  IF o.confirm_at IS NULL OR now() > o.confirm_at + interval '10 seconds' OR o.status NOT IN ('pending', 'confirmed') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'closed');
  END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) LOOP
    q := least(greatest(coalesce((it->>'quantity')::int, 0), 0), 20);
    CONTINUE WHEN q = 0;
    SELECT * INTO p FROM public.products
     WHERE id = (it->>'product_id')::uuid AND restaurant_id = o.restaurant_id
       AND deleted_at IS NULL AND is_available AND NOT coalesce(counter_only, false);
    CONTINUE WHEN p.id IS NULL;
    INSERT INTO public.order_items (order_id, product_id, product_name, product_price, quantity, subtotal)
    VALUES (o.id, p.id, p.name, p.price, q, p.price * q);
    added := added + p.price * q;
    n := n + 1;
  END LOOP;
  IF n = 0 THEN RETURN jsonb_build_object('ok', false, 'error', 'nothing_added'); END IF;
  pct := coalesce(o.discount_pct, 0);
  UPDATE public.orders
     SET total_amount = total_amount + round(added * (1 - pct / 100.0), 2),
         discount_amount = CASE WHEN pct > 0 THEN coalesce(discount_amount, 0) + round(added * pct / 100.0, 2) ELSE discount_amount END,
         updated_at = now()
   WHERE id = o.id
   RETURNING * INTO o;
  RETURN jsonb_build_object('ok', true, 'added', added, 'total', o.total_amount);
END;
$$;

-- Guest taps "Send now", or the window ran out: the kitchen can see it.
CREATE OR REPLACE FUNCTION public.guest_order_confirm(p_order UUID)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.orders SET confirm_at = now(), updated_at = now()
   WHERE id = p_order AND confirm_at IS NOT NULL AND confirm_at > now()
  RETURNING true;
$$;

-- After-order details. Everything is optional. A number already on the order can't be replaced.
-- Ultra Pro outlets also save the guest (guest list, offers) and apply any offer due today.
CREATE OR REPLACE FUNCTION public.guest_order_details(p_order UUID, p_name TEXT, p_phone TEXT, p_dob DATE, p_opt_in BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders;
  ph TEXT := public.clean_in_phone(p_phone);
  nm TEXT := nullif(left(trim(coalesce(p_name, '')), 80), '');
  joined JSONB := '{}'::jsonb;
  offer JSONB := '{}'::jsonb;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL OR o.created_at < now() - interval '3 hours' THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
  IF coalesce(trim(p_phone), '') <> '' AND ph IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'bad_phone'); END IF;
  IF ph IS NOT NULL AND o.customer_phone IS NOT NULL AND public.clean_in_phone(o.customer_phone) IS DISTINCT FROM ph THEN
    RETURN jsonb_build_object('ok', false, 'error', 'phone_locked');
  END IF;

  UPDATE public.orders
     SET customer_name = coalesce(nm, customer_name),
         customer_phone = coalesce(ph, customer_phone),
         updated_at = now()
   WHERE id = o.id;

  IF ph IS NOT NULL AND public.is_ultra(o.restaurant_id) THEN
    joined := public.guest_join(o.restaurant_id, nm, ph, p_dob, coalesce(p_opt_in, false));
    offer := public.guest_apply_offer(o.id);
  END IF;
  SELECT * INTO o FROM public.orders WHERE id = o.id;
  RETURN jsonb_build_object('ok', true, 'total', o.total_amount, 'discount_pct', o.discount_pct, 'discount', o.discount_amount,
                            'welcome_pct', joined->'welcome_pct', 'valid_from', joined->'valid_from');
END;
$$;

GRANT EXECUTE ON FUNCTION public.guest_order_add_items(UUID, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guest_order_confirm(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guest_order_details(UUID, TEXT, TEXT, DATE, BOOLEAN) TO anon, authenticated;

-- guest_apply_offer only looked at orders from the last 15 minutes; details can now come a bit later.
CREATE OR REPLACE FUNCTION public.guest_apply_offer(p_order UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders;
  r public.guest_rewards;
  amt NUMERIC;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL OR o.reward_id IS NOT NULL OR o.customer_phone IS NULL THEN RETURN '{}'::jsonb; END IF;
  IF o.created_at < now() - interval '3 hours' OR o.payment_status = 'paid' THEN RETURN '{}'::jsonb; END IF;
  SELECT r2.* INTO r FROM public.guest_rewards r2 JOIN public.guests g ON g.id = r2.guest_id
   WHERE r2.restaurant_id = o.restaurant_id AND g.phone = public.clean_in_phone(o.customer_phone)
     AND r2.used_at IS NULL
     AND (now() AT TIME ZONE 'Asia/Kolkata')::date BETWEEN r2.valid_from AND r2.valid_until
     AND public.is_ultra(o.restaurant_id)
   ORDER BY r2.pct DESC, r2.valid_until LIMIT 1 FOR UPDATE OF r2;
  IF r.id IS NULL THEN RETURN '{}'::jsonb; END IF;
  amt := round(o.total_amount * r.pct / 100.0, 2);
  UPDATE public.orders SET discount_pct = r.pct, discount_amount = amt,
         total_amount = greatest(total_amount - amt, 0), reward_id = r.id WHERE id = o.id;
  UPDATE public.guest_rewards SET used_at = now(), order_id = o.id WHERE id = r.id;
  UPDATE public.guests SET last_seen_at = now() WHERE id = r.guest_id;
  RETURN jsonb_build_object('pct', r.pct, 'kind', r.kind, 'discount', amt, 'total', greatest(o.total_amount - amt, 0));
END;
$$;

-- Ultra Pro price: ₹9,999 a month or ₹99,999 a year (test-mode activation uses the same prices).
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
    WHEN p_plan_type = 'pro' AND p_billing_cycle = 'monthly' THEN 9999
    WHEN p_plan_type = 'pro' AND p_billing_cycle = 'yearly' THEN 99999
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
