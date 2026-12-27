// Shared helpers for edge functions that act on behalf of a signed-in owner.
// Folders starting with "_" are not deployed as functions by the Supabase CLI.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.89.0";

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

/** Service-role client. Bypasses RLS — only ever use it server-side. */
export function adminClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) {
    throw new HttpError(500, "server_misconfigured", "Supabase env not available");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface OwnerRestaurant {
  id: string;
  name: string;
  plan_type: string | null;
  plan_start_date: string | null;
  plan_end_date: string | null;
}

/**
 * Verifies the caller's Supabase JWT (against the Auth server, not just by
 * decoding it) and loads the newest restaurant they own — the same one the
 * dashboard shows (getMyRestaurants orders by created_at desc).
 */
export async function getCallerRestaurant(
  req: Request,
  admin: SupabaseClient,
  restaurantId?: string | null,
): Promise<{ userId: string; restaurant: OwnerRestaurant }> {
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) throw new HttpError(401, "unauthorized", "Missing access token");

  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData?.user) {
    throw new HttpError(401, "unauthorized", "Invalid or expired session");
  }

  // With several outlets the app sends the one picked in the switcher; it must be the caller's own.
  let q = admin
    .from("restaurants")
    .select("id, name, plan_type, plan_start_date, plan_end_date")
    .eq("owner_id", userData.user.id);
  if (restaurantId) q = q.eq("id", restaurantId);
  let { data: restaurant, error } = await q
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  // An outlet id that isn't theirs (or no longer exists): fall back to their newest outlet.
  if (!error && !restaurant && restaurantId) {
    ({ data: restaurant, error } = await admin
      .from("restaurants")
      .select("id, name, plan_type, plan_start_date, plan_end_date")
      .eq("owner_id", userData.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle());
  }

  if (error) throw new HttpError(500, "db_error", "Could not load restaurant");
  if (!restaurant) throw new HttpError(404, "no_restaurant", "No restaurant found for this account");

  return { userId: userData.user.id, restaurant: restaurant as OwnerRestaurant };
}

export function isUltraProActive(r: OwnerRestaurant, now = new Date()): boolean {
  return r.plan_type === "pro" && !!r.plan_end_date && new Date(r.plan_end_date) > now;
}

/** The caller's user id, from their Supabase JWT (verified with Supabase Auth). */
export async function getCallerId(req: Request, admin: SupabaseClient): Promise<string> {
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) throw new HttpError(401, "unauthorized", "Missing access token");
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, "unauthorized", "Invalid or expired session");
  return data.user.id;
}

/** Owner of the outlet, or active staff with one of `roles` (staff need Ultra Pro). */
export async function assertOutletAccess(
  admin: SupabaseClient,
  userId: string,
  restaurantId: string,
  roles: string[] = [],
): Promise<OwnerRestaurant & { owner_id: string }> {
  const { data: r } = await admin
    .from("restaurants")
    .select("id, name, owner_id, plan_type, plan_start_date, plan_end_date")
    .eq("id", restaurantId)
    .maybeSingle();
  if (!r) throw new HttpError(404, "no_restaurant", "Restaurant not found");
  if (r.owner_id === userId) return r as any;
  if (roles.length) {
    const { data: s } = await admin
      .from("outlet_staff")
      .select("role")
      .eq("restaurant_id", restaurantId)
      .eq("user_id", userId)
      .eq("active", true)
      .maybeSingle();
    if (s && roles.includes(s.role) && isUltraProActive(r as any)) return r as any;
  }
  throw new HttpError(403, "forbidden", "You don't have access to this outlet");
}
