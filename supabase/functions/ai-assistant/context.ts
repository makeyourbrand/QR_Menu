// Builds compact, owner-scoped data context for the AI assistant.
// Everything here runs server-side with the service role, and every query is
// filtered by the caller's restaurant_id.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.89.0";

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// ---------------------------------------------------------------------------
// Time helpers (all reporting is in India time)
// ---------------------------------------------------------------------------

/** Returns a Date whose UTC fields read as IST wall-clock time. */
function istShift(d: Date): Date {
  return new Date(d.getTime() + IST_OFFSET_MS);
}

/** UTC instant of 00:00 IST on the IST calendar day containing `d`. */
export function istStartOfDay(d: Date): Date {
  const s = istShift(d);
  return new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()) - IST_OFFSET_MS);
}

export function istDateKey(d: Date): string {
  return istShift(d).toISOString().slice(0, 10);
}

export function istMonthKey(d: Date): string {
  return istShift(d).toISOString().slice(0, 7);
}

function istHour(d: Date): number {
  return istShift(d).getUTCHours();
}

function istWeekday(d: Date): string {
  return WEEKDAYS[istShift(d).getUTCDay()];
}

function istNowLabel(d: Date): string {
  const s = istShift(d);
  const hh = String(s.getUTCHours()).padStart(2, "0");
  const mm = String(s.getUTCMinutes()).padStart(2, "0");
  return `${istDateKey(d)} ${hh}:${mm} IST (${istWeekday(d)})`;
}

function hourLabel(h: number): string {
  const next = (h + 1) % 24;
  const fmt = (x: number) => `${x % 12 === 0 ? 12 : x % 12}${x < 12 ? "am" : "pm"}`;
  return `${fmt(h)}-${fmt(next)}`;
}

// ---------------------------------------------------------------------------
// Data loading
// ---------------------------------------------------------------------------

interface OrderItemRow {
  product_id: string | null;
  product_name: string;
  product_price: number | string;
  quantity: number;
  subtotal: number | string;
}

interface OrderRow {
  created_at: string;
  status: string;
  total_amount: number | string;
  order_type: string | null;
  payment_status: string | null;
  order_items: OrderItemRow[] | null;
}

interface ProductRow {
  id: string;
  name: string;
  price: number | string;
  is_available: boolean;
  is_veg: boolean | null;
  category_id: string;
  created_at: string;
}

interface CategoryRow {
  id: string;
  name: string;
}

const MAX_ORDERS = 5000;
const MAX_SCANS = 20000;

/** Strip control characters / newlines and cap length (names can come from public order inserts). */
function clean(s: unknown, max = 60): string {
  return String(s ?? "")
    // deno-lint-ignore no-control-regex
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const rupees = (n: number) => Math.round(n);

async function loadOrders(admin: SupabaseClient, restaurantId: string, from: Date): Promise<OrderRow[]> {
  const { data, error } = await admin
    .from("orders")
    .select(
      "created_at, status, total_amount, order_type, payment_status, order_items(product_id, product_name, product_price, quantity, subtotal)",
    )
    .eq("restaurant_id", restaurantId)
    .gte("created_at", from.toISOString())
    .order("created_at", { ascending: false })
    .limit(MAX_ORDERS);
  if (error) throw new Error(`orders query failed: ${error.message}`);
  return (data ?? []) as OrderRow[];
}

async function loadScanTimes(admin: SupabaseClient, restaurantId: string, from: Date): Promise<Date[]> {
  const { data, error } = await admin
    .from("qr_scans")
    .select("scanned_at")
    .eq("restaurant_id", restaurantId)
    .gte("scanned_at", from.toISOString())
    .order("scanned_at", { ascending: false })
    .limit(MAX_SCANS);
  if (error) throw new Error(`qr_scans query failed: ${error.message}`);
  return (data ?? []).map((r: { scanned_at: string }) => new Date(r.scanned_at));
}

async function loadMenu(
  admin: SupabaseClient,
  restaurantId: string,
): Promise<{ products: ProductRow[]; categories: Map<string, string> }> {
  const [prodRes, catRes] = await Promise.all([
    admin
      .from("products")
      .select("id, name, price, is_available, is_veg, category_id, created_at")
      .eq("restaurant_id", restaurantId)
      .is("deleted_at", null)
      .limit(1000),
    admin.from("categories").select("id, name").eq("restaurant_id", restaurantId).limit(200),
  ]);
  if (prodRes.error) throw new Error(`products query failed: ${prodRes.error.message}`);
  if (catRes.error) throw new Error(`categories query failed: ${catRes.error.message}`);
  const categories = new Map<string, string>();
  for (const c of (catRes.data ?? []) as CategoryRow[]) categories.set(c.id, clean(c.name, 40));
  return { products: (prodRes.data ?? []) as ProductRow[], categories };
}

// ---------------------------------------------------------------------------
// Aggregation
// ---------------------------------------------------------------------------

const isCancelled = (o: OrderRow) => o.status === "cancelled";

function inWindow(o: OrderRow, from: Date, to: Date): boolean {
  const t = new Date(o.created_at).getTime();
  return t >= from.getTime() && t < to.getTime();
}

function countInWindow(times: Date[], from: Date, to: Date): number {
  let n = 0;
  for (const t of times) if (t >= from && t < to) n++;
  return n;
}

function summarize(orders: OrderRow[], scans?: number) {
  const valid = orders.filter((o) => !isCancelled(o));
  const revenue = valid.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const unpaid = valid
    .filter((o) => o.payment_status !== "paid")
    .reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const takeaway = valid.filter((o) => o.order_type === "takeaway").length;
  return {
    orders: valid.length,
    cancelled_orders: orders.length - valid.length,
    revenue_inr: rupees(revenue),
    average_bill_inr: valid.length ? rupees(revenue / valid.length) : null,
    not_yet_marked_paid_inr: rupees(unpaid),
    takeaway_orders: takeaway,
    dine_in_orders: valid.length - takeaway,
    ...(scans !== undefined ? { menu_scans: scans } : {}),
  };
}

interface ItemStat {
  key: string;
  product_id: string | null;
  name: string;
  qty: number;
  revenue: number;
  orders: number;
  last_sold: string | null;
}

function itemStats(orders: OrderRow[]): Map<string, ItemStat> {
  const map = new Map<string, ItemStat>();
  for (const o of orders) {
    if (isCancelled(o)) continue;
    const seen = new Set<string>();
    for (const it of o.order_items ?? []) {
      const key = it.product_id ?? `name:${clean(it.product_name).toLowerCase()}`;
      const s = map.get(key) ?? {
        key,
        product_id: it.product_id,
        name: clean(it.product_name),
        qty: 0,
        revenue: 0,
        orders: 0,
        last_sold: null,
      };
      s.qty += Number(it.quantity || 0);
      s.revenue += Number(it.subtotal || 0);
      if (!seen.has(key)) {
        s.orders += 1;
        seen.add(key);
      }
      const day = istDateKey(new Date(o.created_at));
      if (!s.last_sold || day > s.last_sold) s.last_sold = day;
      map.set(key, s);
    }
  }
  return map;
}

function topItems(stats: Map<string, ItemStat>, n: number) {
  return [...stats.values()]
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, n)
    .map((s) => ({ item: s.name, qty: s.qty, revenue_inr: rupees(s.revenue) }));
}

function busiestHours(orders: OrderRow[], n: number) {
  const counts = new Map<number, number>();
  for (const o of orders) {
    if (isCancelled(o)) continue;
    const h = istHour(new Date(o.created_at));
    counts.set(h, (counts.get(h) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([h, c]) => ({ hour: hourLabel(h), orders: c }));
}

function menuRows(
  products: ProductRow[],
  categories: Map<string, string>,
  stats: Map<string, ItemStat>,
  now: Date,
) {
  return products.map((p) => {
    const s = stats.get(p.id);
    const ageDays = Math.floor((now.getTime() - new Date(p.created_at).getTime()) / DAY_MS);
    return {
      item: clean(p.name),
      category: categories.get(p.category_id) ?? "Uncategorised",
      price_inr: Number(p.price),
      available: p.is_available,
      veg: p.is_veg ?? undefined,
      on_menu_for_days: ageDays,
      qty_sold: s?.qty ?? 0,
      revenue_inr: rupees(s?.revenue ?? 0),
      orders_with_item: s?.orders ?? 0,
      last_sold: s?.last_sold ?? null,
    };
  });
}

/** Items that appear in orders but are no longer on the menu (deleted). */
function offMenuSellers(products: ProductRow[], stats: Map<string, ItemStat>) {
  const ids = new Set(products.map((p) => p.id));
  const names = new Set(products.map((p) => clean(p.name).toLowerCase()));
  return [...stats.values()]
    .filter((s) => (s.product_id ? !ids.has(s.product_id) : !names.has(s.name.toLowerCase())))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 10)
    .map((s) => ({ item: s.name, qty_sold: s.qty, revenue_inr: rupees(s.revenue) }));
}

// ---------------------------------------------------------------------------
// Context builders per action
// ---------------------------------------------------------------------------

export interface ContextResult {
  data: Record<string, unknown>;
}

export async function buildDailyBriefContext(
  admin: SupabaseClient,
  restaurant: { id: string; name: string },
  now = new Date(),
): Promise<ContextResult> {
  const todayStart = istStartOfDay(now);
  const yStart = new Date(todayStart.getTime() - DAY_MS);
  const weekStart = new Date(todayStart.getTime() - 7 * DAY_MS);
  const lastWeekSameDayStart = new Date(yStart.getTime() - 7 * DAY_MS);
  const lastWeekSameDayEnd = new Date(lastWeekSameDayStart.getTime() + DAY_MS);

  const [orders, scans, menu] = await Promise.all([
    loadOrders(admin, restaurant.id, lastWeekSameDayStart),
    loadScanTimes(admin, restaurant.id, lastWeekSameDayStart),
    loadMenu(admin, restaurant.id),
  ]);

  const todayOrders = orders.filter((o) => inWindow(o, todayStart, now));
  const yOrders = orders.filter((o) => inWindow(o, yStart, todayStart));
  const lwOrders = orders.filter((o) => inWindow(o, lastWeekSameDayStart, lastWeekSameDayEnd));
  const weekOrders = orders.filter((o) => inWindow(o, weekStart, now));

  const weekStats = itemStats(weekOrders);
  const availableMenu = menu.products.filter((p) => p.is_available);
  const notSold7d = availableMenu
    .filter((p) => !weekStats.has(p.id))
    .slice(0, 15)
    .map((p) => ({ item: clean(p.name), price_inr: Number(p.price) }));
  const top7d = topItems(weekStats, 5);
  const topNames = new Set(top7d.map((t) => t.item));
  const lowSellers7d = [...weekStats.values()]
    .filter((s) => s.product_id && availableMenu.some((p) => p.id === s.product_id) && !topNames.has(s.name))
    .sort((a, b) => a.qty - b.qty)
    .slice(0, 5)
    .map((s) => ({ item: s.name, qty: s.qty }));

  return {
    data: {
      restaurant: clean(restaurant.name),
      now: istNowLabel(now),
      today_so_far: {
        ...summarize(todayOrders, countInWindow(scans, todayStart, now)),
        top_items: topItems(itemStats(todayOrders), 5),
      },
      yesterday: {
        date: istDateKey(yStart),
        weekday: istWeekday(yStart),
        ...summarize(yOrders, countInWindow(scans, yStart, todayStart)),
        top_items: topItems(itemStats(yOrders), 5),
        busiest_hours: busiestHours(yOrders, 3),
      },
      same_weekday_last_week: {
        date: istDateKey(lastWeekSameDayStart),
        ...summarize(lwOrders, countInWindow(scans, lastWeekSameDayStart, lastWeekSameDayEnd)),
      },
      previous_7_days_plus_today: {
        ...summarize(weekOrders, countInWindow(scans, weekStart, now)),
        top_items: top7d,
        lowest_selling_items: lowSellers7d,
        available_items_with_no_orders: notSold7d,
        available_items_with_no_orders_total: availableMenu.filter((p) => !weekStats.has(p.id)).length,
      },
      menu_size: { items_on_menu: menu.products.length, available_now: availableMenu.length },
    },
  };
}

export async function buildMenuInsightsContext(
  admin: SupabaseClient,
  restaurant: { id: string; name: string },
  now = new Date(),
): Promise<ContextResult> {
  const from = new Date(istStartOfDay(now).getTime() - 29 * DAY_MS); // 30 IST days incl. today
  const [orders, scans, menu] = await Promise.all([
    loadOrders(admin, restaurant.id, from),
    loadScanTimes(admin, restaurant.id, from),
    loadMenu(admin, restaurant.id),
  ]);
  const stats = itemStats(orders);
  const rows = menuRows(menu.products, menu.categories, stats, now)
    .sort((a, b) => b.revenue_inr - a.revenue_inr || b.qty_sold - a.qty_sold)
    .slice(0, 150);
  const activeDays = new Set(orders.filter((o) => !isCancelled(o)).map((o) => istDateKey(new Date(o.created_at))));

  return {
    data: {
      restaurant: clean(restaurant.name),
      now: istNowLabel(now),
      period: `last 30 days (${istDateKey(from)} to ${istDateKey(now)})`,
      totals: { ...summarize(orders, scans.length), days_with_orders: activeDays.size },
      items: rows,
      items_shown: rows.length,
      items_on_menu_total: menu.products.length,
      sold_but_no_longer_on_menu: offMenuSellers(menu.products, stats),
    },
  };
}

export async function buildAskContext(
  admin: SupabaseClient,
  restaurant: { id: string; name: string },
  now = new Date(),
): Promise<ContextResult> {
  const todayStart = istStartOfDay(now);
  const from = new Date(todayStart.getTime() - 29 * DAY_MS);
  const [orders, scans, menu] = await Promise.all([
    loadOrders(admin, restaurant.id, from),
    loadScanTimes(admin, restaurant.id, from),
    loadMenu(admin, restaurant.id),
  ]);

  // Daily series for the last 14 IST days.
  const daily: Array<Record<string, unknown>> = [];
  for (let i = 13; i >= 0; i--) {
    const dStart = new Date(todayStart.getTime() - i * DAY_MS);
    const dEnd = i === 0 ? now : new Date(dStart.getTime() + DAY_MS);
    const dayOrders = orders.filter((o) => inWindow(o, dStart, dEnd));
    const s = summarize(dayOrders);
    daily.push({
      date: istDateKey(dStart),
      weekday: istWeekday(dStart).slice(0, 3),
      orders: s.orders,
      revenue_inr: s.revenue_inr,
      menu_scans: countInWindow(scans, dStart, dEnd),
      ...(i === 0 ? { partial_day: true } : {}),
    });
  }

  // Orders by weekday and by hour over 30 days.
  const byWeekday: Record<string, number> = {};
  for (const o of orders) {
    if (isCancelled(o)) continue;
    const w = istWeekday(new Date(o.created_at)).slice(0, 3);
    byWeekday[w] = (byWeekday[w] ?? 0) + 1;
  }

  const stats = itemStats(orders);
  const rows = menuRows(menu.products, menu.categories, stats, now)
    .sort((a, b) => b.revenue_inr - a.revenue_inr || b.qty_sold - a.qty_sold)
    .slice(0, 120);

  return {
    data: {
      restaurant: clean(restaurant.name),
      now: istNowLabel(now),
      last_30_days: summarize(orders, scans.length),
      daily_last_14_days: daily,
      orders_by_weekday_30d: byWeekday,
      busiest_hours_30d: busiestHours(orders, 6),
      menu_items_30d: rows,
      items_on_menu_total: menu.products.length,
      sold_but_no_longer_on_menu: offMenuSellers(menu.products, stats),
    },
  };
}

export async function buildDescriptionContext(
  admin: SupabaseClient,
  restaurant: { id: string; name: string },
  itemName: string,
): Promise<ContextResult> {
  // Optional: if the item already exists on the menu, give its category/price/veg flag.
  const { data } = await admin
    .from("products")
    .select("name, price, is_veg, category_id, categories(name)")
    .eq("restaurant_id", restaurant.id)
    .is("deleted_at", null)
    .ilike("name", itemName.replace(/[%_\\]/g, (c) => `\\${c}`))
    .limit(1)
    .maybeSingle();

  // deno-lint-ignore no-explicit-any
  const p = data as any;
  return {
    data: {
      restaurant: clean(restaurant.name),
      ...(p
        ? {
          existing_menu_item: {
            name: clean(p.name),
            price_inr: Number(p.price),
            veg: p.is_veg ?? undefined,
            category: clean(p.categories?.name ?? "", 40) || undefined,
          },
        }
        : {}),
    },
  };
}
