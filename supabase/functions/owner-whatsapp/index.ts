// Owner WhatsApp — Supabase Edge Function (Deno). Ultra Pro only.
//
// POST JSON { action, ... }
//   order      { order_id }                 public: called right after an order is placed → owner alert
//   test       { restaurant_id, text }      owner: ask the bot (in-app test chat, nothing is sent)
//   test_send  { restaurant_id, kind }      owner: send a sample order alert / today's brief to their WhatsApp
//   restock    { restaurant_id, po_id }     owner/manager: send a purchase order to the supplier
//   brief_cron {}                           cron (x-cron-secret): send due daily briefs (run hourly)
// GET  ?hub.mode=subscribe…                 Meta webhook verification (WA_VERIFY_TOKEN)
// POST (Meta webhook payload)               incoming WhatsApp messages → bot reply / guest STOP
import { adminClient, assertOutletAccess, corsHeaders, getCallerId, HttpError, json } from "../_shared/auth.ts";
import { aiChat, aiConfigured } from "../_shared/llm.ts";
import { cleanPhone, isCron, istNow, logMessage, sendTemplate, sendText } from "../_shared/wa.ts";
import {
  briefText,
  HELP,
  openOrdersText,
  orderAlertText,
  parseIntent,
  stockText,
  todayText,
  topText,
  type Outlet,
} from "../_shared/owner-bot.ts";
import { buildAskContext } from "../ai-assistant/context.ts";
import { ASK_TASK, BASE_SYSTEM_PROMPT } from "../ai-assistant/prompts.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.89.0";

const isUltra = (r: { plan_type: string | null; plan_end_date: string | null }) =>
  r.plan_type === "pro" && (!r.plan_end_date || new Date(r.plan_end_date) > new Date());

async function settingsFor(admin: SupabaseClient, rid: string) {
  const { data } = await admin.from("ultra_settings").select("*").eq("restaurant_id", rid).maybeSingle();
  return {
    owner_whatsapp: null as string | null,
    order_alerts: true,
    alerts_paused_until: null as string | null,
    daily_brief: true,
    daily_brief_hour: 9,
    bot_enabled: true,
    ...(data ?? {}),
  };
}

// --------------------------------------------------------------------------- AI answers
async function askAI(admin: SupabaseClient, o: Outlet, question: string): Promise<string | null> {
  if (!aiConfigured()) return null;
  try {
    const ctx = await buildAskContext(admin, o);
    const r = await aiChat({
      system: BASE_SYSTEM_PROMPT + "\nYou are replying on WhatsApp: plain text, no markdown, short lines.",
      user: `${ASK_TASK}\n\nQuestion: ${question}\n\nData (JSON):\n${JSON.stringify(ctx.data)}`,
      maxTokens: 500,
      timeoutMs: 45_000,
    });
    return r.text || null;
  } catch (e) {
    console.error("AI failed", e instanceof Error ? e.message : e);
    return null;
  }
}

// --------------------------------------------------------------------------- the bot
function endOfIstDay(daysAhead = 0) {
  const now = new Date();
  const ist = new Date(now.getTime() + 330 * 60_000);
  ist.setUTCHours(23, 59, 59, 0);
  return new Date(ist.getTime() - 330 * 60_000 + daysAhead * 86_400_000).toISOString();
}

/** Reply to one message from the owner. `outlets` = the outlets this number may ask about. */
export async function botReply(admin: SupabaseClient, outlets: Outlet[], text: string): Promise<string> {
  if (!outlets.length) return "This number isn't linked to a restaurant on Make a Brand.";
  // "Hungry Helper today" → that outlet; otherwise the first one (or all, for summaries)
  const lower = text.toLowerCase();
  const named = outlets.filter((o) => lower.includes(o.name.toLowerCase()));
  const pick = named.length ? named : outlets;
  const cleaned = named.length ? named.reduce((t, o) => t.replace(new RegExp(o.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"), " "), text) : text;
  const intent = parseIntent(cleaned);
  const many = pick.length > 1;
  const each = async (fn: (o: Outlet) => Promise<string>) => (await Promise.all(pick.map(fn))).join("\n\n");
  const first = pick[0];
  const hint = many && !named.length ? `\n\n(Add an outlet name to ask about one: ${outlets.map((o) => o.name).join(", ")})` : "";

  switch (intent.kind) {
    case "help":
      return HELP + (outlets.length > 1 ? `\nYour outlets: ${outlets.map((o) => o.name).join(", ")}` : "");
    case "today":
      return each((o) => todayText(admin, o));
    case "brief":
      return each((o) => briefText(admin, o));
    case "top":
      return (await topText(admin, first)) + hint;
    case "lowest":
      return (await topText(admin, first, true)) + hint;
    case "stock":
      return each((o) => stockText(admin, o));
    case "orders":
      return each((o) => openOrdersText(admin, o));
    case "pause": {
      const until = endOfIstDay(intent.days - 1);
      for (const o of pick) await admin.from("ultra_settings").upsert({ restaurant_id: o.id, alerts_paused_until: until }, { onConflict: "restaurant_id" });
      return `🔕 Order alerts paused for ${pick.map((o) => o.name).join(", ")} until ${new Date(until).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}. Orders still show in the app. Send "resume alerts" to turn them back on.`;
    }
    case "resume":
      for (const o of pick) await admin.from("ultra_settings").upsert({ restaurant_id: o.id, alerts_paused_until: null, order_alerts: true }, { onConflict: "restaurant_id" });
      return `🔔 Order alerts are back on for ${pick.map((o) => o.name).join(", ")}.`;
    case "ask": {
      const ai = await askAI(admin, first, intent.text);
      if (ai) return ai + hint;
      return `I didn't catch that.\n\n${HELP}`;
    }
  }
}

// --------------------------------------------------------------------------- handlers
async function handleOrder(admin: SupabaseClient, orderId: string) {
  // QR orders have a 30-second "add more" window: wait for it so the alert lists the final items.
  const { data: win } = await admin.from("orders").select("confirm_at").eq("id", orderId).maybeSingle();
  const waitMs = (win as any)?.confirm_at ? new Date((win as any).confirm_at).getTime() - Date.now() : 0;
  if (waitMs > 0) await new Promise((res) => setTimeout(res, Math.min(waitMs + 1500, 45_000)));
  const alert = await orderAlertText(admin, orderId);
  if (!alert) return { ok: false };
  // only very recent orders (this is a public endpoint)
  const { data: r } = await admin.from("restaurants").select("id, name, plan_type, plan_end_date").eq("id", alert.order.restaurant_id).maybeSingle();
  if (!r || !isUltra(r as any)) return { ok: true, skipped: "not_ultra" };
  const { data: fresh } = await admin.from("orders").select("created_at").eq("id", orderId).maybeSingle();
  if (!fresh || Date.now() - new Date((fresh as any).created_at).getTime() > 10 * 60_000) return { ok: true, skipped: "old" };
  const { count } = await admin.from("message_log").select("id", { count: "exact", head: true }).eq("kind", "owner_order").like("body", `%#${alert.order.order_token} %`).eq("restaurant_id", r.id).gte("created_at", new Date(Date.now() - 3600_000).toISOString());
  if (count) return { ok: true, skipped: "duplicate" };
  const s = await settingsFor(admin, r.id);
  if (!s.owner_whatsapp || s.whatsapp_alerts === false) return { ok: true, skipped: "off" };
  if (s.alerts_paused_until && new Date(s.alerts_paused_until) > new Date()) return { ok: true, skipped: "paused" };
  // Low-stock alerts raised by this order (or earlier and not yet sent).
  if (s.stock_alerts !== false) await sendStockAlerts(admin, r as any, s.owner_whatsapp);
  if (!s.order_alerts) return { ok: true, skipped: "order_alerts_off" };
  const res = await sendTemplate(admin, {
    restaurantId: r.id,
    kind: "owner_order",
    phone: s.owner_whatsapp,
    values: [r.name, alert.order.order_token, alert.where, alert.items, `₹${Math.round(Number(alert.order.total_amount))}`],
    preview: alert.text,
  });
  return { ok: true, status: res.status };
}

async function sendStockAlerts(admin: SupabaseClient, r: { id: string; name: string }, phone: string) {
  const since = new Date(Date.now() - 6 * 3600_000).toISOString();
  const { data } = await admin.from("alerts").select("id, title").eq("restaurant_id", r.id)
    .in("kind", ["low_stock", "out_of_stock"]).is("wa_sent_at", null).gte("created_at", since).limit(20);
  const rows = (data ?? []) as { id: string; title: string }[];
  if (!rows.length) return;
  // claim first so two orders at once don't send the same alert twice
  const { data: claimed } = await admin.from("alerts").update({ wa_sent_at: new Date().toISOString() })
    .in("id", rows.map((x) => x.id)).is("wa_sent_at", null).select("id, title");
  const list = ((claimed ?? []) as { title: string }[]).map((x) => x.title);
  if (!list.length) return;
  const text = `⚠️ ${r.name}: running low\n${list.map((t) => `• ${t}`).join("\n")}`;
  await sendTemplate(admin, { restaurantId: r.id, kind: "stock_alert", phone, values: [r.name, list.join(", ")], preview: text });
}

async function handleBriefCron(admin: SupabaseClient) {
  const { hour, date } = istNow();
  const { data } = await admin.from("ultra_settings").select("*").eq("daily_brief", true).eq("daily_brief_hour", hour).not("owner_whatsapp", "is", null);
  let sent = 0;
  for (const s of (data ?? []) as any[]) {
    if (s.whatsapp_alerts === false) continue;
    const { data: r } = await admin.from("restaurants").select("id, name, plan_type, plan_end_date").eq("id", s.restaurant_id).maybeSingle();
    if (!r || !isUltra(r as any)) continue;
    const { count } = await admin.from("message_log").select("id", { count: "exact", head: true }).eq("restaurant_id", r.id).eq("kind", "daily_brief").gte("created_at", `${date}T00:00:00+05:30`);
    if (count) continue; // once a day
    const text = await briefText(admin, r as Outlet);
    await sendTemplate(admin, { restaurantId: r.id, kind: "daily_brief", phone: s.owner_whatsapp, values: [r.name, text], preview: text });
    sent++;
  }
  return { ok: true, sent };
}

async function handleRestock(admin: SupabaseClient, rid: string, poId: string) {
  const { data: po } = await admin.from("purchase_orders").select("*, purchase_order_lines(*)").eq("id", poId).eq("restaurant_id", rid).maybeSingle();
  if (!po) throw new HttpError(404, "not_found", "Purchase order not found");
  const { data: sup } = await admin.from("suppliers").select("*").eq("id", (po as any).supplier_id).maybeSingle();
  if (!sup?.whatsapp) throw new HttpError(400, "no_number", "This supplier has no WhatsApp number");
  const { data: r } = await admin.from("restaurants").select("name").eq("id", rid).maybeSingle();
  const ids = ((po as any).purchase_order_lines ?? []).map((l: any) => l.item_id);
  const { data: items } = await admin.from("inventory_items").select("id, name, unit").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const byId = new Map(((items ?? []) as any[]).map((i) => [i.id, i]));
  const list = ((po as any).purchase_order_lines ?? []).map((l: any) => `${byId.get(l.item_id)?.name}: ${Number(l.qty_ordered)} ${byId.get(l.item_id)?.unit}`);
  const body = `Hi ${sup.name}, ${r?.name} needs:\n${list.map((x: string) => `• ${x}`).join("\n")}\nPlease deliver today. Reply OK to confirm.`;
  const res = await sendTemplate(admin, { restaurantId: rid, kind: "restock", phone: sup.whatsapp, values: [sup.name, r?.name ?? "", list.join(", ")], preview: body });
  if (res.status === "sent") await admin.from("purchase_orders").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", poId);
  return { status: res.status, body };
}

/** Meta webhook: incoming messages. */
async function handleWebhook(admin: SupabaseClient, payload: any) {
  const messages: { from: string; text: string }[] = [];
  for (const e of payload?.entry ?? []) for (const c of e?.changes ?? []) for (const m of c?.value?.messages ?? []) {
    if (m?.type === "text" && m?.text?.body) messages.push({ from: String(m.from ?? ""), text: String(m.text.body) });
  }
  for (const m of messages) {
    const phone = cleanPhone(m.from);
    if (!phone) continue;
    // Is this an owner?
    const { data: settings } = await admin.from("ultra_settings").select("restaurant_id, bot_enabled").eq("owner_whatsapp", phone);
    const ids = ((settings ?? []) as any[]).filter((s) => s.bot_enabled).map((s) => s.restaurant_id);
    if (ids.length) {
      const { data: rs } = await admin.from("restaurants").select("id, name, plan_type, plan_end_date").in("id", ids);
      const outlets = ((rs ?? []) as any[]).filter(isUltra).map((r) => ({ id: r.id, name: r.name }));
      await logMessage(admin, { restaurant_id: outlets[0]?.id ?? null, to_phone: phone, kind: "bot_in", body: m.text, status: "received" });
      const reply = await botReply(admin, outlets, m.text);
      await sendText(admin, { restaurantId: outlets[0]?.id ?? null, phone, text: reply });
      continue;
    }
    // A guest saying STOP: no more marketing from any restaurant on Make a Brand.
    if (/^\s*(stop|unsubscribe|stop offers|band karo)\s*$/i.test(m.text)) {
      await admin.from("guests").update({ marketing_opt_in: false, opted_out_at: new Date().toISOString() }).eq("phone", phone);
      await sendText(admin, { restaurantId: null, phone, text: "You won't get offers from us any more. Thank you!", kind: "guest_stop" });
    }
  }
  return { ok: true };
}

async function verifySignature(req: Request, raw: string) {
  const secret = Deno.env.get("WA_APP_SECRET");
  if (!secret) return true; // not configured yet
  const sig = req.headers.get("x-hub-signature-256") ?? "";
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const hex = "sha256=" + [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.length === sig.length && hex === sig;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const url = new URL(req.url);

  // Meta webhook verification
  if (req.method === "GET" && url.searchParams.get("hub.mode") === "subscribe") {
    const ok = url.searchParams.get("hub.verify_token") === Deno.env.get("WA_VERIFY_TOKEN");
    return new Response(ok ? url.searchParams.get("hub.challenge") ?? "" : "forbidden", { status: ok ? 200 : 403 });
  }
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    const raw = await req.text();
    let body: any = {};
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      throw new HttpError(400, "bad_request", "Body must be JSON");
    }
    const admin = adminClient();

    if (body?.object === "whatsapp_business_account") {
      if (!(await verifySignature(req, raw))) return json({ error: "bad_signature" }, 401);
      return json(await handleWebhook(admin, body));
    }

    switch (body?.action) {
      case "order":
        if (typeof body.order_id !== "string") throw new HttpError(400, "bad_request", "order_id required");
        return json(await handleOrder(admin, body.order_id));

      case "brief_cron":
        if (!isCron(req)) throw new HttpError(401, "unauthorized", "Cron secret required");
        return json(await handleBriefCron(admin));

      case "test": {
        const uid = await getCallerId(req, admin);
        const r = await assertOutletAccess(admin, uid, body.restaurant_id);
        if (!isUltra(r)) throw new HttpError(403, "upgrade_required", "The WhatsApp bot is part of Ultra Pro");
        const text = String(body.text ?? "").slice(0, 500);
        return json({ reply: await botReply(admin, [{ id: r.id, name: r.name }], text) });
      }

      case "test_send": {
        const uid = await getCallerId(req, admin);
        const r = await assertOutletAccess(admin, uid, body.restaurant_id);
        if (!isUltra(r)) throw new HttpError(403, "upgrade_required", "Part of Ultra Pro");
        const s = await settingsFor(admin, r.id);
        if (!s.owner_whatsapp) throw new HttpError(400, "no_number", "Save your WhatsApp number first");
        if (body.kind === "brief") {
          const text = await briefText(admin, r);
          const res = await sendTemplate(admin, { restaurantId: r.id, kind: "daily_brief", phone: s.owner_whatsapp, values: [r.name, text], preview: text });
          return json({ status: res.status, body: text });
        }
        const text = `🛎️ Test alert from ${r.name}\nNew order #TEST · Table 4\n2× Chicken Fried Rice, 1× Chicken Biryani\nTotal ₹560`;
        const res = await sendTemplate(admin, { restaurantId: r.id, kind: "owner_order", phone: s.owner_whatsapp, values: [r.name, "TEST", "Table 4", "2× Chicken Fried Rice, 1× Chicken Biryani", "₹560"], preview: text });
        return json({ status: res.status, body: text });
      }

      case "restock": {
        const uid = await getCallerId(req, admin);
        const r = await assertOutletAccess(admin, uid, body.restaurant_id, ["manager"]);
        if (!isUltra(r)) throw new HttpError(403, "upgrade_required", "Part of Ultra Pro");
        return json(await handleRestock(admin, r.id, String(body.po_id)));
      }

      default:
        throw new HttpError(400, "bad_request", "Unknown action");
    }
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status);
    console.error(e);
    return json({ error: "Something went wrong" }, 500);
  }
});
