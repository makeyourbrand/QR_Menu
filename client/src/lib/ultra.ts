// Milestone 2 (Ultra Pro): outlets, staff, inventory, recipes, suppliers, alerts, guests,
// campaigns, photo library and owner WhatsApp. Tables are new, so they are untyped here.
import { supabase } from "./supabase";

const db = supabase as any;

// ---------------------------------------------------------------- types
export type StaffRole = "manager" | "kitchen" | "cashier";
export type MyRole = "owner" | StaffRole;
export type Unit = "kg" | "g" | "l" | "ml" | "pcs" | "pack" | "dozen";
export const UNITS: Unit[] = ["kg", "g", "l", "ml", "pcs", "pack", "dozen"];

export interface Staff {
  id: string;
  restaurant_id: string;
  user_id: string;
  role: StaffRole;
  display_name: string;
  phone: string | null;
  active: boolean;
  created_at: string;
}
export interface UltraSettings {
  restaurant_id: string;
  guest_capture: boolean;
  welcome_pct: number;
  welcome_next_visit: boolean;
  welcome_valid_days: number;
  birthday_pct: number;
  birthday_valid_days: number;
  owner_whatsapp: string | null;
  order_alerts: boolean;
  alerts_paused_until: string | null;
  daily_brief: boolean;
  daily_brief_hour: number;
  bot_enabled: boolean;
  whatsapp_alerts?: boolean; // master switch for all WhatsApp alerts to the owner
  payment_alerts?: boolean;
  stock_alerts?: boolean;
}
export interface InventoryItem {
  id: string;
  restaurant_id: string;
  name: string;
  unit: Unit;
  daily_par: number;
  alert_at: number;
  current_stock: number;
  cost_per_unit: number | null;
  supplier_id: string | null;
  is_active: boolean;
  updated_at: string;
}
export interface Movement {
  id: string;
  item_id: string;
  change: number;
  reason: "opening" | "received" | "used" | "returned" | "wastage" | "count" | "adjust";
  order_id: string | null;
  note: string | null;
  created_at: string;
}
export interface RecipeLine {
  id?: string;
  product_id: string;
  item_id: string;
  qty: number;
}
export interface Supplier {
  id: string;
  restaurant_id: string;
  name: string;
  whatsapp: string | null;
  auto_send: boolean;
  notes: string | null;
}
export interface POLine {
  id: string;
  item_id: string;
  qty_ordered: number;
  qty_received: number | null;
}
export interface PurchaseOrder {
  id: string;
  restaurant_id: string;
  supplier_id: string | null;
  status: "draft" | "sent" | "received" | "cancelled";
  note: string | null;
  created_at: string;
  sent_at: string | null;
  received_at: string | null;
  purchase_order_lines: POLine[];
}
export interface Alert {
  id: string;
  restaurant_id: string;
  kind: string;
  title: string;
  body: string | null;
  item_id: string | null;
  created_at: string;
  read_at: string | null;
}
export interface Guest {
  id: string;
  phone: string;
  name: string | null;
  dob: string | null;
  marketing_opt_in: boolean;
  visits: number;
  joined_at: string;
  last_seen_at: string;
}
export interface Campaign {
  id: string;
  title: string;
  message: string;
  offer_pct: number | null;
  valid_until: string | null;
  status: "draft" | "sent";
  sent_count: number;
  test_mode: boolean;
  created_at: string;
  sent_at: string | null;
}
export interface MessageLog {
  id: string;
  to_phone: string | null;
  kind: string;
  body: string | null;
  status: string;
  error: string | null;
  created_at: string;
}
export interface LibraryImage {
  id: string;
  name: string;
  aliases: string[];
  image_url: string;
  is_veg: boolean | null;
  source: string;
  credit: string | null;
  approved: boolean;
}

function check<T>(res: { data: T; error: any }): T {
  if (res.error) throw new Error(res.error.message || String(res.error));
  return res.data;
}

// ---------------------------------------------------------------- active outlet
const ACTIVE_KEY = "mab_active_outlet";
export function getActiveOutletId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}
export function setActiveOutletId(id: string) {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {}
}

/** Restaurants this user can open: owned ones + outlets where they are staff. Active outlet first. */
export async function loadMyOutlets(userId: string): Promise<any[]> {
  const owned = check(await db.from("restaurants").select("*").eq("owner_id", userId).order("created_at", { ascending: false })) as any[];
  let staffed: any[] = [];
  try {
    const memberships = check(await db.from("outlet_staff").select("restaurant_id, role").eq("user_id", userId).eq("active", true)) as any[];
    const ids = memberships.map((m) => m.restaurant_id).filter((id) => !owned.some((o) => o.id === id));
    if (ids.length) {
      const rows = check(await db.from("restaurants").select("*").in("id", ids)) as any[];
      staffed = rows.map((r) => ({ ...r, my_role: memberships.find((m) => m.restaurant_id === r.id)?.role }));
    }
  } catch {
    // outlet_staff not created yet (migration not run): owner-only as before
  }
  const all = [...owned.map((r) => ({ ...r, my_role: "owner" })), ...staffed];
  const active = getActiveOutletId();
  const idx = active ? all.findIndex((r) => r.id === active) : -1;
  if (idx > 0) all.unshift(...all.splice(idx, 1));
  return all;
}

export const roleOf = (restaurant: any): MyRole => (restaurant?.my_role as MyRole) || "owner";

export async function createOutlet(name: string, copyMenuFrom?: string | null): Promise<string> {
  return check(await db.rpc("create_outlet", { p_name: name, p_copy_menu_from: copyMenuFrom || null }));
}

// ---------------------------------------------------------------- staff
export async function listStaff(restaurantId: string): Promise<Staff[]> {
  return check(await db.from("outlet_staff").select("*").eq("restaurant_id", restaurantId).order("created_at"));
}
export async function addStaff(v: { restaurantId: string; email: string; password: string; name: string; role: StaffRole; phone?: string }) {
  return check(
    await db.rpc("owner_add_staff", {
      p_restaurant: v.restaurantId,
      p_email: v.email,
      p_password: v.password,
      p_name: v.name,
      p_role: v.role,
      p_phone: v.phone || null,
    }),
  );
}
export async function updateStaff(id: string, patch: Partial<Pick<Staff, "role" | "active" | "display_name" | "phone">>) {
  return check(await db.from("outlet_staff").update(patch).eq("id", id));
}
export async function removeStaff(id: string) {
  return check(await db.from("outlet_staff").delete().eq("id", id));
}
export async function resetStaffPassword(id: string, password: string) {
  return check(await db.rpc("owner_reset_staff_password", { p_staff: id, p_password: password }));
}

// ---------------------------------------------------------------- settings
export const DEFAULT_SETTINGS: Omit<UltraSettings, "restaurant_id"> = {
  guest_capture: true,
  welcome_pct: 10,
  welcome_next_visit: true,
  welcome_valid_days: 60,
  birthday_pct: 20,
  birthday_valid_days: 7,
  owner_whatsapp: null,
  order_alerts: true,
  alerts_paused_until: null,
  daily_brief: true,
  daily_brief_hour: 9,
  bot_enabled: true,
};
export async function getSettings(restaurantId: string): Promise<UltraSettings> {
  const row = check(await db.from("ultra_settings").select("*").eq("restaurant_id", restaurantId).maybeSingle());
  return { ...DEFAULT_SETTINGS, restaurant_id: restaurantId, ...(row || {}) };
}
export async function saveSettings(restaurantId: string, patch: Partial<UltraSettings>) {
  return check(
    await db
      .from("ultra_settings")
      .upsert({ restaurant_id: restaurantId, ...patch, updated_at: new Date().toISOString() }, { onConflict: "restaurant_id" }),
  );
}

// ---------------------------------------------------------------- inventory
export async function listItems(restaurantId: string): Promise<InventoryItem[]> {
  const rows = check(await db.from("inventory_items").select("*").eq("restaurant_id", restaurantId).eq("is_active", true).order("name"));
  return (rows as any[]).map((r) => ({ ...r, daily_par: +r.daily_par, alert_at: +r.alert_at, current_stock: +r.current_stock }));
}
export async function saveItem(restaurantId: string, item: Partial<InventoryItem> & { name: string }) {
  const body = {
    restaurant_id: restaurantId,
    name: item.name.trim(),
    unit: item.unit || "kg",
    daily_par: Number(item.daily_par) || 0,
    alert_at: Number(item.alert_at) || 0,
    cost_per_unit: item.cost_per_unit === null || item.cost_per_unit === undefined || (item.cost_per_unit as any) === "" ? null : Number(item.cost_per_unit),
    supplier_id: item.supplier_id || null,
    updated_at: new Date().toISOString(),
  };
  if (item.id) return check(await db.from("inventory_items").update(body).eq("id", item.id).select().single());
  return check(await db.from("inventory_items").insert(body).select().single());
}
/** Create many items at once (setup / dictate). Each with an opening stock. */
export async function addItems(restaurantId: string, rows: { name: string; unit: Unit; daily_par: number; opening?: number }[]) {
  const created = check(
    await db
      .from("inventory_items")
      .insert(rows.map((r) => ({ restaurant_id: restaurantId, name: r.name.trim(), unit: r.unit, daily_par: r.daily_par, alert_at: +(r.daily_par * 0.3).toFixed(3) })))
      .select(),
  ) as any[];
  const opening = created
    .map((c, i) => ({ c, q: rows[i].opening ?? 0 }))
    .filter((x) => x.q > 0)
    .map((x) => ({ restaurant_id: restaurantId, item_id: x.c.id, change: x.q, reason: "opening", note: "Opening stock" }));
  if (opening.length) check(await db.from("inventory_movements").insert(opening));
  return created;
}
export async function archiveItem(id: string) {
  return check(await db.from("inventory_items").update({ is_active: false }).eq("id", id));
}
export async function addMovement(restaurantId: string, itemId: string, change: number, reason: Movement["reason"], note?: string) {
  if (!change) return;
  return check(await db.from("inventory_movements").insert({ restaurant_id: restaurantId, item_id: itemId, change, reason, note: note || null }));
}
/** End-of-day count: records counted − expected for each item. */
export async function recordCount(restaurantId: string, items: InventoryItem[], counted: Record<string, number>) {
  const rows = items
    .filter((it) => counted[it.id] !== undefined && !Number.isNaN(counted[it.id]))
    .map((it) => ({ restaurant_id: restaurantId, item_id: it.id, change: +(counted[it.id] - it.current_stock).toFixed(3), reason: "count", note: "Stock count" }))
    .filter((r) => r.change !== 0);
  if (rows.length) check(await db.from("inventory_movements").insert(rows));
  return rows.length;
}
export async function listMovements(restaurantId: string, limit = 200): Promise<Movement[]> {
  const rows = check(await db.from("inventory_movements").select("*").eq("restaurant_id", restaurantId).order("created_at", { ascending: false }).limit(limit));
  return (rows as any[]).map((r) => ({ ...r, change: +r.change }));
}

// ---------------------------------------------------------------- recipes
export async function listRecipes(restaurantId: string): Promise<RecipeLine[]> {
  const rows = check(await db.from("recipe_lines").select("*").eq("restaurant_id", restaurantId));
  return (rows as any[]).map((r) => ({ ...r, qty: +r.qty }));
}
export async function saveRecipe(restaurantId: string, productId: string, lines: { item_id: string; qty: number }[]) {
  check(await db.from("recipe_lines").delete().eq("product_id", productId));
  const clean = lines.filter((l) => l.item_id && l.qty > 0);
  if (clean.length) check(await db.from("recipe_lines").insert(clean.map((l) => ({ ...l, product_id: productId, restaurant_id: restaurantId }))));
}

// ---------------------------------------------------------------- suppliers & purchase orders
export async function listSuppliers(restaurantId: string): Promise<Supplier[]> {
  return check(await db.from("suppliers").select("*").eq("restaurant_id", restaurantId).order("name"));
}
export async function saveSupplier(restaurantId: string, s: Partial<Supplier> & { name: string }) {
  const body = { restaurant_id: restaurantId, name: s.name.trim(), whatsapp: cleanPhone(s.whatsapp || "") || null, auto_send: !!s.auto_send, notes: s.notes || null };
  if (s.id) return check(await db.from("suppliers").update(body).eq("id", s.id).select().single());
  return check(await db.from("suppliers").insert(body).select().single());
}
export async function deleteSupplier(id: string) {
  return check(await db.from("suppliers").delete().eq("id", id));
}
export async function listPurchaseOrders(restaurantId: string): Promise<PurchaseOrder[]> {
  const rows = check(
    await db.from("purchase_orders").select("*, purchase_order_lines(*)").eq("restaurant_id", restaurantId).order("created_at", { ascending: false }).limit(50),
  );
  return (rows as any[]).map((po) => ({
    ...po,
    purchase_order_lines: (po.purchase_order_lines || []).map((l: any) => ({ ...l, qty_ordered: +l.qty_ordered, qty_received: l.qty_received == null ? null : +l.qty_received })),
  }));
}
export async function createPurchaseOrder(restaurantId: string, supplierId: string | null, lines: { item_id: string; qty: number }[], note?: string) {
  const po = check(await db.from("purchase_orders").insert({ restaurant_id: restaurantId, supplier_id: supplierId, note: note || null }).select().single()) as any;
  check(await db.from("purchase_order_lines").insert(lines.filter((l) => l.qty > 0).map((l) => ({ po_id: po.id, item_id: l.item_id, qty_ordered: l.qty }))));
  return po.id as string;
}
export async function markPurchaseOrderSent(id: string) {
  return check(await db.from("purchase_orders").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", id));
}
export async function cancelPurchaseOrder(id: string) {
  return check(await db.from("purchase_orders").update({ status: "cancelled" }).eq("id", id));
}
export async function receivePurchaseOrder(id: string, lines: { line_id: string; qty: number }[]) {
  return check(await db.rpc("receive_purchase_order", { p_po: id, p_lines: lines }));
}

/** What to order: daily need − current stock, for items at or below their daily need. */
export function restockSuggestion(items: InventoryItem[]) {
  return items
    .filter((it) => it.daily_par > 0 && it.current_stock < it.daily_par)
    .map((it) => ({ item: it, qty: roundQty(it.daily_par - Math.max(it.current_stock, 0), it.unit) }))
    .filter((x) => x.qty > 0);
}
export function roundQty(q: number, unit: Unit) {
  if (unit === "pcs" || unit === "pack" || unit === "dozen") return Math.ceil(q);
  if (unit === "g" || unit === "ml") return Math.ceil(q / 50) * 50;
  return Math.ceil(q * 4) / 4; // kg / l in quarters
}
export const fmtQty = (n: number) => (Math.round(n * 1000) / 1000).toLocaleString("en-IN", { maximumFractionDigits: 3 });

// ---------------------------------------------------------------- alerts
export async function listAlerts(restaurantId: string, limit = 50): Promise<Alert[]> {
  return check(await db.from("alerts").select("*").eq("restaurant_id", restaurantId).order("created_at", { ascending: false }).limit(limit));
}
export async function markAlertsRead(restaurantId: string, ids?: string[]) {
  let q = db.from("alerts").update({ read_at: new Date().toISOString() }).eq("restaurant_id", restaurantId).is("read_at", null);
  if (ids?.length) q = q.in("id", ids);
  return check(await q);
}
export function subscribeAlerts(restaurantId: string, onInsert: (a: Alert) => void) {
  const ch = supabase
    .channel(`alerts-${restaurantId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "alerts", filter: `restaurant_id=eq.${restaurantId}` }, (p: any) => onInsert(p.new))
    .subscribe();
  return () => {
    supabase.removeChannel(ch);
  };
}

// ---------------------------------------------------------------- guests & campaigns
export async function listGuests(restaurantId: string): Promise<Guest[]> {
  return check(await db.from("guests").select("*").eq("restaurant_id", restaurantId).order("last_seen_at", { ascending: false }).limit(2000));
}
export async function setGuestOptIn(id: string, optIn: boolean) {
  return check(
    await db
      .from("guests")
      .update(optIn ? { marketing_opt_in: true, opt_in_at: new Date().toISOString(), opted_out_at: null } : { marketing_opt_in: false, opted_out_at: new Date().toISOString() })
      .eq("id", id),
  );
}
export async function listCampaigns(restaurantId: string): Promise<Campaign[]> {
  return check(await db.from("campaigns").select("*").eq("restaurant_id", restaurantId).order("created_at", { ascending: false }));
}
export async function saveCampaign(restaurantId: string, c: Partial<Campaign> & { title: string; message: string }) {
  const body = { restaurant_id: restaurantId, title: c.title.trim(), message: c.message.trim(), offer_pct: c.offer_pct || null, valid_until: c.valid_until || null };
  if (c.id) return check(await db.from("campaigns").update(body).eq("id", c.id).select().single());
  return check(await db.from("campaigns").insert(body).select().single());
}
export async function deleteCampaign(id: string) {
  return check(await db.from("campaigns").delete().eq("id", id));
}
export async function listMessages(restaurantId: string, limit = 100): Promise<MessageLog[]> {
  return check(await db.from("message_log").select("*").eq("restaurant_id", restaurantId).order("created_at", { ascending: false }).limit(limit));
}

// ---------------------------------------------------------------- edge functions
async function invoke<T = any>(fn: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(fn, { body });
  if (error) {
    let msg = error.message;
    try {
      const ctx = await (error as any).context?.json?.();
      if (ctx?.error) msg = ctx.error;
    } catch {}
    throw new Error(msg || "Request failed");
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}
/** Send a campaign to every opted-in guest (test mode logs only until WhatsApp templates are set). */
export const sendCampaign = (restaurantId: string, campaignId: string) =>
  invoke<{ sent: number; test_mode: boolean }>("guest-messages", { action: "campaign", restaurant_id: restaurantId, campaign_id: campaignId });
/** Send today's birthday wishes for this outlet now (also runs by itself each morning). */
export const sendBirthdaysNow = (restaurantId: string) =>
  invoke<{ ok: boolean; sent: number; test_mode: boolean }>("guest-messages", { action: "birthdays_now", restaurant_id: restaurantId });
/** Ask the owner bot something, exactly as if it came from WhatsApp. */
export const askOwnerBot = (restaurantId: string, text: string) =>
  invoke<{ reply: string }>("owner-whatsapp", { action: "test", restaurant_id: restaurantId, text });
export const sendTestOwnerMessage = (restaurantId: string, kind: "order" | "brief") =>
  invoke<{ status: string; body: string }>("owner-whatsapp", { action: "test_send", restaurant_id: restaurantId, kind });
export const sendRestockToSupplier = (restaurantId: string, poId: string) =>
  invoke<{ status: string; body: string }>("owner-whatsapp", { action: "restock", restaurant_id: restaurantId, po_id: poId });

const ultraCache = new Map<string, Promise<boolean>>();
/** Is this restaurant on an active Ultra Pro plan? (cached per page load; false if not set up) */
export function isUltraRestaurant(restaurantId: string): Promise<boolean> {
  if (!ultraCache.has(restaurantId)) {
    ultraCache.set(
      restaurantId,
      db.rpc("is_ultra", { p_restaurant: restaurantId }).then((r: any) => !r.error && r.data === true, () => false),
    );
  }
  return ultraCache.get(restaurantId)!;
}

// ---------------------------------------------------------------- public menu: guests
export async function guestCard(restaurantId: string): Promise<{ enabled: boolean; welcome_pct?: number; welcome_next_visit?: boolean; birthday_pct?: number }> {
  try {
    return (check(await db.rpc("guest_card", { p_restaurant: restaurantId })) as any) || { enabled: false };
  } catch {
    return { enabled: false };
  }
}
export async function guestJoin(restaurantId: string, v: { name: string; phone: string; dob: string | null; optIn: boolean }) {
  return check(
    await db.rpc("guest_join", { p_restaurant: restaurantId, p_name: v.name, p_phone: v.phone, p_dob: v.dob || null, p_opt_in: v.optIn }),
  ) as { ok: boolean; error?: string; new?: boolean; welcome_pct?: number; valid_from?: string; valid_until?: string };
}
export async function guestOffer(restaurantId: string, phone: string): Promise<{ pct?: number; kind?: string; valid_until?: string }> {
  try {
    return (check(await db.rpc("guest_offer", { p_restaurant: restaurantId, p_phone: phone })) as any) || {};
  } catch {
    return {};
  }
}
export async function guestApplyOffer(orderId: string): Promise<{ pct?: number; discount?: number; total?: number; kind?: string }> {
  try {
    return (check(await db.rpc("guest_apply_offer", { p_order: orderId })) as any) || {};
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------- photo library
let libraryCache: { at: number; rows: LibraryImage[] } | null = null;
export async function listLibrary(force = false): Promise<LibraryImage[]> {
  if (!force && libraryCache && Date.now() - libraryCache.at < 5 * 60_000) return libraryCache.rows;
  try {
    const rows = check(await db.from("image_library").select("*").order("name")) as LibraryImage[];
    libraryCache = { at: Date.now(), rows };
    return rows;
  } catch {
    return [];
  }
}
const FILLER = new Set(["special", "spl", "full", "half", "plate", "regular", "large", "small", "medium", "the", "with", "and", "of", "house", "classic", "fresh", "hot", "new", "combo", "portion", "pcs", "pc"]);
export function normDish(s: string) {
  return s
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !FILLER.has(w) && !/^\d+$/.test(w))
    .map((w) =>
      w.length > 4 && w.endsWith("ies") ? w.slice(0, -3) + "y"
      : w.length > 4 && w.endsWith("oes") ? w.slice(0, -2)
      : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1)
      : w,
    )
    .join(" ")
    .trim();
}
/** Best library photo for a dish name, or null. Exact name/alias first, then close word overlap. */
export function matchLibrary(name: string, lib: LibraryImage[], isVeg?: boolean | null): LibraryImage | null {
  const n = normDish(name);
  if (!n) return null;
  let best: { img: LibraryImage; score: number } | null = null;
  const words = new Set(n.split(" "));
  for (const img of lib) {
    if (isVeg === true && img.is_veg === false) continue; // never a meat photo on a veg dish
    for (const cand of [img.name, ...(img.aliases || [])]) {
      const c = normDish(cand);
      if (!c) continue;
      if (c === n) return img;
      const cw = c.split(" ");
      const overlap = cw.filter((w) => words.has(w)).length;
      // every word of the library name is in the dish name ("chicken biryani" ⊂ "hyderabadi chicken dum biryani")
      const score = overlap === cw.length ? 0.6 + 0.4 * (cw.length / words.size) : overlap / Math.max(cw.length, words.size);
      if (score >= 0.6 && (!best || score > best.score)) best = { img, score };
    }
  }
  return best?.img ?? null;
}
/** Give dishes without a photo a sample photo from the library. */
export async function fillFromLibrary<T extends { name: string; image_url?: string | null; image_from_library?: boolean; is_veg?: boolean | null }>(products: T[]): Promise<T[]> {
  if (!products.some((p) => !p.image_url)) return products;
  const lib = await listLibrary();
  if (!lib.length) return products;
  return products.map((p) => {
    if (p.image_url) return p;
    const hit = matchLibrary(p.name, lib, p.is_veg);
    return hit ? { ...p, image_url: hit.image_url, image_from_library: true } : p;
  });
}
export async function saveLibraryImage(img: Partial<LibraryImage> & { name: string; image_url: string }) {
  const body = {
    name: img.name.trim(),
    aliases: (img.aliases || []).map((a) => a.trim()).filter(Boolean),
    image_url: img.image_url.trim(),
    is_veg: img.is_veg ?? null,
    source: img.source || "make-a-brand",
    credit: img.credit || null,
    approved: img.approved ?? true,
  };
  libraryCache = null;
  if (img.id) return check(await db.from("image_library").update(body).eq("id", img.id).select().single());
  return check(await db.from("image_library").insert(body).select().single());
}
export async function deleteLibraryImage(id: string) {
  libraryCache = null;
  return check(await db.from("image_library").delete().eq("id", id));
}
export async function menuPhotoCandidates(search?: string) {
  return check(await db.rpc("admin_menu_photo_candidates", { p_search: search || null, p_limit: 60 })) as {
    product_name: string;
    image_url: string;
    restaurant_name: string;
    uses: number;
  }[];
}

// ---------------------------------------------------------------- same-device sync
// The orders panel and the kitchen screen are often open side by side on one device.
// A change in one tells the other at once (live database updates cover other devices).
type SyncMsg = { kind: "orders" | "stock"; restaurantId: string };
let bc: BroadcastChannel | null = null;
const channel = () => {
  if (!bc && typeof BroadcastChannel !== "undefined") bc = new BroadcastChannel("mab-live");
  return bc;
};
export function notifyChange(kind: SyncMsg["kind"], restaurantId: string) {
  try {
    channel()?.postMessage({ kind, restaurantId } satisfies SyncMsg);
  } catch {}
  window.dispatchEvent(new CustomEvent("mab-live", { detail: { kind, restaurantId } }));
}
export function onChange(kind: SyncMsg["kind"], restaurantId: string | undefined, fn: () => void) {
  if (!restaurantId) return () => {};
  const ok = (m: SyncMsg) => m?.kind === kind && m.restaurantId === restaurantId && fn();
  const onMsg = (e: MessageEvent) => ok(e.data);
  const onLocal = (e: Event) => ok((e as CustomEvent).detail);
  channel()?.addEventListener("message", onMsg);
  window.addEventListener("mab-live", onLocal);
  return () => {
    channel()?.removeEventListener("message", onMsg);
    window.removeEventListener("mab-live", onLocal);
  };
}

/** Live stock: refresh when an item or movement changes in the database (any device). */
export function subscribeStock(restaurantId: string, onAny: () => void) {
  const ch = supabase
    .channel(`stock-${restaurantId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "inventory_items", filter: `restaurant_id=eq.${restaurantId}` }, onAny)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "inventory_movements", filter: `restaurant_id=eq.${restaurantId}` }, onAny)
    .subscribe();
  return () => {
    supabase.removeChannel(ch);
  };
}

/** Order tokens for a set of order ids (to show which order used what). */
export async function orderTokens(ids: string[]): Promise<Record<string, string>> {
  const uniq = Array.from(new Set(ids)).filter(Boolean);
  if (!uniq.length) return {};
  const rows = check(await db.from("orders").select("id, order_token, table_number").in("id", uniq.slice(0, 300))) as any[];
  return Object.fromEntries(rows.map((r) => [r.id, `#${r.order_token}${r.table_number ? ` · T${r.table_number}` : " · Takeaway"}`]));
}

// ---------------------------------------------------------------- helpers
/** 10-digit Indian mobile, or "" */
export function cleanPhone(p: string) {
  const d = (p || "").replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(d)) return d;
  if (/^91[6-9]\d{9}$/.test(d)) return d.slice(2);
  if (/^0[6-9]\d{9}$/.test(d)) return d.slice(1);
  return "";
}
export const waLink = (phone: string, text: string) => `https://wa.me/91${cleanPhone(phone)}?text=${encodeURIComponent(text)}`;

/** "2 kilo mushroom, 3 kg paneer and 12 eggs" → rows. Works for typed and dictated lists. */
export function parseStockList(text: string): { name: string; qty: number; unit: Unit }[] {
  const NUM_WORDS: Record<string, number> = {
    half: 0.5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100,
    ek: 1, do: 2, teen: 3, char: 4, paanch: 5, panch: 5, das: 10,
  };
  const UNIT_WORDS: [RegExp, Unit][] = [
    [/^(kg|kgs|kilo|kilos|kilogram|kilograms|kilogramme)$/, "kg"],
    [/^(g|gm|gms|gram|grams|gramme)$/, "g"],
    [/^(l|ltr|ltrs|litre|litres|liter|liters)$/, "l"],
    [/^(ml|mls|millilitre|milliliter|millilitres|milliliters)$/, "ml"],
    [/^(pcs|pc|piece|pieces|nos|no|units?)$/, "pcs"],
    [/^(pack|packs|packet|packets|pkt|pkts|box|boxes)$/, "pack"],
    [/^(dozen|dozens|dz)$/, "dozen"],
  ];
  const parts = text
    .toLowerCase()
    .replace(/\band\b|\bplus\b|\n|;/g, ",")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const out: { name: string; qty: number; unit: Unit }[] = [];
  for (const part of parts) {
    const m = part.replace(/(\d)([a-z])/g, "$1 $2").replace(/\b(\d+)\s*(\.|point)\s*(\d+)\b/g, "$1.$3");
    const toks = m.split(/\s+/).filter((t) => !["of", "a", "an", "the", "need", "needs", "we", "regular", "daily", "per", "day", "requirement", "is"].includes(t));
    let qty: number | null = null;
    let unit: Unit | null = null;
    const nameToks: string[] = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (qty === null && /^\d+(\.\d+)?$/.test(t)) { qty = parseFloat(t); continue; }
      if (qty === null && t in NUM_WORDS) {
        qty = NUM_WORDS[t];
        if (toks[i + 1] === "and" && toks[i + 2] === "half") { qty += 0.5; i += 2; }
        continue;
      }
      const u = UNIT_WORDS.find(([re]) => re.test(t));
      if (u && !unit) { unit = u[1]; continue; }
      nameToks.push(t);
    }
    const name = nameToks.join(" ").trim();
    if (!name || qty === null) continue;
    out.push({ name: name.replace(/\b\w/g, (c) => c.toUpperCase()), qty, unit: unit || "pcs" });
  }
  return out;
}

export const ROLE_LABEL: Record<MyRole, string> = { owner: "Owner", manager: "Manager", kitchen: "Kitchen", cashier: "Cashier" };

// ---------------------------------------------------------------- in-app order & payment alerts
/** New orders and online payments for this outlet, live. */
export function subscribeOrderEvents(
  restaurantId: string,
  on: (e: { type: "new" | "paid"; order: { id: string; order_token: string; table_number: number | null; order_type: string | null; total_amount: number; paid_amount?: number | null } }) => void,
) {
  const paidSeen = new Set<string>();
  const ch = supabase
    .channel(`order-events-${restaurantId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders", filter: `restaurant_id=eq.${restaurantId}` }, (p: any) => on({ type: "new", order: p.new }))
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `restaurant_id=eq.${restaurantId}` }, (p: any) => {
      if (p.new?.payment_status === "paid" && p.new?.payment_mode === "online" && p.new?.paid_at && !paidSeen.has(p.new.id)) {
        // only payments made in the last 2 minutes (ignore old rows being edited)
        if (Date.now() - new Date(p.new.paid_at).getTime() < 120_000) {
          paidSeen.add(p.new.id);
          on({ type: "paid", order: p.new });
        }
      }
    })
    .subscribe();
  return () => {
    supabase.removeChannel(ch);
  };
}

export const orderSoundOn = () => {
  try {
    return localStorage.getItem("mab_order_sound") !== "off";
  } catch {
    return true;
  }
};

/** A short two-tone chime (no audio file needed). */
export function playChime() {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      o.type = "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18);
      o.stop(ctx.currentTime + i * 0.18 + 0.4);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch {}
}

// ---------------------------------------------------------------- plan changes
/** Calls back when an admin (or a payment) changes this outlet's row, e.g. its plan. */
export function subscribeRestaurantRow(restaurantId: string, onChange: () => void): () => void {
  const ch = db
    .channel(`restaurant-row-${restaurantId}`)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "restaurants", filter: `id=eq.${restaurantId}` }, () => onChange())
    .subscribe();
  return () => {
    db.removeChannel(ch);
  };
}
