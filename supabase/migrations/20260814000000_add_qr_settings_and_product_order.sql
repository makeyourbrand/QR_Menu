-- Migration: Add QR settings and product sorting/deletion fields
-- Supports persistent QR code generator settings, manual playlist-like product ordering, and soft-deletion (Trash Bin).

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
