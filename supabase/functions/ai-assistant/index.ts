// Ultra Pro AI assistant — Supabase Edge Function (Deno).
//
// POST body: { action: "usage" | "daily_brief" | "menu_insights" | "write_description" | "ask", ... }
//   write_description: { item_name: string, notes?: string, language?: "en" | "hi" | "bn" }
//   ask:               { question: string }
//
// Security:
//   * The caller's Supabase JWT is verified against Supabase Auth.
//   * Only restaurants on plan_type 'pro' (Ultra Pro) with a future plan_end_date may use AI.
//   * All data is read server-side with the service role, filtered by the caller's restaurant.
//   * ANTHROPIC_API_KEY lives only in function secrets and is never returned to the browser.
//   * A monthly request cap per restaurant (AI_MONTHLY_REQUEST_CAP, default 300) is enforced
//     atomically in Postgres before calling Anthropic.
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
import { ASK_TASK, BASE_SYSTEM_PROMPT, DAILY_BRIEF_TASK, describeTask, MENU_INSIGHTS_TASK } from "./prompts.ts";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const DEFAULT_MODEL = "claude-sonnet-5-5";
const MAX_TOKENS = 1024;
const DEFAULT_CAP = 300;

type Action = "usage" | "daily_brief" | "menu_insights" | "write_description" | "ask";
const AI_ACTIONS: Action[] = ["daily_brief", "menu_insights", "write_description", "ask"];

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

interface ClaudeResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

async function callClaude(system: string, userContent: string): Promise<ClaudeResult> {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) throw new HttpError(500, "ai_not_configured", "AI is not configured yet");
  const model = Deno.env.get("ANTHROPIC_MODEL") || DEFAULT_MODEL;

  let res: Response;
  try {
    res = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: MAX_TOKENS,
        system,
        messages: [{ role: "user", content: userContent }],
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (e) {
    console.error("Anthropic request failed:", e instanceof Error ? e.message : e);
    throw new HttpError(503, "ai_unavailable", "The AI service did not respond. Please try again.");
  }

  if (!res.ok) {
    // Log the upstream error server-side only; never echo it (or the key) to the browser.
    console.error("Anthropic API error", res.status, (await res.text()).slice(0, 500));
    if (res.status === 429 || res.status === 529 || res.status >= 500) {
      throw new HttpError(503, "ai_busy", "The AI service is busy right now. Please try again in a minute.");
    }
    throw new HttpError(502, "ai_error", "The AI request failed. Please try again.");
  }

  const body = await res.json() as {
    content?: Array<{ type: string; text?: string }>;
    usage?: { input_tokens?: number; output_tokens?: number };
  };
  const text = (body.content ?? [])
    .filter((b) => b.type === "text" && typeof b.text === "string")
    .map((b) => b.text)
    .join("\n")
    .trim();

  return {
    text: text || "Sorry, I couldn't produce an answer this time. Please try again.",
    inputTokens: body.usage?.input_tokens ?? 0,
    outputTokens: body.usage?.output_tokens ?? 0,
  };
}

// Demo answers while ANTHROPIC_API_KEY is not set, so the whole Ultra Pro flow can be tried.
function demoResult(action: Action, restaurantName: string, itemName: string, question: string): ClaudeResult {
  const note = "\n\n(Demo answer: the Claude API key isn't connected yet, so this is sample text, not an analysis of your data.)";
  const name = restaurantName || "your cafe";
  const texts: Record<string, string> = {
    daily_brief: `Good morning, ${name}!\n\n• Yesterday: steady lunch rush, evening orders lighter than usual.\n• Top seller: your house cold coffee.\n• Try today: push a combo (sandwich + cold coffee) between 3 and 5 pm.\n• Check stock: milk and bread run out fastest on weekends.`,
    menu_insights: `Menu insights for ${name}\n\n• Best performers: beverages bring most of your orders.\n• Slow movers: two dessert items have had almost no orders in 30 days; consider a smaller dessert list.\n• Pricing: your mains sit in a tight ₹180–₹260 band; one premium item at ₹320 could lift the average bill.\n• Photos: items with photos get noticeably more orders; add photos to the 5 items that have none.`,
    write_description: `${itemName || "This dish"}: made fresh to order with simple, honest ingredients, a house favourite that pairs perfectly with a cold coffee.`,
    ask: `You asked: "${question}"\n\nHere's how I'd approach it: look at your last 30 days of orders, compare weekdays with weekends, and test one change at a time for a week (a combo, a price tweak or a new photo).`,
  };
  return { text: (texts[action] ?? texts.ask) + note, inputTokens: 0, outputTokens: 0 };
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
    const language: "en" | "hi" | "bn" = ["hi", "bn"].includes(body.language) ? body.language : "en";
    if (action === "write_description" && !itemName) {
      throw new HttpError(400, "bad_request", "Please enter the item name.");
    }
    if (action === "ask" && question.length < 3) {
      throw new HttpError(400, "bad_request", "Please type a question.");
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
      let task: string;
      let context: Record<string, unknown>;
      switch (action) {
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
      const userContent = `<data>\n${JSON.stringify(context)}\n</data>\n\n${task}`;
      result = Deno.env.get("ANTHROPIC_API_KEY")
        ? await callClaude(BASE_SYSTEM_PROMPT, userContent)
        : demoResult(action, restaurant.name, itemName, question);
    } catch (e) {
      // Don't charge the owner a request for our own / upstream failures.
      await admin.rpc("ai_usage_release", { p_restaurant_id: restaurant.id, p_month: month });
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
