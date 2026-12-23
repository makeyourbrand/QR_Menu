-- Menu sorting: owner-picked "Recommended" dishes and public order counts for "Most ordered".

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_recommended boolean NOT NULL DEFAULT false;

-- How many of each dish a restaurant sold in the last 30 days (cancelled orders excluded).
-- Only totals per dish are returned, no order or customer details, so guests can call it.
CREATE OR REPLACE FUNCTION public.product_order_counts(p_restaurant_id uuid)
RETURNS TABLE (product_id uuid, qty bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT oi.product_id, SUM(oi.quantity)::bigint AS qty
  FROM public.order_items oi
  JOIN public.orders o ON o.id = oi.order_id
  WHERE o.restaurant_id = p_restaurant_id
    AND o.created_at >= now() - interval '30 days'
    AND coalesce(o.status, '') <> 'cancelled'
    AND oi.product_id IS NOT NULL
  GROUP BY oi.product_id;
$$;

REVOKE ALL ON FUNCTION public.product_order_counts(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.product_order_counts(uuid) TO anon, authenticated;
