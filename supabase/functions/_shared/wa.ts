// WhatsApp sending for Make a Brand edge functions.
//
// Who sends what:
//  * Guest messages (bill, payment receipt, birthday, welcome code, campaigns, supplier orders)
//    go from the RESTAURANT's own WhatsApp number when the admin has connected one
//    (table restaurant_wa_senders). Otherwise they go from the company number.
//  * Owner messages (order / payment / stock alerts, daily brief) always go from the COMPANY number.
//
// Company number, picked with WA_PROVIDER:
//  * "authkey" (default): AUTHKEY_API_KEY + AUTHKEY_WID_<KIND> per template
//      (the order bill also accepts the older AUTHKEY_WHATSAPP_SID template)
//  * "meta" (WhatsApp Cloud API): WA_CLOUD_TOKEN + WA_PHONE_NUMBER_ID + WA_TPL_<KIND> (template names),
//      WA_TPL_LANG (default "en")
// Free-text bot replies use the Meta Cloud API (WA_CLOUD_TOKEN + WA_PHONE_NUMBER_ID).
//
// Anything not configured is logged as status "test" in message_log instead of being sent,
// so the whole flow can be tried before WhatsApp is connected.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.89.0";

export type TemplateKind =
  // guest side (restaurant number)
  | "order_confirm" | "order_bill" | "payment_receipt" | "birthday" | "welcome" | "campaign" | "restock"
  // owner side (company number)
  | "owner_order" | "owner_payment" | "daily_brief" | "stock_alert";
const GUEST_KINDS: TemplateKind[] = ["order_confirm", "order_bill", "payment_receipt", "birthday", "welcome", "campaign", "restock"];
const AUTHKEY_ENDPOINT = "https://console.authkey.io/restapi/requestjson.php";
const envKey = (kind: TemplateKind) => kind.toUpperCase();

/** 10-digit Indian mobile, or "" */
export function cleanPhone(p: string | null | undefined): string {
  const d = (p ?? "").replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(d)) return d;
  if (/^91[6-9]\d{9}$/.test(d)) return d.slice(2);
  if (/^0[6-9]\d{9}$/.test(d)) return d.slice(1);
  return "";
}

/** Template variables can't hold new lines, tabs or long runs of spaces. */
const flat = (s: string) => s.replace(/[\r\n\t]+/g, " · ").replace(/ {4,}/g, "   ").slice(0, 900);

type Route =
  | { provider: "authkey"; apiKey: string; wid: string; from: "restaurant" | "company" }
  | { provider: "meta"; token: string; phoneNumberId: string; template: string; lang: string; from: "restaurant" | "company" };

function companyRoute(kind: TemplateKind): Route | null {
  if ((Deno.env.get("WA_PROVIDER") || "authkey").toLowerCase() === "meta") {
    const token = Deno.env.get("WA_CLOUD_TOKEN");
    const id = Deno.env.get("WA_PHONE_NUMBER_ID");
    const template = Deno.env.get(`WA_TPL_${envKey(kind)}`);
    return token && id && template ? { provider: "meta", token, phoneNumberId: id, template, lang: Deno.env.get("WA_TPL_LANG") || "en", from: "company" } : null;
  }
  const apiKey = Deno.env.get("AUTHKEY_API_KEY");
  const wid = Deno.env.get(`AUTHKEY_WID_${envKey(kind)}`) || (kind === "order_confirm" ? Deno.env.get("AUTHKEY_WHATSAPP_SID") : undefined);
  return apiKey && wid ? { provider: "authkey", apiKey, wid, from: "company" } : null;
}

// deno-lint-ignore no-explicit-any
const senderCache = new Map<string, { at: number; row: any }>();
async function restaurantRoute(admin: SupabaseClient, restaurantId: string | null, kind: TemplateKind): Promise<Route | null> {
  if (!restaurantId || !GUEST_KINDS.includes(kind)) return null;
  let hit = senderCache.get(restaurantId);
  if (!hit || Date.now() - hit.at > 60_000) {
    const { data } = await admin.from("restaurant_wa_senders").select("config, enabled").eq("restaurant_id", restaurantId).maybeSingle();
    hit = { at: Date.now(), row: data };
    senderCache.set(restaurantId, hit);
  }
  const row = hit.row;
  if (!row?.enabled) return null;
  const c = row.config ?? {};
  if (c.provider === "meta") {
    const token = c.token || Deno.env.get("WA_CLOUD_TOKEN");
    const template = c.templates?.[kind];
    return token && c.phone_number_id && template
      ? { provider: "meta", token, phoneNumberId: String(c.phone_number_id), template: String(template), lang: c.lang || "en", from: "restaurant" }
      : null;
  }
  if (c.provider === "authkey") {
    const apiKey = c.api_key || Deno.env.get("AUTHKEY_API_KEY");
    const wid = c.wids?.[kind];
    return apiKey && wid ? { provider: "authkey", apiKey, wid: String(wid), from: "restaurant" } : null;
  }
  return null;
}

/** Is the company number set up for this kind of message? */
export function templateReady(kind: TemplateKind) {
  return companyRoute(kind) !== null;
}
export function textReady() {
  return !!(Deno.env.get("WA_CLOUD_TOKEN") && Deno.env.get("WA_PHONE_NUMBER_ID"));
}

export async function logMessage(
  admin: SupabaseClient,
  row: { restaurant_id: string | null; to_phone: string | null; kind: string; body: string; status: string; error?: string | null },
) {
  await admin.from("message_log").insert({ ...row, error: row.error ?? null });
}

async function deliver(route: Route, phone: string, values: string[]) {
  if (route.provider === "authkey") {
    const res = await fetch(AUTHKEY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Basic ${route.apiKey}` },
      body: JSON.stringify({
        country_code: "91",
        mobile: phone,
        wid: route.wid,
        type: "text",
        bodyValues: Object.fromEntries(values.map((v, i) => [String(i + 1), flat(v)])),
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const text = (await res.text()).slice(0, 300);
    if (!res.ok) throw new Error(`Authkey ${res.status}: ${text}`);
    // Authkey answers 200 even when it refuses a message, so read the reply.
    if (!/logid|submitted|success/i.test(text) || /invalid|insufficient|error|fail/i.test(text)) {
      throw new Error(`Authkey refused: ${text}`);
    }
    return;
  }
  const res = await fetch(`https://graph.facebook.com/v21.0/${route.phoneNumberId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${route.token}` },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: `91${phone}`,
      type: "template",
      template: {
        name: route.template,
        language: { code: route.lang },
        components: values.length ? [{ type: "body", parameters: values.map((v) => ({ type: "text", text: flat(v) || "-" })) }] : [],
      },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/** Send a template message (or log it as a test). `values` fill {{1}}, {{2}}… in order. */
export async function sendTemplate(
  admin: SupabaseClient,
  opts: { restaurantId: string | null; kind: TemplateKind; phone: string; values: string[]; preview: string },
): Promise<{ status: "sent" | "test" | "failed"; error?: string; from?: "restaurant" | "company" }> {
  const phone = cleanPhone(opts.phone);
  if (!phone) {
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: opts.phone, kind: opts.kind, body: opts.preview, status: "failed", error: "Invalid phone number" });
    return { status: "failed", error: "Invalid phone number" };
  }
  const route = (await restaurantRoute(admin, opts.restaurantId, opts.kind).catch(() => null)) ?? companyRoute(opts.kind);
  if (!route) {
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: phone, kind: opts.kind, body: opts.preview, status: "test" });
    return { status: "test" };
  }
  try {
    await deliver(route, phone, opts.values);
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: phone, kind: opts.kind, body: opts.preview, status: "sent" });
    return { status: "sent", from: route.from };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: phone, kind: opts.kind, body: opts.preview, status: "failed", error });
    return { status: "failed", error, from: route.from };
  }
}

/** Free text reply (bot). Only valid within 24 hours of the person's last message to us. */
export async function sendText(
  admin: SupabaseClient,
  opts: { restaurantId: string | null; phone: string; text: string; kind?: string },
): Promise<{ status: "sent" | "test" | "failed"; error?: string }> {
  const phone = cleanPhone(opts.phone);
  const kind = opts.kind ?? "bot_reply";
  if (!textReady() || !phone) {
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: phone || opts.phone, kind, body: opts.text, status: "test" });
    return { status: "test" };
  }
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${Deno.env.get("WA_PHONE_NUMBER_ID")}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("WA_CLOUD_TOKEN")}` },
      body: JSON.stringify({ messaging_product: "whatsapp", to: `91${phone}`, type: "text", text: { body: opts.text.slice(0, 4000) } }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${(await res.text()).slice(0, 200)}`);
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: phone, kind, body: opts.text, status: "sent" });
    return { status: "sent" };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: phone, kind, body: opts.text, status: "failed", error });
    return { status: "failed", error };
  }
}

/** Shared secret for scheduled calls (cron). */
export function isCron(req: Request) {
  const secret = Deno.env.get("CRON_SECRET");
  return !!secret && req.headers.get("x-cron-secret") === secret;
}

/** Current hour and date in India. */
export function istNow(now = new Date()) {
  const ist = new Date(now.getTime() + 330 * 60_000);
  return { hour: ist.getUTCHours(), month: ist.getUTCMonth() + 1, day: ist.getUTCDate(), date: ist.toISOString().slice(0, 10) };
}
