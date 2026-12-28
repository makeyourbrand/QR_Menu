import { notifyChange } from "./ultra";

// Demo of the Ultra Pro screens with sample data — ONLY on preview links (*.pages.dev) and localhost.
// Open any page with ?demo=ultra. Nothing is read from or written to the real database:
// every Supabase request is answered here from the sample data below.
const RID = "00000000-0000-4000-a000-0000000000d1";
const KEY = "mab_ultra_demo";

export function demoAllowed() {
  const h = location.hostname;
  return h.endsWith(".pages.dev") || h === "localhost" || h === "127.0.0.1";
}
export function isUltraDemo() {
  try {
    return demoAllowed() && sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const day = (offset: number) => {
  const d = new Date(Date.now() + offset * 86_400_000);
  return d.toISOString().slice(0, 10);
};

function fixtures() {
  const restaurant = {
    id: RID, name: "Spice House", owner_id: "local-user-id", plan_type: "pro",
    plan_start_date: ago(60 * 24 * 10), plan_end_date: new Date(Date.now() + 200 * 86_400_000).toISOString(),
    last_payment_amount: 9999, created_at: ago(60 * 24 * 30), theme_preset: null, use_custom_theme: false,
    banner_url: null, logo_url: null, cover_image_url: null, qr_tables: 12,
  };
  const categories = [
    { id: "c1", restaurant_id: RID, name: "Mains", order_index: 0 },
    { id: "c2", restaurant_id: RID, name: "Starters", order_index: 1 },
    { id: "c3", restaurant_id: RID, name: "Drinks", order_index: 2 },
    { id: "c4", restaurant_id: RID, name: "Counter items", order_index: 999 },
  ];
  const P = (id: string, cat: string, name: string, price: number, veg: boolean, img: string | null = null, lib = false) => ({
    id, restaurant_id: RID, category_id: cat, name, description: "", price, image_url: img, image_from_library: lib,
    is_available: true, is_veg: veg, is_recommended: false, order_index: 0, deleted_at: null, created_at: ago(5000),
  });
  const products = [
    P("p1", "c1", "Mushroom Fried Rice", 200, true, "/landing/food3.webp", true),
    P("p2", "c1", "Chicken Biryani", 260, false),
    P("p3", "c1", "Butter Chicken Masala", 320, false),
    P("p4", "c2", "Paneer Tikka", 240, true),
    P("p5", "c2", "Dragon Chicken", 280, false),
    P("p6", "c3", "Cold Coffee", 140, true, "/landing/food2.webp", true),
    { ...P("p7", "c4", "Cigarette (single)", 20, true), counter_only: true },
    { ...P("p8", "c4", "Chewing gum", 10, true), counter_only: true },
    { ...P("p9", "c4", "Lighter", 30, true), counter_only: true },
    { ...P("p10", "c4", "Water bottle", 20, true), counter_only: true },
  ];
  const I = (id: string, name: string, unit: string, par: number, alert: number, stock: number, cost: number | null, sup: string | null) => ({
    id, restaurant_id: RID, name, unit, daily_par: par, alert_at: alert, current_stock: stock, cost_per_unit: cost,
    supplier_id: sup, is_active: true, created_at: ago(9000), updated_at: ago(30),
  });
  const items = [
    I("i1", "Mushroom", "kg", 2, 0.6, 0.5, 180, "s1"),
    I("i2", "Paneer", "kg", 3, 0.9, 2.4, 320, "s2"),
    I("i3", "Onion", "kg", 5, 1.5, 4.2, 30, "s1"),
    I("i4", "Chicken", "kg", 6, 1.8, 5.1, 240, "s2"),
    I("i5", "Basmati Rice", "kg", 8, 2, 11, 95, null),
    I("i6", "Milk", "l", 4, 1.2, 0, 56, "s2"),
    I("i7", "Eggs", "pcs", 30, 10, 42, 6, null),
  ];
  const orderItems = (o: string, list: [string, string, number][]) =>
    list.map(([pid, name, q], n) => ({ id: `${o}-${n}`, order_id: o, product_id: pid, product_name: name, product_price: 0, quantity: q, subtotal: 0 }));
  const O = (id: string, token: string, table: number, status: string, min: number, total: number, list: [string, string, number][], note: string | null = null) => ({
    id, restaurant_id: RID, order_token: token, table_number: table, order_type: table ? "dine_in" : "takeaway", status,
    customer_phone: "", customer_notes: note, payment_mode: "cash", payment_status: "pending", total_amount: total,
    created_at: ago(min), updated_at: ago(Math.max(0, min - 4)), order_items: orderItems(id, list),
  });
  const orders = [
    O("o1", "A7K3", 4, "confirmed", 2, 840, [["p1", "Chicken Fried Rice", 2], ["p2", "Chicken Biryani", 1], ["p3", "Butter Chicken Masala", 1]], "Less spicy"),
    O("o2", "Q9WZ", 0, "preparing", 13, 480, [["p4", "Paneer Tikka", 2]]),
    O("o3", "M2PD", 7, "confirmed", 23, 600, [["p1", "Mushroom Fried Rice", 3]]),
    O("o4", "K4TT", 2, "completed", 38, 520, [["p2", "Chicken Biryani", 2]]),
    O("o5", "R8YB", 5, "completed", 60 * 5, 420, [["p6", "Cold Coffee", 3]]),
  ];
  return {
    restaurant, categories, products, orders,
    restaurants: [restaurant, { ...restaurant, id: "00000000-0000-4000-a000-0000000000d2", name: "Hungry Helper" }],
    inventory_items: items,
    suppliers: [
      { id: "s1", restaurant_id: RID, name: "Raju Vegetables", whatsapp: "9876543210", auto_send: false, notes: null },
      { id: "s2", restaurant_id: RID, name: "Fresh Dairy & Meat", whatsapp: "9123456780", auto_send: true, notes: null },
    ],
    recipe_lines: [
      { id: "r1", restaurant_id: RID, product_id: "p1", item_id: "i1", qty: 0.15 },
      { id: "r2", restaurant_id: RID, product_id: "p1", item_id: "i5", qty: 0.2 },
      { id: "r3", restaurant_id: RID, product_id: "p2", item_id: "i4", qty: 0.25 },
      { id: "r4", restaurant_id: RID, product_id: "p2", item_id: "i5", qty: 0.2 },
      { id: "r5", restaurant_id: RID, product_id: "p4", item_id: "i2", qty: 0.2 },
    ],
    purchase_orders: [
      { id: "po1", restaurant_id: RID, supplier_id: "s1", status: "draft", note: null, created_at: ago(30), sent_at: null, received_at: null,
        purchase_order_lines: [{ id: "l1", po_id: "po1", item_id: "i1", qty_ordered: 1.5, qty_received: null }, { id: "l2", po_id: "po1", item_id: "i3", qty_ordered: 1, qty_received: null }] },
      { id: "po2", restaurant_id: RID, supplier_id: "s2", status: "received", note: null, created_at: ago(60 * 26), sent_at: ago(60 * 26), received_at: ago(60 * 22),
        purchase_order_lines: [{ id: "l3", po_id: "po2", item_id: "i2", qty_ordered: 3, qty_received: 3 }] },
    ],
    alerts: [
      { id: "a1", restaurant_id: RID, kind: "low_stock", title: "Mushroom is running low", body: "About 0.5 kg left. Daily need is 2 kg.", item_id: "i1", created_at: ago(6), read_at: null },
      { id: "a2", restaurant_id: RID, kind: "out_of_stock", title: "Milk has run out", body: "About 0 l left. Daily need is 4 l.", item_id: "i6", created_at: ago(95), read_at: null },
    ],
    inventory_movements: [
      { id: "m1", restaurant_id: RID, item_id: "i1", change: -0.45, reason: "used", order_id: "o3", note: null, created_at: ago(23) },
      { id: "m2", restaurant_id: RID, item_id: "i4", change: -0.5, reason: "used", order_id: "o4", note: null, created_at: ago(38) },
      { id: "m3", restaurant_id: RID, item_id: "i2", change: 3, reason: "received", order_id: null, note: "Purchase order", created_at: ago(60 * 22) },
      { id: "m4", restaurant_id: RID, item_id: "i6", change: -0.5, reason: "wastage", order_id: null, note: null, created_at: ago(60 * 3) },
    ],
    guests: [
      { id: "g1", restaurant_id: RID, phone: "9876543210", name: "Asha Roy", dob: `1995-${day(3).slice(5)}`, marketing_opt_in: true, visits: 4, joined_at: ago(60 * 24 * 20), last_seen_at: ago(60 * 3) },
      { id: "g2", restaurant_id: RID, phone: "9123456780", name: "Rahul Das", dob: "1990-03-12", marketing_opt_in: true, visits: 2, joined_at: ago(60 * 24 * 9), last_seen_at: ago(60 * 24 * 2) },
      { id: "g3", restaurant_id: RID, phone: "9988776655", name: "Priya Sen", dob: null, marketing_opt_in: false, visits: 1, joined_at: ago(60 * 24), last_seen_at: ago(60 * 24) },
      { id: "g4", restaurant_id: RID, phone: "9000011111", name: "Vikram Thapa", dob: `1988-${day(0).slice(5)}`, marketing_opt_in: true, visits: 7, joined_at: ago(60 * 24 * 40), last_seen_at: ago(60 * 26) },
    ],
    campaigns: [
      { id: "cp1", restaurant_id: RID, title: "New Year offer", message: "Happy New Year from Spice House! Celebrate with us this week.", offer_pct: 15, valid_until: day(9), status: "draft", sent_count: 0, test_mode: false, created_at: ago(100), sent_at: null },
      { id: "cp2", restaurant_id: RID, title: "Christmas offer", message: "Merry Christmas from Spice House! Our festive specials are here.", offer_pct: 10, valid_until: day(-1), status: "sent", sent_count: 3, test_mode: true, created_at: ago(60 * 24 * 3), sent_at: ago(60 * 24 * 3) },
    ],
    message_log: [
      { id: "ml1", restaurant_id: RID, to_phone: "9800000000", kind: "owner_order", body: "🛎️ New order #A7K3 · Table 4\n2× Chicken Fried Rice, 1× Chicken Biryani, 1× Butter Chicken Masala\nTotal ₹840", status: "test", error: null, created_at: ago(2) },
      { id: "ml2", restaurant_id: RID, to_phone: "9000011111", kind: "birthday", body: "Happy birthday, Vikram! 🎂 Enjoy 20% off at Spice House…", status: "test", error: null, created_at: ago(60 * 5) },
    ],
    outlet_staff: [
      { id: "st1", restaurant_id: RID, user_id: "u2", role: "kitchen", display_name: "Ravi (head cook)", phone: "9000000001", active: true, created_at: ago(60 * 24 * 12) },
      { id: "st2", restaurant_id: RID, user_id: "u3", role: "manager", display_name: "Sneha", phone: null, active: true, created_at: ago(60 * 24 * 30) },
      { id: "st3", restaurant_id: RID, user_id: "u4", role: "cashier", display_name: "Arjun", phone: "9000000002", active: false, created_at: ago(60 * 24 * 50) },
    ],
    ultra_settings: [{ restaurant_id: RID, owner_whatsapp: "9800000000" }],
    image_library: [
      ["Pesto Pasta", "pesto"], ["Cappuccino", "food2"], ["Pav Bhaji", "food1"], ["Samosa", "food5"], ["Veg Thali", "food3"],
      ["Raspberry Cream Cake", "food6"], ["Idli Sambar", "food7"], ["French Toast", "food4"], ["Cheeseburger", "food8"],
      ["Spaghetti", "fork"], ["Garden Salad", "food9"], ["Pancakes", "food10"], ["Pizza", "food11"], ["Donuts", "food12"],
    ].map(([name, f], n) => ({ id: `il${n}`, name, aliases: [name.toLowerCase()], image_url: `/landing/${f}.webp`, is_veg: name !== "Cheeseburger", source: "make-a-brand", credit: null, approved: true })),
  };
}

function botReply(text: string) {
  const t = text.toLowerCase();
  if (/pause|day off|off/.test(t)) return "🔕 Order alerts paused for Spice House until 11:59 pm. Orders still show in the app. Send \"resume alerts\" to turn them back on.";
  if (/resume|on\b/.test(t)) return "🔔 Order alerts are back on for Spice House.";
  if (/stock|running out/.test(t)) return "⚠️ Low stock at Spice House:\n• Mushroom 0.5 kg\n• Milk 0 l";
  if (/lowest|slow|least|worst/.test(t)) return "🐢 Slowest sellers at Spice House, last 7 days:\n1. Dragon Chicken: 2 sold\n2. Cold Coffee: 5 sold\n3. Paneer Tikka: 9 sold";
  if (/top|best|highest|popular/.test(t)) return "🔥 Best sellers at Spice House, last 7 days:\n1. Chicken Biryani: 64 sold\n2. Mushroom Fried Rice: 41 sold\n3. Butter Chicken Masala: 33 sold";
  if (/order/.test(t)) return "🧾 Open orders at Spice House (3):\n#A7K3 · T4 · confirmed\n#Q9WZ · Takeaway · preparing\n#M2PD · T7 · confirmed";
  if (/yesterday|brief/.test(t)) return "☀️ Good morning! Spice House, Sat 26 Dec:\nSales ₹18,420 from 96 orders (avg ₹192), up 12% on last Sat.\nBest: Chicken Biryani (14), Mushroom Fried Rice (9)\nSlow: Dragon Chicken (1)\nLow stock: Mushroom 0.5 kg";
  if (/today|sales|aaj/.test(t)) return "📊 Spice House, today so far: ₹4,860 from 21 orders (+12% vs same time last week).\nTop: Chicken Biryani (9), Mushroom Fried Rice (6)";
  if (/^(hi|hello|help|hey)\b/.test(t)) return "Here's what I can do:\n• today\n• yesterday / brief\n• top items\n• lowest items\n• low stock\n• orders\n• pause alerts / resume alerts\nOr ask anything.";
  return "(Demo) With the AI key connected, I'd answer this from your own sales data. Try: today, top items, lowest items, low stock, pause alerts.";
}

/** Turn the demo on: a sample Ultra Pro outlet in local mode, and Supabase answered from sample data. */
export function installUltraDemo() {
  const params = new URLSearchParams(location.search);
  if (!demoAllowed()) return;
  if (params.get("demo") === "off") {
    sessionStorage.removeItem(KEY);
    ["is_local_mode", "offline_restaurant", "offline_products", "offline_categories", "offline_orders", "offline_sync_queue", "should_sync_after_signin", "mab_active_outlet"].forEach((k) => localStorage.removeItem(k));
    return;
  }
  if (params.get("demo") === "ultra") sessionStorage.setItem(KEY, "1");
  if (sessionStorage.getItem(KEY) !== "1") return;

  const fx: any = fixtures();
  // Demo changes must never be uploaded to a real account: nothing goes into the sync queue.
  localStorage.removeItem("offline_sync_queue");
  localStorage.removeItem("should_sync_after_signin");
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k: string, v: string) {
    if (this === localStorage && (k === "offline_sync_queue" || k === "should_sync_after_signin")) return;
    return setItem.call(this, k, v);
  };
  localStorage.setItem("is_local_mode", "true");
  localStorage.setItem("offline_restaurant", JSON.stringify(fx.restaurant));
  localStorage.setItem("offline_products", JSON.stringify(fx.products));
  localStorage.setItem("offline_categories", JSON.stringify(fx.categories));
  localStorage.setItem("offline_orders", JSON.stringify(fx.orders));
  localStorage.setItem("mab_active_outlet", RID);

  const realFetch = window.fetch.bind(window);
  const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!/supabase\.co|supabase\.in/.test(url)) return realFetch(input as any, init);
    const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
    let body: any = null;
    try {
      body = init?.body ? JSON.parse(String(init.body)) : null;
    } catch {}

    const fn = url.match(/\/functions\/v1\/([a-z-]+)/)?.[1];
    if (fn === "owner-whatsapp") {
      if (body?.action === "test") return reply({ reply: botReply(String(body.text || "")) });
      if (body?.action === "test_send") return reply({ status: "test", body: body.kind === "brief" ? botReply("brief") : "🛎️ Test alert from Spice House\nNew order #TEST · Table 4\n2× Chicken Fried Rice, 1× Chicken Biryani\nTotal ₹560" });
      if (body?.action === "restock") return reply({ status: "test", body: "Hi Raju Vegetables, Spice House needs: Mushroom 1.5 kg, Onion 1 kg" });
      return reply({ ok: true });
    }
    if (fn === "guest-messages") return reply({ sent: fx.guests.filter((g: any) => g.marketing_opt_in).length, test_mode: true });
    if (fn) return reply({ error: "Not available in the demo" }, 400);

    const m = url.match(/\/rest\/v1\/(rpc\/)?([a-z_]+)/);
    if (!m) return reply({});
    const name = m[2];
    if (m[1]) {
      const rpc: Record<string, unknown> = {
        is_ultra: true,
        guest_card: { enabled: true, welcome_pct: 10, welcome_next_visit: true, birthday_pct: 20 },
        guest_offer: { pct: 10, kind: "welcome", valid_until: day(60) },
        guest_join: { ok: true, new: true, welcome_pct: 10, valid_from: day(1), valid_until: day(60) },
        guest_apply_offer: {},
        guest_order_add_items: { ok: true },
        guest_order_confirm: true,
        guest_order_details: { ok: true },
        guest_payment_available: false,
        guest_redeem_code: { ok: false, error: "not_found" },
        create_outlet: "00000000-0000-4000-a000-0000000000d3",
        owner_add_staff: "st-new",
        owner_reset_staff_password: true,
        receive_purchase_order: true,
        admin_menu_photo_candidates: [],
        submit_sales_lead: { ok: true },
      };
      return reply(name in rpc ? rpc[name] : null);
    }
    const single = (headers.get("accept") || "").includes("vnd.pgrst.object");
    if (method === "GET" || method === "HEAD") {
      // orders: the app changes them in local storage (local mode), so read them from there
      if (name === "orders") {
        try {
          fx.orders = JSON.parse(localStorage.getItem("offline_orders") || "[]");
        } catch {}
      }
      let rows: any[] = fx[name] ?? [];
      // simple filters the screens use
      const q = new URL(url).searchParams;
      const id = q.get("id");
      if (id?.startsWith("eq.")) rows = rows.filter((r) => r.id === id.slice(3));
      if (name === "orders") {
        const st = q.get("status");
        if (st?.startsWith("in.(")) {
          const allowed = st.slice(4, -1).split(",");
          rows = rows.filter((r) => allowed.includes(r.status));
        }
      }
      if (name === "inventory_items") rows = rows.filter((r) => r.is_active);
      return reply(single ? rows[0] ?? null : rows);
    }
    // writes: pretend they worked and echo back
    const echo = Array.isArray(body) ? body.map((b: any) => ({ id: crypto.randomUUID(), created_at: new Date().toISOString(), ...b })) : body ? { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...body } : {};
    if (name === "inventory_items" && body && !Array.isArray(body)) {
      const i = fx.inventory_items.findIndex((x: any) => x.id === new URL(url).searchParams.get("id")?.slice(3));
      if (i >= 0) Object.assign(fx.inventory_items[i], body);
      else fx.inventory_items.push({ current_stock: 0, is_active: true, ...echo });
    }
    if (name === "inventory_items" && Array.isArray(body)) fx.inventory_items.push(...echo.map((e: any) => ({ current_stock: 0, is_active: true, ...e })));
    if (name === "inventory_movements") {
      for (const mv of Array.isArray(body) ? body : [body]) {
        const it = fx.inventory_items.find((x: any) => x.id === mv?.item_id);
        if (it) it.current_stock = Math.round((Number(it.current_stock) + Number(mv.change)) * 1000) / 1000;
        fx.inventory_movements.unshift({ id: crypto.randomUUID(), created_at: new Date().toISOString(), ...mv });
      }
    }
    if (name === "orders" && method === "PATCH" && body) {
      const oid = new URL(url).searchParams.get("id")?.slice(3);
      const o = fx.orders.find((x: any) => x.id === oid);
      if (o) Object.assign(o, body, { updated_at: new Date().toISOString() });
    }
    if (["campaigns", "suppliers", "outlet_staff"].includes(name) && body && !Array.isArray(body) && method === "POST") fx[name].unshift(echo);
    return reply(single ? (Array.isArray(echo) ? echo[0] : echo) : Array.isArray(echo) ? echo : [echo], method === "POST" ? 201 : 200);
  };

  // "+ Test order": a guest order comes in; stock goes down by the dish recipes, live everywhere.
  const simulateOrder = () => {
    const menu = fx.products.filter((p: any) => fx.recipe_lines.some((r: any) => r.product_id === p.id));
    const picks = menu.sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 2));
    const id = crypto.randomUUID();
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const token = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    const lines = picks.map((p: any, n: number) => ({ id: `${id}-${n}`, order_id: id, product_id: p.id, product_name: p.name, product_price: p.price, quantity: 1 + Math.floor(Math.random() * 2), subtotal: 0 }));
    const total = lines.reduce((sum: number, l: any) => sum + l.product_price * l.quantity, 0);
    const order = {
      id, restaurant_id: RID, order_token: token, table_number: 1 + Math.floor(Math.random() * 12), order_type: "dine_in", status: "confirmed",
      customer_phone: "", customer_notes: null, payment_mode: "cash", payment_status: "pending", total_amount: total,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(), order_items: lines,
    };
    const stored = JSON.parse(localStorage.getItem("offline_orders") || "[]");
    localStorage.setItem("offline_orders", JSON.stringify([order, ...stored]));
    for (const l of lines) {
      for (const r of fx.recipe_lines.filter((x: any) => x.product_id === l.product_id)) {
        const it = fx.inventory_items.find((x: any) => x.id === r.item_id);
        if (!it) continue;
        const change = -Math.round(r.qty * l.quantity * 1000) / 1000;
        const before = Number(it.current_stock);
        it.current_stock = Math.round((before + change) * 1000) / 1000;
        fx.inventory_movements.unshift({ id: crypto.randomUUID(), restaurant_id: RID, item_id: it.id, change, reason: "used", order_id: id, note: null, created_at: new Date().toISOString() });
        if (it.alert_at > 0 && before > it.alert_at && it.current_stock <= it.alert_at) {
          fx.alerts.unshift({ id: crypto.randomUUID(), restaurant_id: RID, kind: it.current_stock <= 0 ? "out_of_stock" : "low_stock", title: `${it.name} is running low`, body: `About ${Math.max(0, it.current_stock)} ${it.unit} left. Daily need is ${it.daily_par} ${it.unit}.`, item_id: it.id, created_at: new Date().toISOString(), read_at: null });
        }
      }
    }
    notifyChange("orders", RID);
    notifyChange("stock", RID);
  };

  // a small banner so nobody mistakes this for real data
  const show = () => {
    if (document.getElementById("mab-demo-bar")) return;
    const bar = document.createElement("div");
    bar.id = "mab-demo-bar";
    bar.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:2147483646;display:flex;align-items:center;gap:8px;background:#1f2937;color:#fff;font:600 12px system-ui;padding:6px 6px 6px 12px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.25)";
    bar.innerHTML = '<span>Ultra demo · sample data · <a href="?demo=off" style="color:#93c5fd">exit</a></span><button type="button" style="background:#10b981;color:#fff;border:0;border-radius:999px;padding:6px 10px;font:700 12px system-ui;cursor:pointer">+ Test order</button>';
    bar.querySelector("button")!.addEventListener("click", simulateOrder);
    document.body.appendChild(bar);
  };
  if (document.body) show();
  else document.addEventListener("DOMContentLoaded", show, { once: true });
}

export const DEMO_RESTAURANT_ID = RID;
