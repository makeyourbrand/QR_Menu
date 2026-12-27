// WhatsApp sending for Make a Brand edge functions.
//
// Two kinds of messages:
//  * Template messages (business-started: order alerts, daily brief, birthday, campaign, restock).
//    Sent through Authkey with a Meta-approved template per kind. Secrets:
//      AUTHKEY_API_KEY + AUTHKEY_WID_OWNER_ORDER / _DAILY_BRIEF / _BIRTHDAY / _CAMPAIGN / _RESTOCK
//  * Free text replies (the owner bot, inside the 24-hour window after the owner writes to us).
//    Sent through Meta's WhatsApp Cloud API. Secrets: WA_CLOUD_TOKEN + WA_PHONE_NUMBER_ID.
//
// Anything not configured is logged as status "test" in message_log instead of being sent,
// so the whole flow can be tried before WhatsApp is connected.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.89.0";

export type TemplateKind = "owner_order" | "daily_brief" | "birthday" | "campaign" | "restock";
const WID_ENV: Record<TemplateKind, string> = {
  owner_order: "AUTHKEY_WID_OWNER_ORDER",
  daily_brief: "AUTHKEY_WID_DAILY_BRIEF",
  birthday: "AUTHKEY_WID_BIRTHDAY",
  campaign: "AUTHKEY_WID_CAMPAIGN",
  restock: "AUTHKEY_WID_RESTOCK",
};
const AUTHKEY_ENDPOINT = "https://console.authkey.io/restapi/requestjson.php";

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

export function templateReady(kind: TemplateKind) {
  return !!(Deno.env.get("AUTHKEY_API_KEY") && Deno.env.get(WID_ENV[kind]));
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

/** Send a template message (or log it as a test). `values` fill {{1}}, {{2}}… in order. */
export async function sendTemplate(
  admin: SupabaseClient,
  opts: { restaurantId: string | null; kind: TemplateKind; phone: string; values: string[]; preview: string },
): Promise<{ status: "sent" | "test" | "failed"; error?: string }> {
  const phone = cleanPhone(opts.phone);
  if (!phone) {
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: opts.phone, kind: opts.kind, body: opts.preview, status: "failed", error: "Invalid phone number" });
    return { status: "failed", error: "Invalid phone number" };
  }
  if (!templateReady(opts.kind)) {
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: phone, kind: opts.kind, body: opts.preview, status: "test" });
    return { status: "test" };
  }
  try {
    const res = await fetch(AUTHKEY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Basic ${Deno.env.get("AUTHKEY_API_KEY")}` },
      body: JSON.stringify({
        country_code: "91",
        mobile: phone,
        wid: Deno.env.get(WID_ENV[opts.kind]),
        type: "text",
        bodyValues: Object.fromEntries(opts.values.map((v, i) => [String(i + 1), flat(v)])),
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`Authkey ${res.status}: ${(await res.text()).slice(0, 200)}`);
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: phone, kind: opts.kind, body: opts.preview, status: "sent" });
    return { status: "sent" };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await logMessage(admin, { restaurant_id: opts.restaurantId, to_phone: phone, kind: opts.kind, body: opts.preview, status: "failed", error });
    return { status: "failed", error };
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
