// QR menu checkout for guests — Supabase Edge Function (Deno). Public: the order id (a random
// UUID only the guest's phone knows) is the key, and every action re-reads the order on the server.
//
// POST JSON { action, order_id, ... }
//   placed      called right after the order is placed: waits for the 30-second "add more"
//               window to end, then sends the bill on WhatsApp (if the guest gave a number).
//   finalize    send the bill now (guest tapped "Send now", or gave the number later). Idempotent.
//   pay_create  start an online payment for the final total (the restaurant's own Razorpay account)
//   pay_verify  { razorpay_order_id, razorpay_payment_id, razorpay_signature } -> mark the order paid,
//               WhatsApp receipt to the guest, payment alert to the owner (if he wants it)
import { adminClient, corsHeaders, HttpError, json } from "../_shared/auth.ts";
import { cleanPhone, sendTemplate, templateReady } from "../_shared/wa.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.89.0";

const MAX_AGE_MS = 3 * 3600_000;
const inr = (n: number) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;
const fmt = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const isUltra = (r: { plan_type: string | null; plan_end_date: string | null }) =>
  r.plan_type === "pro" && (!r.plan_end_date || new Date(r.plan_end_date) > new Date());

// deno-lint-ignore no-explicit-any
type Order = any;

async function loadOrder(admin: SupabaseClient, id: string): Promise<Order> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(400, "bad_request", "Bad order id");
  const { data } = await admin
    .from("orders")
    .select("*, order_items(product_name, quantity), restaurants(id, name, plan_type, plan_end_date)")
    .eq("id", id)
    .maybeSingle();
  if (!data || Date.now() - new Date((data as Order).created_at).getTime() > MAX_AGE_MS) {
    throw new HttpError(404, "not_found", "Order not found");
  }
  return data;
}

const windowOpen = (o: Order) => !!o.confirm_at && new Date(o.confirm_at).getTime() > Date.now();
const where = (o: Order) => (o.order_type === "takeaway" || !o.table_number ? "Takeaway" : `Table ${o.table_number}`);
const itemsText = (o: Order) =>
  ((o.order_items ?? []) as { product_name: string; quantity: number }[]).map((i) => `${i.quantity}× ${i.product_name}`).join(", ");

async function finalize(admin: SupabaseClient, id: string) {
  const o = await loadOrder(admin, id);
  if (windowOpen(o)) return { ok: false, pending: true };
  const r = o.restaurants;
  const out: Record<string, unknown> = { ok: true };
  const phone = cleanPhone(o.customer_phone);
  if (phone) {
    // claim, so two calls can't both send the bill
    const { data: claimed } = await admin.from("orders").update({ bill_sent_at: new Date().toISOString() })
      .eq("id", id).is("bill_sent_at", null).select("id");
    if (claimed?.length) {
      const name = (o.customer_name || "Guest").split(" ")[0];
      const paid = o.payment_status === "paid";
      const preview = `Hi ${name}, thanks for ordering at ${r.name}!\nOrder #${o.order_token} · ${where(o)}\n${itemsText(o)}\nTotal ${inr(o.total_amount)}${o.discount_amount ? ` (saved ${inr(o.discount_amount)})` : ""} · ${paid ? "Paid online" : "Pay at the counter"}`;
      const total = String(Math.round(Number(o.total_amount)));
      // The itemised bill template (AUTHKEY_WID_ORDER_BILL) lists what was ordered:
      //   {{1}} name, {{2}} restaurant, {{3}} order no., {{4}} table/takeaway, {{5}} items, {{6}} total
      // Until it is approved, the older 5-value bill template is used (no item list).
      const res = templateReady("order_bill")
        ? await sendTemplate(admin, {
            restaurantId: r.id, kind: "order_bill", phone,
            values: [name, r.name, o.order_token, where(o), itemsText(o) || "-", total],
            preview,
          })
        : await sendTemplate(admin, {
            restaurantId: r.id,
            kind: "order_confirm",
            phone,
            // Same order as the approved bill template: name, restaurant, token, table number, total
            values: [name, r.name, o.order_token, o.order_type === "takeaway" || !o.table_number ? "Takeaway" : String(o.table_number), total],
            preview,
          });
      out.bill = res.status;
    }
    // A new Ultra Pro guest who agreed to offers gets the welcome code now.
    if (isUltra(r)) out.welcome = await sendWelcomeCode(admin, r, phone);
  }
  return out;
}

async function sendWelcomeCode(admin: SupabaseClient, r: { id: string; name: string }, phone: string) {
  const { data: g } = await admin.from("guests").select("id, name, marketing_opt_in").eq("restaurant_id", r.id).eq("phone", phone).maybeSingle();
  if (!g || !(g as any).marketing_opt_in) return "skipped";
  const { data: rw } = await admin.from("guest_rewards").select("id, pct, valid_from, valid_until, code")
    .eq("guest_id", (g as any).id).eq("kind", "welcome").is("used_at", null).is("sent_at", null).maybeSingle();
  if (!rw) return "none";
  const { data: claimed } = await admin.from("guest_rewards").update({ sent_at: new Date().toISOString() }).eq("id", (rw as any).id).is("sent_at", null).select("id");
  if (!claimed?.length) return "duplicate";
  const name = ((g as any).name || "there").split(" ")[0];
  const w = rw as any;
  const when = `${fmt(w.valid_from)} to ${fmt(w.valid_until)}`;
  const preview = `Welcome to ${r.name}, ${name}! 🎁 Here's ${w.pct}% off your next visit (${when}). Your code: ${w.code}. Enter it when you pay on our QR menu. Reply STOP to stop offers.`;
  const res = await sendTemplate(admin, { restaurantId: r.id, kind: "welcome", phone, values: [name, r.name, String(w.pct), when, w.code], preview });
  return res.status;
}

async function account(admin: SupabaseClient, rid: string) {
  const { data } = await admin.from("restaurant_payment_accounts").select("key_id, key_secret, enabled").eq("restaurant_id", rid).maybeSingle();
  const a = data as { key_id: string; key_secret: string; enabled: boolean } | null;
  if (!a?.enabled || !a.key_secret) throw new HttpError(400, "payments_off", "Online payment isn't available here. Please pay at the counter.");
  return a;
}

async function rzp(a: { key_id: string; key_secret: string }, path: string, body?: unknown) {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Basic ${btoa(`${a.key_id}:${a.key_secret}`)}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error("Razorpay", path.split("/")[1], res.status, text.slice(0, 300));
    throw new HttpError(502, "payment_error", "The payment service didn't respond. Please try again or pay at the counter.");
  }
  return JSON.parse(text);
}

async function hmacHex(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function payCreate(admin: SupabaseClient, id: string) {
  const o = await loadOrder(admin, id);
  if (o.payment_status === "paid") throw new HttpError(409, "paid", "This order is already paid.");
  if (windowOpen(o)) throw new HttpError(409, "not_final", "You can pay once your order is sent to the kitchen.");
  const a = await account(admin, o.restaurant_id);
  const amount = Math.round(Number(o.total_amount) * 100);
  if (amount < 100) throw new HttpError(400, "too_small", "Nothing to pay online for this order.");
  const ro = await rzp(a, "/orders", { amount, currency: "INR", receipt: `mab_${o.order_token}`.slice(0, 40), notes: { mab_order: o.id, token: o.order_token } });
  await admin.from("orders").update({ razorpay_order_id: ro.id }).eq("id", id);
  return { key_id: a.key_id, razorpay_order_id: ro.id, amount, currency: "INR", name: o.restaurants.name, token: o.order_token };
}

async function payVerify(admin: SupabaseClient, id: string, b: Record<string, unknown>) {
  const o = await loadOrder(admin, id);
  if (o.payment_status === "paid") return { ok: true, already: true };
  const a = await account(admin, o.restaurant_id);
  const rOrder = String(b.razorpay_order_id ?? "");
  const rPay = String(b.razorpay_payment_id ?? "");
  const sig = String(b.razorpay_signature ?? "");
  if (!rOrder || !rPay || !sig) throw new HttpError(400, "bad_request", "Missing payment details");
  if ((await hmacHex(a.key_secret, `${rOrder}|${rPay}`)) !== sig) throw new HttpError(400, "bad_signature", "We couldn't confirm this payment.");
  // The Razorpay order must belong to this order (any attempt we created for it).
  const ro = await rzp(a, `/orders/${rOrder}`);
  if (ro?.notes?.mab_order !== id) throw new HttpError(400, "wrong_order", "We couldn't confirm this payment.");
  const pay = await rzp(a, `/payments/${rPay}`);
  if (pay.order_id !== rOrder || !["captured", "authorized"].includes(pay.status)) {
    throw new HttpError(400, "not_paid", "The payment isn't complete yet.");
  }
  const paid = Number(pay.amount) / 100;
  const { data: upd } = await admin.from("orders").update({
    payment_status: "paid", payment_mode: "online", razorpay_payment_id: rPay, paid_amount: paid, paid_at: new Date().toISOString(),
  }).eq("id", id).neq("payment_status", "paid").select("id");
  if (!upd?.length) return { ok: true, already: true };

  const r = o.restaurants;
  const phone = cleanPhone(o.customer_phone);
  if (phone) {
    const name = (o.customer_name || "Guest").split(" ")[0];
    await sendTemplate(admin, {
      restaurantId: r.id, kind: "payment_receipt", phone,
      values: [name, inr(paid), r.name, o.order_token, rPay],
      preview: `Payment received: ${inr(paid)} to ${r.name} for order #${o.order_token}. Ref ${rPay}. Thank you!`,
    });
  }
  if (isUltra(r)) {
    const { data: s } = await admin.from("ultra_settings").select("*").eq("restaurant_id", r.id).maybeSingle();
    const st = s as any;
    const paused = st?.alerts_paused_until && new Date(st.alerts_paused_until) > new Date();
    if (st?.owner_whatsapp && st.whatsapp_alerts !== false && st.payment_alerts !== false && !paused) {
      await sendTemplate(admin, {
        restaurantId: r.id, kind: "owner_payment", phone: st.owner_whatsapp,
        values: [r.name, o.order_token, inr(paid), where(o)],
        preview: `💳 ${r.name}: ${inr(paid)} paid online for order #${o.order_token} (${where(o)})`,
      });
    }
  }
  return { ok: true, paid };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const id = String(body?.order_id ?? "");
    const admin = adminClient();
    switch (body?.action) {
      case "placed": {
        // Wait for the add-more window (the guest may also tap "Send now" early).
        const start = Date.now();
        while (Date.now() - start < 50_000) {
          const { data } = await admin.from("orders").select("confirm_at").eq("id", id).maybeSingle();
          const at = (data as any)?.confirm_at ? new Date((data as any).confirm_at).getTime() : 0;
          if (!at || at <= Date.now()) break;
          await new Promise((r) => setTimeout(r, Math.min(at - Date.now() + 300, 3000)));
        }
        return json(await finalize(admin, id));
      }
      case "finalize":
        return json(await finalize(admin, id));
      case "pay_create":
        return json(await payCreate(admin, id));
      case "pay_verify":
        return json(await payVerify(admin, id, body));
      default:
        throw new HttpError(400, "bad_request", "Unknown action");
    }
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code, message: e.message }, e.status);
    console.error("guest-order", e instanceof Error ? e.message : e);
    return json({ error: "server_error", message: "Something went wrong. Please try again." }, 500);
  }
});
