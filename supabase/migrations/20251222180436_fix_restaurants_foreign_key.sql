-- Drop the foreign key constraint that references our custom users table
ALTER TABLE public.restaurants DROP CONSTRAINT IF EXISTS restaurants_owner_id_fkey;

-- The owner_id will now reference auth.users.id directly (no FK constraint needed as RLS handles security);
