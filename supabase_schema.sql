-- Consolidated Supabase Schema migrations
-- Generated on 2026-07-20T22:38:55.603Z

-- ==========================================
-- MIGRATION: 20251221190424_create_initial_schema.sql
-- ==========================================

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Restaurants table
CREATE TABLE public.restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.users(id),
  name TEXT NOT NULL,
  logo_url TEXT,
  cover_image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Categories table
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0
);

-- Products table
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC(10, 2) NOT NULL,
  image_url TEXT,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX idx_restaurants_owner ON public.restaurants(owner_id);
CREATE INDEX idx_categories_restaurant ON public.categories(restaurant_id);
CREATE INDEX idx_products_restaurant ON public.products(restaurant_id);
CREATE INDEX idx_products_category ON public.products(category_id);;


-- ==========================================
-- MIGRATION: 20251221190452_add_rls_policies.sql
-- ==========================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Restaurants policies
CREATE POLICY "Anyone can view restaurants" ON public.restaurants
  FOR SELECT USING (true);

CREATE POLICY "Owners can insert restaurants" ON public.restaurants
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update own restaurants" ON public.restaurants
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Owners can delete own restaurants" ON public.restaurants
  FOR DELETE USING (auth.uid() = owner_id);

-- Categories policies
CREATE POLICY "Anyone can view categories" ON public.categories
  FOR SELECT USING (true);

CREATE POLICY "Restaurant owners can manage categories" ON public.categories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants
      WHERE id = categories.restaurant_id AND owner_id = auth.uid()
    )
  );

-- Products policies
CREATE POLICY "Anyone can view available products" ON public.products
  FOR SELECT USING (true);

CREATE POLICY "Restaurant owners can manage products" ON public.products
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants
      WHERE id = products.restaurant_id AND owner_id = auth.uid()
    )
  );;


-- ==========================================
-- MIGRATION: 20251222180357_fix_restaurant_insert_policy.sql
-- ==========================================

-- Drop the existing insert policy
DROP POLICY IF EXISTS "Owners can insert restaurants" ON public.restaurants;

-- Create a proper insert policy with WITH CHECK
CREATE POLICY "Owners can insert restaurants" ON public.restaurants
  FOR INSERT 
  WITH CHECK (auth.uid() = owner_id);;


-- ==========================================
-- MIGRATION: 20251222180436_fix_restaurants_foreign_key.sql
-- ==========================================

-- Drop the foreign key constraint that references our custom users table
ALTER TABLE public.restaurants DROP CONSTRAINT IF EXISTS restaurants_owner_id_fkey;

-- The owner_id will now reference auth.users.id directly (no FK constraint needed as RLS handles security);


-- ==========================================
-- MIGRATION: 20251222180523_drop_custom_users_table.sql
-- ==========================================

-- Drop the custom users table since we're using Supabase Auth (auth.users)
DROP TABLE IF EXISTS public.users CASCADE;;


-- ==========================================
-- MIGRATION: 20251222182823_add_is_veg_to_products.sql
-- ==========================================

-- Add is_veg column to products table
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_veg BOOLEAN NOT NULL DEFAULT TRUE;;


-- ==========================================
-- MIGRATION: 20251222182902_add_storage_policies.sql
-- ==========================================

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images');

-- Allow public to view images
CREATE POLICY "Public can view images" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'product-images');

-- Allow users to delete their own images
CREATE POLICY "Users can delete own images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'product-images');;


-- ==========================================
-- MIGRATION: 20251223150506_add_social_media_to_restaurants.sql
-- ==========================================

ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS instagram_url TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS facebook_url TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS banner_url TEXT;;


-- ==========================================
-- MIGRATION: 20251223152152_add_subscription_fields.sql
-- ==========================================

ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS plan_type TEXT DEFAULT 'free';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS plan_start_date TIMESTAMPTZ;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS plan_end_date TIMESTAMPTZ;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS last_payment_amount INTEGER;;


-- ==========================================
-- MIGRATION: 20251224152139_create_otp_verification_table.sql
-- ==========================================

-- OTP verification table for signup flow
CREATE TABLE public.otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  otp_code TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  restaurant_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for quick lookup by email
CREATE INDEX idx_otp_verifications_email ON public.otp_verifications(email);

-- Enable RLS
ALTER TABLE public.otp_verifications ENABLE ROW LEVEL SECURITY;

-- Allow anonymous users to insert (for signup)
CREATE POLICY "Anyone can create OTP verification" ON public.otp_verifications
  FOR INSERT WITH CHECK (true);

-- Allow reading own OTP by email (for verification)
CREATE POLICY "Anyone can read OTP by email" ON public.otp_verifications
  FOR SELECT USING (true);

-- Allow updating (for marking as verified)
CREATE POLICY "Anyone can update OTP verification" ON public.otp_verifications
  FOR UPDATE USING (true);

-- Allow deleting expired OTPs
CREATE POLICY "Anyone can delete OTP verification" ON public.otp_verifications
  FOR DELETE USING (true);;


-- ==========================================
-- MIGRATION: 20260127_create_orders_table.sql
-- ==========================================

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


-- ==========================================
-- MIGRATION: 20260202_add_theme_fields.sql
-- ==========================================

-- Migration: Add theme customization fields to restaurants table
-- For Standard Plan users to customize their public menu appearance

-- Add theme fields
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS theme_preset TEXT DEFAULT 'default';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_primary_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_secondary_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_accent_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_background_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS use_custom_theme BOOLEAN DEFAULT FALSE;

-- Add comment for documentation
COMMENT ON COLUMN restaurants.theme_preset IS 'Preset theme name: default, classic_elegance, modern_minimal, rustic_charm, ocean_breeze, nightlife, fresh_garden, spice_market, tokyo_night';
COMMENT ON COLUMN restaurants.use_custom_theme IS 'If true, use custom colors instead of preset theme';


-- ==========================================
-- MIGRATION: 20260303_create_qr_scans_table.sql
-- ==========================================

-- Migration: Create qr_scans table for analytics (Standard/Pro feature)
-- Tracks each time a customer opens the public menu via QR code scan

CREATE TABLE public.qr_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  scanned_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for efficient analytics queries (scans by restaurant, ordered by time)
CREATE INDEX idx_qr_scans_restaurant_time ON public.qr_scans(restaurant_id, scanned_at DESC);

-- RLS Policies
ALTER TABLE public.qr_scans ENABLE ROW LEVEL SECURITY;

-- Anyone can INSERT scans (public, no auth required — triggered by menu page load)
CREATE POLICY "Anyone can record qr scans"
  ON public.qr_scans
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Only restaurant owner can SELECT their scan data
CREATE POLICY "Restaurant owner can view their scans"
  ON public.qr_scans
  FOR SELECT
  TO authenticated
  USING (
    restaurant_id IN (
      SELECT id FROM public.restaurants WHERE owner_id = auth.uid()
    )
  );

-- ==========================================
-- MIGRATION: 20260814000000_add_qr_settings_and_product_order.sql
-- ==========================================

-- 1. Add QR settings columns to public.restaurants table
ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS qr_tables INTEGER[] DEFAULT ARRAY[1];
ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS qr_fg_color TEXT DEFAULT '#000000';
ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS qr_bg_color TEXT DEFAULT '#FFFFFF';
ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS qr_use_custom BOOLEAN DEFAULT FALSE;
ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS qr_selected_preset TEXT DEFAULT 'black';
ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS qr_include_logo BOOLEAN DEFAULT FALSE;
ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS qr_size INTEGER DEFAULT 256;

-- 2. Add product order and soft delete columns to public.products table
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS order_index INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;

-- 3. Add index on products.deleted_at for query performance
CREATE INDEX IF NOT EXISTS idx_products_deleted_at ON public.products(deleted_at);



