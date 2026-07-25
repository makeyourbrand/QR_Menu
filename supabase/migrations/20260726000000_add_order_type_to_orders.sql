-- Migration: Add order_type column to public.orders table
-- Supports tracking whether an order is 'dine_in' or 'takeaway'.

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS order_type TEXT NOT NULL DEFAULT 'dine_in';
