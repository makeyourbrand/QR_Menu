// Ultra Pro AI assistant — Supabase Edge Function (Deno).
//
// POST body: { action, ... }
//   usage | daily_brief | menu_insights
//   write_description: { item_name: string, notes?: string, language?: "en" | "hi" | "bn" }
//   ask:               { question: string }
//   parse_stock:       { text: string }   dictated/typed stock list -> { items: [{name, qty, unit}] }
//   campaign_message:  { occasion: string, offer_pct?: number, language?: "en" | "hi" | "bn" }
//
// Security:
//   * The caller's Supabase JWT is verified against Supabase Auth.
//   * Only restaurants on plan_type 'pro' (Ultra Pro) with a future plan_end_date may use AI.
//   * All data is read server-side with the service role, filtered by the caller's restaurant.
//   * The AI key (AI_API_KEY, see _shared/llm.ts) lives only in function secrets.
//   * A monthly request cap per restaurant (AI_MONTHLY_REQUEST_CAP, default 300) is enforced
//     atomically in Postgres before calling the AI.
import {
  adminClient,
  corsHeaders,
  getCallerRestaurant,
  HttpError,
  isUltraProActive,
  json,
} from "../_shared/auth.ts";
import {
  buildAskContext,
  buildDailyBriefContext,
  buildDescriptionContext,
  buildMenuInsightsContext,
  istMonthKey,
} from "./context.ts";
import { aiChat, AiError, aiConfigured, parseJsonReply } from "../_shared/llm.ts";
import { ASK_TASK, BASE_SYSTEM_PROMPT, DAILY_BRIEF_TASK, describeTask, MENU_INSIGHTS_TASK } from "./prompts.ts";

const DEFAULT_CAP = 300;

type Action = "usage" | "daily_brief" | "menu_insights" | "write_description" | "ask" | "parse_stock" | "campaign_message";
const AI_ACTIONS: Action[] = ["daily_brief", "menu_insights", "write_description", "ask", "parse_stock", "campaign_message"];
const UNITS = ["kg", "g", "l", "ml", "pcs", "pack", "dozen"];

const STOCK_SYSTEM = `You turn a restaurant owner's spoken or typed stock list into clean rows.
The text may be English, Hindi, Bengali or a mix (Hinglish), and may come from speech recognition with mistakes.
Rules:
- One row per item. Item name in short English Title Case (e.g. "Paneer", "Onion", "Amul Butter", "Cooking Oil"). Fix obvious speech mistakes ("panir" -> "Paneer", "tamato" -> "Tomato").
- qty: a number exactly as said (words to digits: "dedh" = 1.5, "dhai" = 2.5, "half" = 0.5, "ek" = 1, "do" = 2). Never invent a quantity; if none was said use 1 and set "unsure": true.
- unit: one of kg, g, l, ml, pcs, pack, dozen. "kilo" = kg, "litre" = l, "packet"/"box" = pack, "piece"/"nos" = pcs, "dozen" = dozen. Eggs without a unit = pcs. If no unit was said, pick the usual one for that item and set "unsure": true.
- Skip words that are not items (greetings, "and", "today", "we need").
- Merge repeats of the same item by adding quantities when units match.
Return {"items":[{"name":"Paneer","qty":3,"unit":"kg","unsure":false}]}`;

const CAMPAIGN_SYSTEM = `You write short WhatsApp offer messages for a small Indian cafe or restaurant.
Warm, festive, simple words. 1 to 3 short sentences, at most 300 characters, 1 or 2 emojis at most.
Do not include a discount percent, dates, links, phone numbers, or "Reply STOP" (the app adds those lines itself).
Do not promise anything else (free items, delivery) unless the owner's notes say so. Return only the message text.`;

function monthlyCap(): number {
  const raw = Number(Deno.env.get("AI_MONTHLY_REQUEST_CAP"));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : DEFAULT_CAP;
}

async function readUsage(
  admin: ReturnType<typeof adminClient>,
  restaurantId: string,
  month: string,
): Promise<number> {
  const { data } = await admin
    .from("ai_usage")
    .select("request_count")
    .eq("restaurant_id", restaurantId)
    .eq("month", month)
    .maybeSingle();
  return (data as { request_count?: number } | null)?.request_count ?? 0;
}

type ClaudeResult = { text: string; inputTokens: number; outputTokens: number };

// Demo answers while no AI key is set, so the whole Ultra Pro flow can be tried.
function demoResult(action: Action, restaurantName: string, itemName: string, question: string): ClaudeResult {
  const note = "\n\n(Demo answer: the AI key isn't connected yet, so this is sample text, not an analysis of your data.)";
  const name = restaurantName || "your cafe";
  const texts: Record<string, string> = {
    daily_brief: `Good morning, ${name}!\n\n• Yesterday: steady lunch rush, evening orders lighter than usual.\n• Top seller: your house cold coffee.\n• Try today: push a combo (sandwich + cold coffee) between 3 and 5 pm.\n• Check stock: milk and bread run out fastest on weekends.`,
    menu_insights: `Menu insights for ${name}\n\n• Best performers: beverages bring most of your orders.\n• Slow movers: two dessert items have had almost no orders in 30 days; consider a smaller dessert list.\n• Pricing: your mains sit in a tight ₹180–₹260 band; one premium item at ₹320 could lift the average bill.\n• Photos: items with photos get noticeably more orders; add photos to the 5 items that have none.`,
    write_description: `${itemName || "This dish"}: made fresh to order with simple, honest ingredients, a house favourite that pairs perfectly with a cold coffee.`,
    ask: `You asked: "${question}"\n\nHere's how I'd approach it: look at your last 30 days of orders, compare weekdays with weekends, and test one change at a time for a week (a combo, a price tweak or a new photo).`,
  };
  return { text: (texts[action] ?? texts.ask) + note, inputTokens: 0, outputTokens: 0 };
}

// deno-lint-ignore no-explicit-any
function cleanStockItems(raw: any): { name: string; qty: number; unit: string; unsure: boolean }[] {
  const list = Array.isArray(raw?.items) ? raw.items : Array.isArray(raw) ? raw : [];
  // deno-lint-ignore no-explicit-any
  return list.slice(0, 60).map((r: any) => {
    const name = String(r?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    const qty = Number(r?.qty);
    const unit = UNITS.includes(String(r?.unit).toLowerCase()) ? String(r.unit).toLowerCase() : "pcs";
    return { name, qty: Number.isFinite(qty) && qty > 0 ? Math.round(qty * 1000) / 1000 : 1, unit, unsure: !!r?.unsure || !(qty > 0) };
  }).filter((r: { name: string }) => r.name);
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    // deno-lint-ignore no-explicit-any
    let body: any;
    try {
      body = await req.json();
    } catch {
      throw new HttpError(400, "bad_request", "Request body must be JSON");
    }
    const action = body?.action as Action;
    if (action !== "usage" && !AI_ACTIONS.includes(action)) {
      throw new HttpError(400, "bad_request", "Unknown action");
    }

    const admin = adminClient();
    const { restaurant } = await getCallerRestaurant(req, admin, (body as any)?.restaurant_id ?? null);
    const now = new Date();
    const month = istMonthKey(now);
    const cap = monthlyCap();
    const active = isUltraProActive(restaurant, now);

    if (action === "usage") {
      const used = active ? await readUsage(admin, restaurant.id, month) : 0;
      return json({ plan_active: active, used, cap, month });
    }

    if (!active) {
      throw new HttpError(403, "upgrade_required", "AI Assistant is part of the Ultra Pro plan.");
    }

    // Validate inputs before spending a request.
    const itemName = str(body.item_name, 80);
    const notes = str(body.notes, 300);
    const question = str(body.question, 500);
    const stockText = str(body.text, 2000);
    const occasion = str(body.occasion, 200);
    const offerPct = Math.max(0, Math.min(90, Math.round(Number(body.offer_pct) || 0)));
    const language: "en" | "hi" | "bn" = ["hi", "bn"].includes(body.language) ? body.language : "en";
    if (action === "write_description" && !itemName) {
      throw new HttpError(400, "bad_request", "Please enter the item name.");
    }
    if (action === "ask" && question.length < 3) {
      throw new HttpError(400, "bad_request", "Please type a question.");
    }
    if (action === "parse_stock" && stockText.length < 2) {
      throw new HttpError(400, "bad_request", "Say or type the list first.");
    }
    if (action === "campaign_message" && occasion.length < 2) {
      throw new HttpError(400, "bad_request", "Please describe the campaign.");
    }
    // No AI key yet: the browser falls back (its own list reader / sample texts) without using a request.
    if ((action === "parse_stock" || action === "campaign_message") && !aiConfigured()) {
      throw new HttpError(503, "ai_not_configured", "AI is not configured yet");
    }

    // Reserve one request under the monthly cap (atomic in Postgres).
    const { data: reserved, error: reserveError } = await admin.rpc("ai_usage_reserve", {
      p_restaurant_id: restaurant.id,
      p_month: month,
      p_cap: cap,
    });
    if (reserveError) {
      console.error("ai_usage_reserve failed:", reserveError.message);
      throw new HttpError(500, "db_error", "Could not check your AI usage. Please try again.");
    }
    if (reserved === null || reserved === undefined) {
      return json({
        error: "limit_reached",
        message: `You've used all ${cap} AI requests for this month. The limit resets on the 1st.`,
        usage: { used: cap, cap, month },
      }, 429);
    }

    let result: ClaudeResult;
    try {
      let task = "";
      let context: Record<string, unknown> = {};
      let special: ClaudeResult | null = null;
      switch (action) {
        case "parse_stock": {
          special = await aiChat({ system: STOCK_SYSTEM, user: `Stock list:\n${stockText}`, json: true, maxTokens: 1500, timeoutMs: 30_000 });
          break;
        }
        case "campaign_message": {
          special = await aiChat({
            system: CAMPAIGN_SYSTEM,
            user: `Restaurant: ${restaurant.name}\nCampaign: ${occasion}\n${offerPct ? `There will be a ${offerPct}% offer line added below your text.` : "No discount this time."}\nLanguage: ${language === "hi" ? "Hindi (Devanagari)" : language === "bn" ? "Bengali" : "English"}`,
            maxTokens: 300,
            timeoutMs: 30_000,
          });
          break;
        }
        case "daily_brief":
          context = (await buildDailyBriefContext(admin, restaurant, now)).data;
          task = DAILY_BRIEF_TASK;
          break;
        case "menu_insights":
          context = (await buildMenuInsightsContext(admin, restaurant, now)).data;
          task = MENU_INSIGHTS_TASK;
          break;
        case "write_description":
          context = (await buildDescriptionContext(admin, restaurant, itemName)).data;
          task = describeTask(itemName, notes, language);
          break;
        case "ask":
        default:
          context = (await buildAskContext(admin, restaurant, now)).data;
          task = `${ASK_TASK}\n\nOwner's question: ${question}`;
          break;
      }
      if (special) {
        result = special;
      } else {
        const userContent = `<data>\n${JSON.stringify(context)}\n</data>\n\n${task}`;
        result = aiConfigured()
          ? await aiChat({ system: BASE_SYSTEM_PROMPT, user: userContent, maxTokens: 1024 })
          : demoResult(action, restaurant.name, itemName, question);
        if (!result.text) result.text = "Sorry, I couldn't produce an answer this time. Please try again.";
      }
    } catch (e) {
      // Don't charge the owner a request for our own / upstream failures.
      await admin.rpc("ai_usage_release", { p_restaurant_id: restaurant.id, p_month: month });
      if (e instanceof AiError) {
        const status = e.code === "ai_not_configured" ? 503 : e.code === "ai_error" ? 502 : 503;
        throw new HttpError(status, e.code, e.message);
      }
      throw e;
    }

    const { error: tokenError } = await admin.rpc("ai_usage_add_tokens", {
      p_restaurant_id: restaurant.id,
      p_month: month,
      p_input_tokens: result.inputTokens,
      p_output_tokens: result.outputTokens,
    });
    if (tokenError) console.error("ai_usage_add_tokens failed:", tokenError.message);
    // Token counts per request (no personal data) — useful for measuring real cost per action.
    console.log(JSON.stringify({
      ai_request: { action, input_tokens: result.inputTokens, output_tokens: result.outputTokens },
    }));

    if (action === "parse_stock") {
      const items = cleanStockItems(parseJsonReply(result.text));
      return json({ action, items, usage: { used: reserved as number, cap, month } });
    }
    if (action === "campaign_message") {
      const text = result.text.replace(/^["'\s]+|["'\s]+$/g, "").replace(/reply stop[^.\n]*\.?/gi, "").trim().slice(0, 400);
      return json({ action, text, usage: { used: reserved as number, cap, month } });
    }
    return json({
      action,
      text: result.text,
      usage: { used: reserved as number, cap, month },
    });
  } catch (e) {
    if (e instanceof HttpError) {
      return json({ error: e.code, message: e.message }, e.status);
    }
    console.error("ai-assistant unexpected error:", e instanceof Error ? e.message : e);
    return json({ error: "server_error", message: "Something went wrong. Please try again." }, 500);
  }
});
