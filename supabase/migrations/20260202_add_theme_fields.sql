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
