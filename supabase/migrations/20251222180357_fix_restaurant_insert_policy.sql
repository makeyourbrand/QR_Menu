-- Drop the existing insert policy
DROP POLICY IF EXISTS "Owners can insert restaurants" ON public.restaurants;

-- Create a proper insert policy with WITH CHECK
CREATE POLICY "Owners can insert restaurants" ON public.restaurants
  FOR INSERT 
  WITH CHECK (auth.uid() = owner_id);;
