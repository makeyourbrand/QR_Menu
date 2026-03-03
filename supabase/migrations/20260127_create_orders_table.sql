-- Migration: Create orders and order_items tables for Standard Plan Order Feature
-- This is an ADDITIVE migration - no existing tables are modified

-- Create orders table
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  order_token TEXT NOT NULL, -- Unique short token like 'A7K3'
  table_number INTEGER NOT NULL,
  customer_phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, confirmed, preparing, completed, cancelled
  payment_mode TEXT DEFAULT 'cash', -- 'cash' only for now, 'online' future
  payment_status TEXT DEFAULT 'pending', -- pending, paid
  total_amount NUMERIC(10, 2) NOT NULL,
  customer_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create order_items table
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id),
  product_name TEXT NOT NULL, -- Snapshot of product name at order time
  product_price NUMERIC(10, 2) NOT NULL, -- Snapshot of price at order time
  quantity INTEGER NOT NULL DEFAULT 1,
  subtotal NUMERIC(10, 2) NOT NULL
);

-- Indexes for performance
CREATE INDEX idx_orders_restaurant ON public.orders(restaurant_id);
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_created ON public.orders(created_at DESC);
CREATE INDEX idx_orders_token ON public.orders(order_token);
CREATE INDEX idx_order_items_order ON public.order_items(order_id);

-- Unique constraint: order_token must be unique per restaurant
-- Note: With 810,000 possible 4-char tokens, collision is very rare
-- The API handles collision by regenerating tokens
CREATE UNIQUE INDEX idx_orders_token_unique ON public.orders(restaurant_id, order_token);

-- RLS Policies for orders table
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Anyone can INSERT orders (public ordering, no auth required)
CREATE POLICY "Anyone can create orders"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Only restaurant owner can SELECT their orders
CREATE POLICY "Restaurant owner can view their orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (
    restaurant_id IN (
      SELECT id FROM public.restaurants WHERE owner_id = auth.uid()
    )
  );

-- Only restaurant owner can UPDATE their orders (status changes)
CREATE POLICY "Restaurant owner can update their orders"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (
    restaurant_id IN (
      SELECT id FROM public.restaurants WHERE owner_id = auth.uid()
    )
  );

-- RLS Policies for order_items table
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Anyone can INSERT order_items (as part of order creation)
CREATE POLICY "Anyone can create order items"
  ON public.order_items
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Only restaurant owner can SELECT order_items for their orders
CREATE POLICY "Restaurant owner can view their order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    order_id IN (
      SELECT id FROM public.orders WHERE restaurant_id IN (
        SELECT id FROM public.restaurants WHERE owner_id = auth.uid()
      )
    )
  );

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION update_orders_updated_at();
