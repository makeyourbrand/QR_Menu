-- =====================================================================================
-- Make a Brand — Milestone 2 (Ultra Pro): outlets, staff, kitchen, inventory, recipes,
-- suppliers, alerts, guest list + offers, campaigns, shared photo library, owner WhatsApp.
--
-- ADDITIVE ONLY: new tables, new columns with defaults, new functions and policies.
-- Nothing existing is dropped or changed, so the live site keeps working as before.
-- Safe to run more than once.
-- Needs: public.is_admin() and public.auth_fill_empty_tokens() (both already on live).
-- =====================================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- -------------------------------------------------------------------------------------
-- 0. Helpers
-- -------------------------------------------------------------------------------------

-- Ultra Pro and still paid up.
CREATE OR REPLACE FUNCTION public.is_ultra(p_restaurant UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.restaurants r
    WHERE r.id = p_restaurant AND r.plan_type = 'pro'
      AND (r.plan_end_date IS NULL OR r.plan_end_date >= now())
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_ultra(UUID) TO anon, authenticated;

-- -------------------------------------------------------------------------------------
-- 1. Staff
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.outlet_staff (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role          TEXT NOT NULL CHECK (role IN ('manager', 'kitchen', 'cashier')),
  display_name  TEXT NOT NULL,
  phone         TEXT,
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_outlet_staff_user ON public.outlet_staff(user_id);

-- Owner of the outlet?
CREATE OR REPLACE FUNCTION public.is_outlet_owner(p_restaurant UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.restaurants WHERE id = p_restaurant AND owner_id = auth.uid());
$$;

-- Owner, or active staff (optionally only these roles). Staff access needs Ultra Pro.
CREATE OR REPLACE FUNCTION public.is_outlet_member(p_restaurant UUID, p_roles TEXT[] DEFAULT NULL)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_outlet_owner(p_restaurant)
      OR (public.is_ultra(p_restaurant) AND EXISTS (
            SELECT 1 FROM public.outlet_staff s
            WHERE s.restaurant_id = p_restaurant AND s.user_id = auth.uid() AND s.active
              AND (p_roles IS NULL OR s.role = ANY (p_roles))));
$$;

ALTER TABLE public.outlet_staff ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner manages staff" ON public.outlet_staff;
CREATE POLICY "Owner manages staff" ON public.outlet_staff
  FOR ALL USING (public.is_outlet_owner(restaurant_id)) WITH CHECK (public.is_outlet_owner(restaurant_id));
DROP POLICY IF EXISTS "Staff see own membership" ON public.outlet_staff;
CREATE POLICY "Staff see own membership" ON public.outlet_staff FOR SELECT USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Admins manage staff" ON public.outlet_staff;
CREATE POLICY "Admins manage staff" ON public.outlet_staff FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Staff can work with their outlet's orders and menu (extra policies; owner policies are untouched).
DROP POLICY IF EXISTS "Staff view outlet orders" ON public.orders;
CREATE POLICY "Staff view outlet orders" ON public.orders FOR SELECT USING (public.is_outlet_member(restaurant_id));
DROP POLICY IF EXISTS "Staff update outlet orders" ON public.orders;
CREATE POLICY "Staff update outlet orders" ON public.orders FOR UPDATE
  USING (public.is_outlet_member(restaurant_id)) WITH CHECK (public.is_outlet_member(restaurant_id));
DROP POLICY IF EXISTS "Staff view outlet order items" ON public.order_items;
CREATE POLICY "Staff view outlet order items" ON public.order_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND public.is_outlet_member(o.restaurant_id)));
DROP POLICY IF EXISTS "Managers manage outlet products" ON public.products;
CREATE POLICY "Managers manage outlet products" ON public.products FOR ALL
  USING (public.is_outlet_member(restaurant_id, ARRAY['manager'])) WITH CHECK (public.is_outlet_member(restaurant_id, ARRAY['manager']));
DROP POLICY IF EXISTS "Managers manage outlet categories" ON public.categories;
CREATE POLICY "Managers manage outlet categories" ON public.categories FOR ALL
  USING (public.is_outlet_member(restaurant_id, ARRAY['manager'])) WITH CHECK (public.is_outlet_member(restaurant_id, ARRAY['manager']));

-- Owner adds a staff login (or links an existing account with that email).
CREATE OR REPLACE FUNCTION public.owner_add_staff(
  p_restaurant UUID, p_email TEXT, p_password TEXT, p_name TEXT, p_role TEXT, p_phone TEXT DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions, auth AS $$
DECLARE
  clean_email TEXT := lower(trim(p_email));
  uid UUID;
  staff_id UUID;
BEGIN
  IF NOT public.is_outlet_owner(p_restaurant) THEN RAISE EXCEPTION 'Only the owner can add staff'; END IF;
  IF NOT public.is_ultra(p_restaurant) THEN RAISE EXCEPTION 'Staff accounts are part of Ultra Pro'; END IF;
  IF p_role NOT IN ('manager', 'kitchen', 'cashier') THEN RAISE EXCEPTION 'Unknown role'; END IF;
  IF coalesce(trim(p_name), '') = '' THEN RAISE EXCEPTION 'Name is required'; END IF;
  IF clean_email IS NULL OR clean_email = '' OR position('@' in clean_email) = 0 THEN RAISE EXCEPTION 'A valid email is required'; END IF;

  SELECT id INTO uid FROM auth.users WHERE lower(email) = clean_email;
  IF uid IS NULL THEN
    IF p_password IS NULL OR length(p_password) < 6 THEN RAISE EXCEPTION 'Password must be at least 6 characters'; END IF;
    uid := gen_random_uuid();
    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) VALUES (
      uid, '00000000-0000-0000-0000-000000000000'::uuid, clean_email,
      crypt(p_password, gen_salt('bf')), now(),
      '{"provider": "email", "providers": ["email"]}'::jsonb,
      jsonb_build_object('full_name', p_name, 'staff', true),
      'authenticated', 'authenticated', now(), now(), '', '', '', ''
    );
    PERFORM public.auth_fill_empty_tokens(uid);
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), uid,
      jsonb_build_object('sub', uid::text, 'email', clean_email, 'email_verified', true),
      'email', uid::text, now(), now(), now());
  END IF;

  IF EXISTS (SELECT 1 FROM public.restaurants WHERE id = p_restaurant AND owner_id = uid) THEN
    RAISE EXCEPTION 'That email is the owner account';
  END IF;

  INSERT INTO public.outlet_staff (restaurant_id, user_id, role, display_name, phone, active)
  VALUES (p_restaurant, uid, p_role, trim(p_name), nullif(trim(coalesce(p_phone, '')), ''), true)
  ON CONFLICT (restaurant_id, user_id) DO UPDATE
    SET role = EXCLUDED.role, display_name = EXCLUDED.display_name, phone = EXCLUDED.phone, active = true
  RETURNING id INTO staff_id;
  RETURN staff_id;
END;
$$;

-- Owner resets a staff member's password.
CREATE OR REPLACE FUNCTION public.owner_reset_staff_password(p_staff UUID, p_password TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions, auth AS $$
DECLARE s public.outlet_staff;
BEGIN
  SELECT * INTO s FROM public.outlet_staff WHERE id = p_staff;
  IF s.id IS NULL OR NOT public.is_outlet_owner(s.restaurant_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_password IS NULL OR length(p_password) < 6 THEN RAISE EXCEPTION 'Password must be at least 6 characters'; END IF;
  -- Never touch an account that owns a restaurant.
  IF EXISTS (SELECT 1 FROM public.restaurants WHERE owner_id = s.user_id) THEN RAISE EXCEPTION 'This account owns a restaurant; it must reset its own password'; END IF;
  UPDATE auth.users SET encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now() WHERE id = s.user_id;
  PERFORM public.auth_fill_empty_tokens(s.user_id);
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.owner_add_staff(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_reset_staff_password(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owner_add_staff(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_reset_staff_password(UUID, TEXT) TO authenticated;

-- -------------------------------------------------------------------------------------
-- 2. Outlets (one owner, many restaurants)
-- -------------------------------------------------------------------------------------
-- New outlet for an owner who already has an active Ultra Pro outlet. It shares that plan's dates.
CREATE OR REPLACE FUNCTION public.create_outlet(p_name TEXT, p_copy_menu_from UUID DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  src public.restaurants;
  new_id UUID;
  cat RECORD;
  new_cat UUID;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF coalesce(trim(p_name), '') = '' THEN RAISE EXCEPTION 'Outlet name is required'; END IF;
  SELECT * INTO src FROM public.restaurants
   WHERE owner_id = auth.uid() AND plan_type = 'pro' AND (plan_end_date IS NULL OR plan_end_date >= now())
   ORDER BY plan_end_date DESC NULLS FIRST LIMIT 1;
  IF src.id IS NULL THEN RAISE EXCEPTION 'More than one outlet needs Ultra Pro'; END IF;

  INSERT INTO public.restaurants (name, owner_id, plan_type, plan_start_date, plan_end_date, last_payment_amount)
  VALUES (trim(p_name), auth.uid(), 'pro', src.plan_start_date, src.plan_end_date, 0)
  RETURNING id INTO new_id;

  IF p_copy_menu_from IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.restaurants WHERE id = p_copy_menu_from AND owner_id = auth.uid()) THEN
      RAISE EXCEPTION 'You can only copy a menu from your own outlet';
    END IF;
    FOR cat IN SELECT * FROM public.categories WHERE restaurant_id = p_copy_menu_from ORDER BY order_index LOOP
      INSERT INTO public.categories (restaurant_id, name, order_index)
      VALUES (new_id, cat.name, cat.order_index) RETURNING id INTO new_cat;
      INSERT INTO public.products (restaurant_id, category_id, name, description, price, image_url, is_available, is_veg, is_recommended, order_index)
      SELECT new_id, new_cat, p.name, p.description, p.price, p.image_url, p.is_available, p.is_veg, p.is_recommended, p.order_index
        FROM public.products p WHERE p.category_id = cat.id AND p.deleted_at IS NULL;
    END LOOP;
  END IF;
  RETURN new_id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_outlet(TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_outlet(TEXT, UUID) TO authenticated;

-- -------------------------------------------------------------------------------------
-- 3. Ultra settings per outlet (guest offers, owner WhatsApp)
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ultra_settings (
  restaurant_id          UUID PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
  guest_capture          BOOLEAN NOT NULL DEFAULT true,
  welcome_pct            INT NOT NULL DEFAULT 10 CHECK (welcome_pct BETWEEN 0 AND 90),
  welcome_next_visit     BOOLEAN NOT NULL DEFAULT true,
  welcome_valid_days     INT NOT NULL DEFAULT 60 CHECK (welcome_valid_days BETWEEN 1 AND 365),
  birthday_pct           INT NOT NULL DEFAULT 20 CHECK (birthday_pct BETWEEN 0 AND 90),
  birthday_valid_days    INT NOT NULL DEFAULT 7 CHECK (birthday_valid_days BETWEEN 1 AND 60),
  owner_whatsapp         TEXT,
  order_alerts           BOOLEAN NOT NULL DEFAULT true,
  alerts_paused_until    TIMESTAMPTZ,
  daily_brief            BOOLEAN NOT NULL DEFAULT true,
  daily_brief_hour       INT NOT NULL DEFAULT 9 CHECK (daily_brief_hour BETWEEN 0 AND 23),
  bot_enabled            BOOLEAN NOT NULL DEFAULT true,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ultra_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner manages ultra settings" ON public.ultra_settings;
CREATE POLICY "Owner manages ultra settings" ON public.ultra_settings FOR ALL
  USING (public.is_outlet_owner(restaurant_id)) WITH CHECK (public.is_outlet_owner(restaurant_id));
DROP POLICY IF EXISTS "Managers read ultra settings" ON public.ultra_settings;
CREATE POLICY "Managers read ultra settings" ON public.ultra_settings FOR SELECT
  USING (public.is_outlet_member(restaurant_id, ARRAY['manager']));
-- one owner WhatsApp number maps to its outlets for the bot
CREATE INDEX IF NOT EXISTS idx_ultra_settings_owner_wa ON public.ultra_settings(owner_whatsapp);

-- -------------------------------------------------------------------------------------
-- 4. Inventory, recipes, suppliers, purchase orders, alerts
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.suppliers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  whatsapp      TEXT,
  auto_send     BOOLEAN NOT NULL DEFAULT false,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inventory_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  unit          TEXT NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'g', 'l', 'ml', 'pcs', 'pack', 'dozen')),
  daily_par     NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (daily_par >= 0),
  alert_at      NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (alert_at >= 0),
  current_stock NUMERIC(12,3) NOT NULL DEFAULT 0,
  cost_per_unit NUMERIC(12,2),
  supplier_id   UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_inventory_items_rest ON public.inventory_items(restaurant_id);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  item_id       UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  change        NUMERIC(12,3) NOT NULL,
  reason        TEXT NOT NULL CHECK (reason IN ('opening', 'received', 'used', 'returned', 'wastage', 'count', 'adjust')),
  order_id      UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  note          TEXT,
  created_by    UUID DEFAULT auth.uid(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_inv_moves_item ON public.inventory_movements(item_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inv_moves_rest ON public.inventory_movements(restaurant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.recipe_lines (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  product_id    UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  item_id       UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  qty           NUMERIC(12,4) NOT NULL CHECK (qty > 0),  -- in the item's unit, per serving
  UNIQUE (product_id, item_id)
);
CREATE INDEX IF NOT EXISTS idx_recipe_product ON public.recipe_lines(product_id);

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  supplier_id   UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'received', 'cancelled')),
  note          TEXT,
  created_by    UUID DEFAULT auth.uid(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at       TIMESTAMPTZ,
  received_at   TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS public.purchase_order_lines (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id         UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  item_id       UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  qty_ordered   NUMERIC(12,3) NOT NULL CHECK (qty_ordered > 0),
  qty_received  NUMERIC(12,3)
);

CREATE TABLE IF NOT EXISTS public.alerts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  kind          TEXT NOT NULL,           -- low_stock, out_of_stock, ai_stock, po_received, info
  title         TEXT NOT NULL,
  body          TEXT,
  item_id       UUID REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at       TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_alerts_rest ON public.alerts(restaurant_id, created_at DESC);

-- RLS: owner + manager manage; every member can read.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['suppliers', 'inventory_items', 'inventory_movements', 'recipe_lines', 'purchase_orders', 'alerts'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "Members read" ON public.%I', t);
    EXECUTE format('CREATE POLICY "Members read" ON public.%I FOR SELECT USING (public.is_outlet_member(restaurant_id))', t);
    EXECUTE format('DROP POLICY IF EXISTS "Managers write" ON public.%I', t);
    EXECUTE format('CREATE POLICY "Managers write" ON public.%I FOR ALL USING (public.is_outlet_member(restaurant_id, ARRAY[''manager''])) WITH CHECK (public.is_outlet_member(restaurant_id, ARRAY[''manager'']))', t);
  END LOOP;
END $$;
-- Kitchen and cashier can log wastage / counts and mark alerts read.
DROP POLICY IF EXISTS "Members log stock" ON public.inventory_movements;
CREATE POLICY "Members log stock" ON public.inventory_movements FOR INSERT
  WITH CHECK (public.is_outlet_member(restaurant_id) AND reason IN ('wastage', 'count'));
DROP POLICY IF EXISTS "Members mark alerts read" ON public.alerts;
CREATE POLICY "Members mark alerts read" ON public.alerts FOR UPDATE
  USING (public.is_outlet_member(restaurant_id)) WITH CHECK (public.is_outlet_member(restaurant_id));

ALTER TABLE public.purchase_order_lines ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members read" ON public.purchase_order_lines;
CREATE POLICY "Members read" ON public.purchase_order_lines FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.purchase_orders po WHERE po.id = po_id AND public.is_outlet_member(po.restaurant_id)));
DROP POLICY IF EXISTS "Managers write" ON public.purchase_order_lines;
CREATE POLICY "Managers write" ON public.purchase_order_lines FOR ALL
  USING (EXISTS (SELECT 1 FROM public.purchase_orders po WHERE po.id = po_id AND public.is_outlet_member(po.restaurant_id, ARRAY['manager'])))
  WITH CHECK (EXISTS (SELECT 1 FROM public.purchase_orders po WHERE po.id = po_id AND public.is_outlet_member(po.restaurant_id, ARRAY['manager'])));

-- 2.5 / 0.75 / 3 — no trailing zeros
CREATE OR REPLACE FUNCTION public.fmt_qty(x NUMERIC)
RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN x IS NULL THEN '' WHEN round(x, 3) = 0 THEN '0' ELSE rtrim(rtrim(round(x, 3)::text, '0'), '.') END;
$$;

-- Every movement updates the item's stock; crossing the alert level raises an alert.
CREATE OR REPLACE FUNCTION public.apply_inventory_movement()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  it public.inventory_items;
  before_stock NUMERIC;
  after_stock NUMERIC;
BEGIN
  SELECT * INTO it FROM public.inventory_items WHERE id = NEW.item_id FOR UPDATE;
  before_stock := it.current_stock;
  -- every reason stores a difference (a stock count stores counted minus expected)
  after_stock := before_stock + NEW.change;
  UPDATE public.inventory_items SET current_stock = after_stock, updated_at = now() WHERE id = it.id;

  IF it.alert_at > 0 AND before_stock > it.alert_at AND after_stock <= it.alert_at THEN
    INSERT INTO public.alerts (restaurant_id, kind, title, body, item_id)
    VALUES (it.restaurant_id,
            CASE WHEN after_stock <= 0 THEN 'out_of_stock' ELSE 'low_stock' END,
            CASE WHEN after_stock <= 0 THEN it.name || ' has run out' ELSE it.name || ' is running low' END,
            'About ' || public.fmt_qty(greatest(after_stock, 0)) || ' ' || it.unit || ' left. Daily need is '
              || public.fmt_qty(it.daily_par) || ' ' || it.unit || '.',
            it.id);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_apply_inventory_movement ON public.inventory_movements;
CREATE TRIGGER trg_apply_inventory_movement AFTER INSERT ON public.inventory_movements
  FOR EACH ROW EXECUTE FUNCTION public.apply_inventory_movement();

-- Orders: deduct ingredients when an order is accepted; put them back if it is cancelled.
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.deduct_for_item(p_restaurant UUID, p_order UUID, p_product UUID, p_qty INT, p_sign INT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_product IS NULL OR coalesce(p_qty, 0) = 0 THEN RETURN; END IF;
  INSERT INTO public.inventory_movements (restaurant_id, item_id, change, reason, order_id, created_by)
  SELECT p_restaurant, rl.item_id, -p_sign * rl.qty * p_qty,
         CASE WHEN p_sign > 0 THEN 'used' ELSE 'returned' END, p_order, NULL
    FROM public.recipe_lines rl
   WHERE rl.product_id = p_product AND rl.restaurant_id = p_restaurant;
END;
$$;

CREATE OR REPLACE FUNCTION public.orders_stock_hook()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  item RECORD;
  deducting BOOLEAN := NEW.status IN ('confirmed', 'preparing', 'ready', 'completed');
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- items arrive after the order row; the order_items trigger deducts them
    NEW.stock_deducted := deducting;
    RETURN NEW;
  END IF;
  IF deducting AND NOT OLD.stock_deducted THEN
    FOR item IN SELECT product_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
      PERFORM public.deduct_for_item(NEW.restaurant_id, NEW.id, item.product_id, item.quantity, 1);
    END LOOP;
    NEW.stock_deducted := true;
  ELSIF NEW.status = 'cancelled' AND OLD.stock_deducted THEN
    FOR item IN SELECT product_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
      PERFORM public.deduct_for_item(NEW.restaurant_id, NEW.id, item.product_id, item.quantity, -1);
    END LOOP;
    NEW.stock_deducted := false;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_orders_stock_ins ON public.orders;
CREATE TRIGGER trg_orders_stock_ins BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.orders_stock_hook();
DROP TRIGGER IF EXISTS trg_orders_stock_upd ON public.orders;
CREATE TRIGGER trg_orders_stock_upd BEFORE UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.orders_stock_hook();

CREATE OR REPLACE FUNCTION public.order_items_stock_hook()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = NEW.order_id;
  IF o.stock_deducted THEN
    PERFORM public.deduct_for_item(o.restaurant_id, o.id, NEW.product_id, NEW.quantity, 1);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_order_items_stock ON public.order_items;
CREATE TRIGGER trg_order_items_stock AFTER INSERT ON public.order_items FOR EACH ROW EXECUTE FUNCTION public.order_items_stock_hook();

-- Receive a purchase order: lines = [{"line_id": "...", "qty": 2.5}, ...]
CREATE OR REPLACE FUNCTION public.receive_purchase_order(p_po UUID, p_lines JSONB)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  po public.purchase_orders;
  l JSONB;
  ln public.purchase_order_lines;
  q NUMERIC;
BEGIN
  SELECT * INTO po FROM public.purchase_orders WHERE id = p_po FOR UPDATE;
  IF po.id IS NULL OR NOT public.is_outlet_member(po.restaurant_id, ARRAY['manager']) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF po.status = 'received' THEN RAISE EXCEPTION 'Already received'; END IF;
  FOR l IN SELECT * FROM jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) LOOP
    SELECT * INTO ln FROM public.purchase_order_lines WHERE id = (l->>'line_id')::uuid AND po_id = po.id;
    CONTINUE WHEN ln.id IS NULL;
    q := greatest(coalesce((l->>'qty')::numeric, ln.qty_ordered), 0);
    UPDATE public.purchase_order_lines SET qty_received = q WHERE id = ln.id;
    IF q > 0 THEN
      INSERT INTO public.inventory_movements (restaurant_id, item_id, change, reason, note)
      VALUES (po.restaurant_id, ln.item_id, q, 'received', 'Purchase order');
    END IF;
  END LOOP;
  UPDATE public.purchase_orders SET status = 'received', received_at = now() WHERE id = po.id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.receive_purchase_order(UUID, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.receive_purchase_order(UUID, JSONB) TO authenticated;

-- -------------------------------------------------------------------------------------
-- 5. Guests, offers and campaigns
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.guests (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id    UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  phone            TEXT NOT NULL,                 -- 10 digits, India
  name             TEXT,
  dob              DATE,
  marketing_opt_in BOOLEAN NOT NULL DEFAULT false,
  opt_in_at        TIMESTAMPTZ,
  opted_out_at     TIMESTAMPTZ,
  visits           INT NOT NULL DEFAULT 1,
  joined_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, phone)
);
CREATE INDEX IF NOT EXISTS idx_guests_dob ON public.guests (restaurant_id, (extract(month from dob)), (extract(day from dob)));

CREATE TABLE IF NOT EXISTS public.campaigns (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  message       TEXT NOT NULL,
  offer_pct     INT CHECK (offer_pct BETWEEN 0 AND 90),
  valid_until   DATE,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent')),
  sent_count    INT NOT NULL DEFAULT 0,
  test_mode     BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at       TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.guest_rewards (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  guest_id      UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  kind          TEXT NOT NULL CHECK (kind IN ('welcome', 'birthday', 'campaign')),
  pct           INT NOT NULL CHECK (pct BETWEEN 1 AND 90),
  valid_from    DATE NOT NULL,
  valid_until   DATE NOT NULL,
  campaign_id   UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
  used_at       TIMESTAMPTZ,
  order_id      UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_guest_rewards_guest ON public.guest_rewards(guest_id) WHERE used_at IS NULL;

CREATE TABLE IF NOT EXISTS public.message_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  to_phone      TEXT,
  kind          TEXT NOT NULL,     -- birthday, campaign, owner_order, daily_brief, restock, bot_reply, bot_in
  body          TEXT,
  status        TEXT NOT NULL,     -- sent, test, failed, received
  error         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_message_log_rest ON public.message_log(restaurant_id, created_at DESC);

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS discount_pct INT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS reward_id UUID;

ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Managers read guests" ON public.guests;
CREATE POLICY "Managers read guests" ON public.guests FOR SELECT USING (public.is_outlet_member(restaurant_id, ARRAY['manager']));
DROP POLICY IF EXISTS "Owner manages guests" ON public.guests;
CREATE POLICY "Owner manages guests" ON public.guests FOR ALL USING (public.is_outlet_owner(restaurant_id)) WITH CHECK (public.is_outlet_owner(restaurant_id));
DROP POLICY IF EXISTS "Managers read rewards" ON public.guest_rewards;
CREATE POLICY "Managers read rewards" ON public.guest_rewards FOR SELECT USING (public.is_outlet_member(restaurant_id, ARRAY['manager']));
DROP POLICY IF EXISTS "Owner manages campaigns" ON public.campaigns;
CREATE POLICY "Owner manages campaigns" ON public.campaigns FOR ALL USING (public.is_outlet_owner(restaurant_id)) WITH CHECK (public.is_outlet_owner(restaurant_id));
DROP POLICY IF EXISTS "Owner reads message log" ON public.message_log;
CREATE POLICY "Owner reads message log" ON public.message_log FOR SELECT USING (public.is_outlet_owner(restaurant_id));

CREATE OR REPLACE FUNCTION public.clean_in_phone(p TEXT)
RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN d ~ '^[6-9][0-9]{9}$' THEN d
    WHEN d ~ '^91[6-9][0-9]{9}$' THEN substr(d, 3)
    WHEN d ~ '^0[6-9][0-9]{9}$' THEN substr(d, 2)
    ELSE NULL END
  FROM (SELECT regexp_replace(coalesce(p, ''), '\D', '', 'g') AS d) x;
$$;

-- What the public menu needs to show the join card (no personal data).
CREATE OR REPLACE FUNCTION public.guest_card(p_restaurant UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN public.is_ultra(p_restaurant) AND coalesce(s.guest_capture, true) THEN
    jsonb_build_object('enabled', true,
      'welcome_pct', coalesce(s.welcome_pct, 10),
      'welcome_next_visit', coalesce(s.welcome_next_visit, true),
      'birthday_pct', coalesce(s.birthday_pct, 20))
  ELSE jsonb_build_object('enabled', false) END
  FROM (SELECT 1) one LEFT JOIN public.ultra_settings s ON s.restaurant_id = p_restaurant;
$$;

-- A guest joins (or comes back). Returns the welcome offer, if any.
CREATE OR REPLACE FUNCTION public.guest_join(p_restaurant UUID, p_name TEXT, p_phone TEXT, p_dob DATE, p_opt_in BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ph TEXT := public.clean_in_phone(p_phone);
  s public.ultra_settings;
  g public.guests;
  is_new BOOLEAN := false;
  r public.guest_rewards;
  today DATE := (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
  IF NOT public.is_ultra(p_restaurant) THEN RETURN jsonb_build_object('ok', false, 'error', 'not_available'); END IF;
  IF ph IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'bad_phone'); END IF;
  IF p_dob IS NOT NULL AND (p_dob > today OR p_dob < date '1900-01-01') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'bad_dob');
  END IF;
  SELECT * INTO s FROM public.ultra_settings WHERE restaurant_id = p_restaurant;

  SELECT * INTO g FROM public.guests WHERE restaurant_id = p_restaurant AND phone = ph;
  IF g.id IS NULL THEN
    INSERT INTO public.guests (restaurant_id, phone, name, dob, marketing_opt_in, opt_in_at)
    VALUES (p_restaurant, ph, nullif(trim(coalesce(p_name, '')), ''), p_dob, coalesce(p_opt_in, false),
            CASE WHEN p_opt_in THEN now() END)
    RETURNING * INTO g;
    is_new := true;
  ELSE
    UPDATE public.guests SET
      name = coalesce(nullif(trim(coalesce(p_name, '')), ''), name),
      dob = coalesce(p_dob, dob),
      marketing_opt_in = CASE WHEN p_opt_in THEN true ELSE marketing_opt_in END,
      opt_in_at = CASE WHEN p_opt_in AND NOT marketing_opt_in THEN now() ELSE opt_in_at END,
      opted_out_at = CASE WHEN p_opt_in THEN NULL ELSE opted_out_at END,
      visits = visits + CASE WHEN last_seen_at < now() - interval '6 hours' THEN 1 ELSE 0 END,
      last_seen_at = now()
    WHERE id = g.id RETURNING * INTO g;
  END IF;

  IF is_new AND coalesce(s.welcome_pct, 10) > 0 THEN
    INSERT INTO public.guest_rewards (restaurant_id, guest_id, kind, pct, valid_from, valid_until)
    VALUES (p_restaurant, g.id, 'welcome', coalesce(s.welcome_pct, 10),
            CASE WHEN coalesce(s.welcome_next_visit, true) THEN today + 1 ELSE today END,
            today + coalesce(s.welcome_valid_days, 60))
    RETURNING * INTO r;
  END IF;

  RETURN jsonb_build_object('ok', true, 'new', is_new,
    'welcome_pct', r.pct, 'valid_from', r.valid_from, 'valid_until', r.valid_until);
END;
$$;

-- Best offer this phone can use today (percent only, no personal data).
CREATE OR REPLACE FUNCTION public.guest_offer(p_restaurant UUID, p_phone TEXT)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((
    SELECT jsonb_build_object('pct', r.pct, 'kind', r.kind, 'valid_until', r.valid_until)
      FROM public.guest_rewards r JOIN public.guests g ON g.id = r.guest_id
     WHERE r.restaurant_id = p_restaurant AND g.phone = public.clean_in_phone(p_phone)
       AND r.used_at IS NULL
       AND (now() AT TIME ZONE 'Asia/Kolkata')::date BETWEEN r.valid_from AND r.valid_until
       AND public.is_ultra(p_restaurant)
     ORDER BY r.pct DESC, r.valid_until LIMIT 1), '{}'::jsonb);
$$;

-- Apply that offer to a just-placed order (same phone as the order). Returns the discount.
CREATE OR REPLACE FUNCTION public.guest_apply_offer(p_order UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders;
  r public.guest_rewards;
  amt NUMERIC;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL OR o.reward_id IS NOT NULL OR o.customer_phone IS NULL THEN RETURN '{}'::jsonb; END IF;
  IF o.created_at < now() - interval '15 minutes' THEN RETURN '{}'::jsonb; END IF;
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

GRANT EXECUTE ON FUNCTION public.guest_card(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guest_join(UUID, TEXT, TEXT, DATE, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guest_offer(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guest_apply_offer(UUID) TO anon, authenticated;

-- A guest can stop marketing messages (used by the WhatsApp "STOP" reply and the owner).
CREATE OR REPLACE FUNCTION public.guest_opt_out(p_restaurant UUID, p_phone TEXT)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.guests SET marketing_opt_in = false, opted_out_at = now()
   WHERE restaurant_id = p_restaurant AND phone = public.clean_in_phone(p_phone)
  RETURNING true;
$$;
REVOKE ALL ON FUNCTION public.guest_opt_out(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guest_opt_out(UUID, TEXT) TO authenticated;

-- -------------------------------------------------------------------------------------
-- 6. Shared food photo library
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.image_library (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  aliases     TEXT[] NOT NULL DEFAULT '{}',
  image_url   TEXT NOT NULL,
  is_veg      BOOLEAN,
  source      TEXT NOT NULL DEFAULT 'make-a-brand',   -- make-a-brand | restaurant (with permission) | stock
  credit      TEXT,
  approved    BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.image_library ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone reads approved photos" ON public.image_library;
CREATE POLICY "Anyone reads approved photos" ON public.image_library FOR SELECT USING (approved);
DROP POLICY IF EXISTS "Admins manage photo library" ON public.image_library;
CREATE POLICY "Admins manage photo library" ON public.image_library FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_from_library BOOLEAN NOT NULL DEFAULT false;

-- Starter photos (the ones already used on makeabrand.in). Only added if the library is empty.
INSERT INTO public.image_library (name, aliases, image_url, is_veg, source)
SELECT * FROM (VALUES
  ('Pesto Pasta', ARRAY['pesto pasta','pasta pesto','basil pasta'], 'https://makeabrand.in/landing/pesto.webp', true, 'make-a-brand'),
  ('Cappuccino', ARRAY['cappuccino','coffee','latte','hot coffee'], 'https://makeabrand.in/landing/food2.webp', true, 'make-a-brand'),
  ('Pav Bhaji', ARRAY['pav bhaji','pao bhaji'], 'https://makeabrand.in/landing/food1.webp', true, 'make-a-brand'),
  ('Samosa', ARRAY['samosa','samosas','aloo samosa'], 'https://makeabrand.in/landing/food5.webp', true, 'make-a-brand'),
  ('Veg Thali', ARRAY['veg thali','thali','meals','veg meals'], 'https://makeabrand.in/landing/food3.webp', true, 'make-a-brand'),
  ('Raspberry Cream Cake', ARRAY['cake','pastry','cream cake','raspberry cake'], 'https://makeabrand.in/landing/food6.webp', true, 'make-a-brand'),
  ('Idli Sambar', ARRAY['idli','idli sambar','idly'], 'https://makeabrand.in/landing/food7.webp', true, 'make-a-brand'),
  ('French Toast', ARRAY['french toast'], 'https://makeabrand.in/landing/food4.webp', true, 'make-a-brand'),
  ('Cheeseburger', ARRAY['burger','cheese burger','double cheeseburger','chicken burger'], 'https://makeabrand.in/landing/food8.webp', false, 'make-a-brand'),
  ('Spaghetti', ARRAY['spaghetti','red sauce pasta','arrabbiata','pasta arrabiata'], 'https://makeabrand.in/landing/fork.webp', true, 'make-a-brand'),
  ('Garden Salad', ARRAY['salad','green salad','veg salad'], 'https://makeabrand.in/landing/food9.webp', true, 'make-a-brand'),
  ('Pancakes', ARRAY['pancake','pancakes'], 'https://makeabrand.in/landing/food10.webp', true, 'make-a-brand'),
  ('Pizza', ARRAY['pizza','margherita','margherita pizza','veg pizza'], 'https://makeabrand.in/landing/food11.webp', true, 'make-a-brand'),
  ('Donuts', ARRAY['donut','doughnut','donuts'], 'https://makeabrand.in/landing/food12.webp', true, 'make-a-brand')
) v(name, aliases, image_url, is_veg, source)
WHERE NOT EXISTS (SELECT 1 FROM public.image_library);

-- Admin helper: dish photos already on menus, to pick from (with the restaurant's permission).
CREATE OR REPLACE FUNCTION public.admin_menu_photo_candidates(p_search TEXT DEFAULT NULL, p_limit INT DEFAULT 60)
RETURNS TABLE (product_name TEXT, image_url TEXT, restaurant_name TEXT, uses BIGINT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admins only'; END IF;
  RETURN QUERY
  SELECT min(p.name)::text, p.image_url, min(r.name)::text, count(*)
    FROM public.products p JOIN public.restaurants r ON r.id = p.restaurant_id
   WHERE p.image_url IS NOT NULL AND p.image_url <> '' AND NOT p.image_from_library AND p.deleted_at IS NULL
     AND (p_search IS NULL OR p.name ILIKE '%' || p_search || '%')
     AND NOT EXISTS (SELECT 1 FROM public.image_library il WHERE il.image_url = p.image_url)
   GROUP BY p.image_url ORDER BY count(*) DESC, min(p.name) LIMIT greatest(1, least(p_limit, 200));
END;
$$;
REVOKE ALL ON FUNCTION public.admin_menu_photo_candidates(TEXT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_menu_photo_candidates(TEXT, INT) TO authenticated;

-- -------------------------------------------------------------------------------------
-- 8. Counter-only items (cigarettes, chewing gum, lighters, packaged drinks…)
--    Billed from the orders panel, never shown on the guests' QR menu.
-- -------------------------------------------------------------------------------------
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS counter_only BOOLEAN NOT NULL DEFAULT false;

-- -------------------------------------------------------------------------------------
-- 9. Sales leads from the makeabrand.in pop-up ("our team will call you")
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sales_leads (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  business_name TEXT NOT NULL,
  phone         TEXT NOT NULL,
  page          TEXT,
  status        TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'called', 'interested', 'signed_up', 'not_interested')),
  note          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sales_leads_created ON public.sales_leads(created_at DESC);
ALTER TABLE public.sales_leads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage leads" ON public.sales_leads;
CREATE POLICY "Admins manage leads" ON public.sales_leads FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Visitors submit through this function only (they can't read anyone's leads).
CREATE OR REPLACE FUNCTION public.submit_sales_lead(p_name TEXT, p_business TEXT, p_phone TEXT, p_page TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ph TEXT := public.clean_in_phone(p_phone);
  n TEXT := left(trim(coalesce(p_name, '')), 80);
  b TEXT := left(trim(coalesce(p_business, '')), 120);
BEGIN
  IF n = '' OR b = '' THEN RETURN jsonb_build_object('ok', false, 'error', 'missing'); END IF;
  IF ph IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'bad_phone'); END IF;
  -- same number again within a day: update instead of adding a duplicate
  UPDATE public.sales_leads SET name = n, business_name = b, page = left(p_page, 200), updated_at = now()
   WHERE phone = ph AND created_at > now() - interval '1 day';
  IF NOT FOUND THEN
    IF (SELECT count(*) FROM public.sales_leads WHERE created_at > now() - interval '1 minute') > 30 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'busy');
    END IF;
    INSERT INTO public.sales_leads (name, business_name, phone, page) VALUES (n, b, ph, left(p_page, 200));
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;
GRANT EXECUTE ON FUNCTION public.submit_sales_lead(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- -------------------------------------------------------------------------------------
-- 7. Live updates for the kitchen screen and alerts
-- -------------------------------------------------------------------------------------
-- Orders change on one screen (orders panel) and show at once on the other (kitchen), and stock
-- updates live after every order. Each table is added only if it isn't published already.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['alerts', 'orders', 'order_items', 'inventory_items', 'inventory_movements'] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL;
    END;
  END LOOP;
END $$;
