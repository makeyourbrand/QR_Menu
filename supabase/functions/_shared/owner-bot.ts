// Owner WhatsApp: numbers for order alerts, the daily brief and the chat bot.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.89.0";

const DAY = 86_400_000;
const IST = 330 * 60_000;
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const qty = (n: number) => String(Math.round(n * 1000) / 1000);

/** Start of the India day containing `d`, as a UTC Date. */
export function istDayStart(d = new Date()) {
  const ist = new Date(d.getTime() + IST);
  ist.setUTCHours(0, 0, 0, 0);
  return new Date(ist.getTime() - IST);
}
const dayLabel = (d: Date) => new Date(d.getTime() + IST).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export interface Outlet {
  id: string;
  name: string;
}

async function ordersBetween(admin: SupabaseClient, rid: string, from: Date, to: Date) {
  const { data } = await admin
    .from("orders")
    .select("id, total_amount, status, created_at, order_items(product_name, quantity)")
    .eq("restaurant_id", rid)
    .gte("created_at", from.toISOString())
    .lt("created_at", to.toISOString())
    .neq("status", "cancelled")
    .limit(5000);
  return (data ?? []) as { id: string; total_amount: number; status: string; order_items: { product_name: string; quantity: number }[] }[];
}

function summarize(orders: Awaited<ReturnType<typeof ordersBetween>>) {
  const sales = orders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const items = new Map<string, number>();
  for (const o of orders) for (const i of o.order_items ?? []) items.set(i.product_name, (items.get(i.product_name) ?? 0) + i.quantity);
  return { count: orders.length, sales, avg: orders.length ? sales / orders.length : 0, items };
}

async function lowStock(admin: SupabaseClient, rid: string) {
  const { data } = await admin
    .from("inventory_items")
    .select("name, unit, current_stock, alert_at, daily_par")
    .eq("restaurant_id", rid)
    .eq("is_active", true);
  return ((data ?? []) as any[])
    .filter((i) => Number(i.alert_at) > 0 && Number(i.current_stock) <= Number(i.alert_at))
    .map((i) => `${i.name} ${qty(Math.max(Number(i.current_stock), 0))} ${i.unit}`);
}

export async function todayText(admin: SupabaseClient, o: Outlet, now = new Date()) {
  const start = istDayStart(now);
  const t = summarize(await ordersBetween(admin, o.id, start, now));
  const lw = summarize(await ordersBetween(admin, o.id, new Date(start.getTime() - 7 * DAY), new Date(now.getTime() - 7 * DAY)));
  const vs = lw.sales ? ` (${t.sales >= lw.sales ? "+" : ""}${Math.round(((t.sales - lw.sales) / lw.sales) * 100)}% vs same time last week)` : "";
  const top = [...t.items.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, q]) => `${n} (${q})`).join(", ");
  return `📊 ${o.name}, today so far: ${rupees(t.sales)} from ${t.count} order${t.count === 1 ? "" : "s"}${vs}.${top ? `\nTop: ${top}` : ""}`;
}

export async function topText(admin: SupabaseClient, o: Outlet, lowest = false, now = new Date()) {
  const from = new Date(istDayStart(now).getTime() - 6 * DAY);
  const s = summarize(await ordersBetween(admin, o.id, from, now));
  if (lowest) {
    // include dishes on the menu that sold nothing
    const { data: menu } = await admin.from("products").select("name").eq("restaurant_id", o.id).is("deleted_at", null).eq("is_available", true);
    for (const p of (menu ?? []) as { name: string }[]) if (!s.items.has(p.name)) s.items.set(p.name, 0);
  }
  const list = [...s.items.entries()].sort((a, b) => (lowest ? a[1] - b[1] : b[1] - a[1])).slice(0, 5);
  if (!list.length) return `${o.name}: no sales in the last 7 days yet.`;
  return `${lowest ? "🐢 Slowest" : "🔥 Best"} sellers at ${o.name}, last 7 days:\n` + list.map(([n, q], i) => `${i + 1}. ${n}: ${q} sold`).join("\n");
}

export async function stockText(admin: SupabaseClient, o: Outlet) {
  const low = await lowStock(admin, o.id);
  return low.length ? `⚠️ Low stock at ${o.name}:\n${low.map((l) => `• ${l}`).join("\n")}` : `✅ ${o.name}: nothing is low on stock.`;
}

export async function openOrdersText(admin: SupabaseClient, o: Outlet) {
  const { data } = await admin
    .from("orders")
    .select("order_token, table_number, status")
    .eq("restaurant_id", o.id)
    .in("status", ["pending", "confirmed", "preparing"])
    .gte("created_at", new Date(Date.now() - 12 * 3600_000).toISOString())
    .order("created_at");
  const rows = (data ?? []) as any[];
  if (!rows.length) return `${o.name}: no open orders right now.`;
  return `🧾 Open orders at ${o.name} (${rows.length}):\n` + rows.slice(0, 15).map((r) => `#${r.order_token} · ${r.table_number ? `T${r.table_number}` : "Takeaway"} · ${r.status}`).join("\n");
}

/** Yesterday in numbers, for the morning brief. */
export async function briefText(admin: SupabaseClient, o: Outlet, now = new Date()) {
  const today = istDayStart(now);
  const yStart = new Date(today.getTime() - DAY);
  const y = summarize(await ordersBetween(admin, o.id, yStart, today));
  const lw = summarize(await ordersBetween(admin, o.id, new Date(yStart.getTime() - 7 * DAY), new Date(today.getTime() - 7 * DAY)));
  const vs = lw.sales ? `, ${y.sales >= lw.sales ? "up" : "down"} ${Math.abs(Math.round(((y.sales - lw.sales) / lw.sales) * 100))}% on last ${dayLabel(yStart).split(",")[0]}` : "";
  const sorted = [...y.items.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 3).map(([n, q]) => `${n} (${q})`).join(", ");
  const slow = sorted.length > 4 ? sorted.slice(-2).map(([n, q]) => `${n} (${q})`).join(", ") : "";
  const low = await lowStock(admin, o.id);
  return [
    `☀️ Good morning! ${o.name}, ${dayLabel(yStart)}:`,
    `Sales ${rupees(y.sales)} from ${y.count} orders${y.count ? ` (avg ${rupees(y.avg)})` : ""}${vs}.`,
    top ? `Best: ${top}` : "",
    slow ? `Slow: ${slow}` : "",
    low.length ? `Low stock: ${low.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function orderAlertText(admin: SupabaseClient, orderId: string) {
  const { data: o } = await admin
    .from("orders")
    .select("id, restaurant_id, order_token, table_number, order_type, total_amount, discount_pct, customer_notes, order_items(product_name, quantity)")
    .eq("id", orderId)
    .maybeSingle();
  if (!o) return null;
  const items = ((o as any).order_items ?? []).map((i: any) => `${i.quantity}× ${i.product_name}`).join(", ");
  const where = (o as any).table_number ? `Table ${(o as any).table_number}` : "Takeaway";
  return {
    order: o as any,
    where,
    items,
    text: `🛎️ New order #${(o as any).order_token} · ${where}\n${items}\nTotal ${rupees(Number((o as any).total_amount))}${(o as any).discount_pct ? ` (after ${(o as any).discount_pct}% offer)` : ""}${(o as any).customer_notes ? `\nNote: ${(o as any).customer_notes}` : ""}`,
  };
}

export const HELP = `Here's what I can do:
• today — sales so far
• yesterday / brief — yesterday's summary
• top items — best sellers (7 days)
• lowest items — slowest sellers
• low stock — what's running out
• orders — open orders now
• pause alerts — no order alerts till tonight (pause 3 days also works)
• resume alerts — turn them back on
Or ask anything, like "how did Sunday compare with Saturday?"`;

export type Intent =
  | { kind: "help" }
  | { kind: "today" }
  | { kind: "brief" }
  | { kind: "top" }
  | { kind: "lowest" }
  | { kind: "stock" }
  | { kind: "orders" }
  | { kind: "pause"; days: number }
  | { kind: "resume" }
  | { kind: "ask"; text: string };

export function parseIntent(raw: string): Intent {
  const t = raw.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  if (!t || /^(hi|hello|hey|help|menu|start|namaste)$/.test(t)) return { kind: "help" };
  if (/\b(pause|stop|mute|off|day off|holiday|band)\b.*\b(alert|alerts|notification|notifications|order|orders)?\b/.test(t) && /\b(pause|mute|off|day off|holiday|stop alerts|band)\b/.test(t)) {
    const m = t.match(/(\d+)\s*(day|days|din)/);
    return { kind: "pause", days: m ? Math.min(30, Math.max(1, +m[1])) : 1 };
  }
  if (/\b(resume|unpause|unmute|on|start alerts|back)\b/.test(t) && /\b(alert|alerts|notification|notifications|resume|unpause|unmute)\b/.test(t)) return { kind: "resume" };
  if (/\b(low stock|stock|inventory|running out|khatam)\b/.test(t)) return { kind: "stock" };
  if (/\b(lowest|least|slowest|worst|slow|not selling|low items|low selling)\b/.test(t)) return { kind: "lowest" };
  if (/\b(top|highest|best|most sold|popular)\b/.test(t)) return { kind: "top" };
  if (/^(yesterday|brief|summary|kal)$/.test(t) || /\byesterday\b|\bdaily brief\b/.test(t)) return { kind: "brief" };
  if (/^(today|sales|aaj|today sales|today s sales|how is today|how s today)$/.test(t) || /\btoday\b.*\b(sale|sales|so far)\b/.test(t)) return { kind: "today" };
  if (/^(orders|open orders|pending|pending orders)$/.test(t)) return { kind: "orders" };
  return { kind: "ask", text: raw.trim() };
}
