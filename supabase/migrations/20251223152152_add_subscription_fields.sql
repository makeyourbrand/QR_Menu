ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS plan_type TEXT DEFAULT 'free';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS plan_start_date TIMESTAMPTZ;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS plan_end_date TIMESTAMPTZ;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS last_payment_amount INTEGER;;
