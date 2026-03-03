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
