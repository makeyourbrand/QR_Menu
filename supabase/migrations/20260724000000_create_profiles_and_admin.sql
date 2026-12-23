-- Migration: Create profiles table, triggers, and admin settings for Master Admin Panel
-- Date: 2026-07-24

-- Enable pgcrypto extension for hashing passwords
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Create profiles table in public schema
CREATE TABLE IF NOT EXISTS public.owner_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  is_admin BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.owner_profiles ENABLE ROW LEVEL SECURITY;

-- 2. Create system settings table for admin configurations
CREATE TABLE IF NOT EXISTS public.system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Enable RLS on system_settings (Admins only)
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Insert default action password: 'admin123' (SHA-256 hashed)
INSERT INTO public.system_settings (key, value)
VALUES ('admin_action_password_hash', encode(digest('admin123', 'sha256'), 'hex'))
ON CONFLICT (key) DO NOTHING;

-- 3. Create triggers to sync users from auth.users to public.owner_profiles
CREATE OR REPLACE FUNCTION public.handle_user_sync()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.owner_profiles (id, email, full_name, is_admin)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'owner_name', 'Unnamed Owner'),
    COALESCE((NEW.raw_app_meta_data->>'is_admin')::boolean, FALSE)
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    is_admin = EXCLUDED.is_admin;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for auth.users INSERT or UPDATE
DROP TRIGGER IF EXISTS on_auth_user_changes ON auth.users;
CREATE TRIGGER on_auth_user_changes
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_sync();

-- Trigger function for auth.users DELETE
CREATE OR REPLACE FUNCTION public.handle_user_delete()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM public.owner_profiles WHERE id = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for auth.users DELETE
DROP TRIGGER IF EXISTS on_auth_user_deleted ON auth.users;
CREATE TRIGGER on_auth_user_deleted
  AFTER DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_delete();

-- 4. Backfill existing users from auth.users to public.owner_profiles
INSERT INTO public.owner_profiles (id, email, full_name, is_admin)
SELECT 
  id,
  email,
  COALESCE(raw_user_meta_data->>'full_name', raw_user_meta_data->>'owner_name', 'Unnamed Owner'),
  COALESCE((raw_app_meta_data->>'is_admin')::boolean, FALSE)
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- 5. Create is_admin() security definer function to avoid RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.owner_profiles
    WHERE id = auth.uid() AND is_admin = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Create custom admin action password verification function
CREATE OR REPLACE FUNCTION public.verify_admin_action_password(entered_password text)
RETURNS boolean AS $$
DECLARE
  stored_hash text;
BEGIN
  -- Only allow admin users to perform this validation check
  IF NOT public.is_admin() THEN
    RETURN false;
  END IF;

  SELECT value INTO stored_hash FROM public.system_settings WHERE key = 'admin_action_password_hash';
  
  IF stored_hash IS NULL THEN
    RETURN false;
  END IF;

  RETURN stored_hash = encode(digest(entered_password, 'sha256'), 'hex');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. RLS Policies for profiles table
DROP POLICY IF EXISTS "Users can view own profile" ON public.owner_profiles;
CREATE POLICY "Users can view own profile" ON public.owner_profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.owner_profiles;
CREATE POLICY "Users can update own profile" ON public.owner_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.owner_profiles;
CREATE POLICY "Admins can manage all profiles" ON public.owner_profiles
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- System settings RLS policy
DROP POLICY IF EXISTS "Admins can manage system settings" ON public.system_settings;
CREATE POLICY "Admins can manage system settings" ON public.system_settings
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8. RLS Policies for Admin bypass on other tables (Additive)

-- Restaurants admin policy
DROP POLICY IF EXISTS "Admins can manage all restaurants" ON public.restaurants;
CREATE POLICY "Admins can manage all restaurants" ON public.restaurants
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Categories admin policy
DROP POLICY IF EXISTS "Admins can manage all categories" ON public.categories;
CREATE POLICY "Admins can manage all categories" ON public.categories
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Products admin policy
DROP POLICY IF EXISTS "Admins can manage all products" ON public.products;
CREATE POLICY "Admins can manage all products" ON public.products
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Orders admin policy
DROP POLICY IF EXISTS "Admins can manage all orders" ON public.orders;
CREATE POLICY "Admins can manage all orders" ON public.orders
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Order Items admin policy
DROP POLICY IF EXISTS "Admins can manage all order items" ON public.order_items;
CREATE POLICY "Admins can manage all order items" ON public.order_items
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
