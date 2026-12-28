// Guest WhatsApp offers — Supabase Edge Function (Deno). Ultra Pro only.
//
// POST JSON { action, ... }
//   campaign   { restaurant_id, campaign_id }   owner: send a campaign to every opted-in guest
//   daily_cron {}                               cron (x-cron-secret): birthday offers (run once each morning)
//   birthdays_now { restaurant_id }             owner: run today's birthday wishes for one outlet now
//                                               (safe to repeat: one birthday offer per guest per year)
//
// Only guests who ticked "send me offers" (marketing_opt_in) are ever messaged.
import { adminClient, assertOutletAccess, corsHeaders, getCallerId, HttpError, json } from "../_shared/auth.ts";
import { isCron, istNow, sendTemplate } from "../_shared/wa.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.89.0";

const isUltra = (r: { plan_type: string | null; plan_end_date: string | null }) =>
  r.plan_type === "pro" && (!r.plan_end_date || new Date(r.plan_end_date) > new Date());
const addDays = (date: string, n: number) => {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const fmt = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

async function sendCampaign(admin: SupabaseClient, r: { id: string; name: string }, campaignId: string) {
  const { data: c } = await admin.from("campaigns").select("*").eq("id", campaignId).eq("restaurant_id", r.id).maybeSingle();
  if (!c) throw new HttpError(404, "not_found", "Campaign not found");
  if ((c as any).status === "sent") throw new HttpError(409, "already_sent", "This campaign was already sent");
  // claim it first so a double tap can't send twice
  const { data: claimed } = await admin.from("campaigns").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", campaignId).eq("status", "draft").select("id");
  if (!claimed?.length) throw new HttpError(409, "already_sent", "This campaign was already sent");

  const { date } = istNow();
  const { data: guests } = await admin.from("guests").select("id, phone, name").eq("restaurant_id", r.id).eq("marketing_opt_in", true).limit(10000);
  const list = (guests ?? []) as { id: string; phone: string; name: string | null }[];
  const pct = (c as any).offer_pct as number | null;
  const until = ((c as any).valid_until as string | null) ?? addDays(date, 14);
  // Each guest gets their own claim code.
  const codes = new Map<string, { id: string; code: string }>();
  if (pct && list.length) {
    const { data: rows } = await admin.from("guest_rewards").insert(
      list.map((g) => ({ restaurant_id: r.id, guest_id: g.id, kind: "campaign", pct, valid_from: date, valid_until: until, campaign_id: campaignId })),
    ).select("id, guest_id, code");
    for (const x of (rows ?? []) as any[]) codes.set(x.guest_id, { id: x.id, code: x.code });
  }
  let sent = 0;
  let test = false;
  for (const g of list) {
    const code = codes.get(g.id);
    const offerLine = pct && code ? `🎁 ${pct}% off till ${fmt(until)}. Code: ${code.code} (enter it when you pay on our QR menu)` : "";
    const preview = `${(c as any).message}${offerLine ? `\n${offerLine}` : ""}\nReply STOP to stop offers.`;
    const res = await sendTemplate(admin, { restaurantId: r.id, kind: "campaign", phone: g.phone, values: [r.name, (c as any).message, offerLine || "See you soon!"], preview });
    if (res.status !== "failed") sent++;
    if (res.status === "test") test = true;
    if (code && res.status !== "failed") await admin.from("guest_rewards").update({ sent_at: new Date().toISOString() }).eq("id", code.id);
  }
  await admin.from("campaigns").update({ sent_count: sent, test_mode: test }).eq("id", campaignId);
  return { sent, test_mode: test };
}

async function birthdays(admin: SupabaseClient, onlyRestaurant?: string) {
  const { month, day, date } = istNow();
  // All rows, so an outlet that set the birthday offer to 0% (off) is skipped, not given the default.
  const { data: settings } = await admin.from("ultra_settings").select("restaurant_id, birthday_pct, birthday_valid_days");
  // outlets without a settings row use the defaults (20% for 7 days)
  let q = admin.from("restaurants").select("id, name, plan_type, plan_end_date").eq("plan_type", "pro");
  if (onlyRestaurant) q = q.eq("id", onlyRestaurant);
  const { data: pros } = await q;
  let sent = 0;
  let test = false;
  for (const r of ((pros ?? []) as any[]).filter(isUltra)) {
    const s = ((settings ?? []) as any[]).find((x) => x.restaurant_id === r.id) ?? { birthday_pct: 20, birthday_valid_days: 7 };
    if (!s.birthday_pct) continue;
    const { data: guests } = await admin.from("guests").select("id, phone, name, dob").eq("restaurant_id", r.id).eq("marketing_opt_in", true).not("dob", "is", null);
    for (const g of ((guests ?? []) as any[]).filter((g) => {
      const [, m, d] = String(g.dob).split("-").map(Number);
      return m === month && (d === day || (m === 2 && d === 29 && day === 28 && !isLeap(new Date().getUTCFullYear())));
    })) {
      // one birthday offer per guest per year
      const { count } = await admin.from("guest_rewards").select("id", { count: "exact", head: true }).eq("guest_id", g.id).eq("kind", "birthday").gte("created_at", `${date.slice(0, 4)}-01-01`);
      if (count) continue;
      const until = addDays(date, s.birthday_valid_days - 1);
      const { data: rw } = await admin.from("guest_rewards")
        .insert({ restaurant_id: r.id, guest_id: g.id, kind: "birthday", pct: s.birthday_pct, valid_from: date, valid_until: until })
        .select("id, code").single();
      const code = (rw as any)?.code ?? "";
      const name = (g.name || "there").split(" ")[0];
      const preview = `Happy birthday, ${name}! 🎂 Enjoy ${s.birthday_pct}% off at ${r.name}, valid till ${fmt(until)}. Your code: ${code}. Enter it when you pay on our QR menu. Reply STOP to stop offers.`;
      const res = await sendTemplate(admin, { restaurantId: r.id, kind: "birthday", phone: g.phone, values: [name, r.name, String(s.birthday_pct), fmt(until), code], preview });
      if (res.status !== "failed" && rw) await admin.from("guest_rewards").update({ sent_at: new Date().toISOString() }).eq("id", (rw as any).id);
      if (res.status === "test") test = true;
      sent++;
    }
  }
  return { ok: true, sent, test_mode: test };
}
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const admin = adminClient();
    if (body?.action === "daily_cron") {
      if (!isCron(req)) throw new HttpError(401, "unauthorized", "Cron secret required");
      return json(await birthdays(admin));
    }
    if (body?.action === "birthdays_now") {
      // Owner button: send today's birthday wishes for this outlet now (the same check runs each morning).
      const uid = await getCallerId(req, admin);
      const r = await assertOutletAccess(admin, uid, String(body.restaurant_id));
      if (!isUltra(r)) throw new HttpError(403, "upgrade_required", "Birthday offers are part of Ultra Pro");
      return json(await birthdays(admin, r.id));
    }
    if (body?.action === "campaign") {
      const uid = await getCallerId(req, admin);
      const r = await assertOutletAccess(admin, uid, String(body.restaurant_id));
      if (!isUltra(r)) throw new HttpError(403, "upgrade_required", "Campaigns are part of Ultra Pro");
      return json(await sendCampaign(admin, r, String(body.campaign_id)));
    }
    throw new HttpError(400, "bad_request", "Unknown action");
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status);
    console.error(e);
    return json({ error: "Something went wrong" }, 500);
  }
});
