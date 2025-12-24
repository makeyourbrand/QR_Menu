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
