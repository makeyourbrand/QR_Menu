-- Add is_veg column to products table
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_veg BOOLEAN NOT NULL DEFAULT TRUE;;
