// Client helper for the Ultra Pro AI assistant.
// All AI calls go through the `ai-assistant` Supabase Edge Function; the
// Anthropic API key never reaches the browser.
import { supabase } from "@/lib/supabase";
import { getActiveOutletId } from "@/lib/ultra";

export type AiAction = "daily_brief" | "menu_insights" | "write_description" | "ask";
export type DescriptionLanguage = "en" | "hi" | "bn";

export interface AiUsage {
  used: number;
  cap: number;
  month: string;
}

export interface AiUsageStatus extends AiUsage {
  plan_active: boolean;
}

export interface AiResponse {
  action: AiAction;
  text: string;
  usage: AiUsage;
}

export class AiAssistantError extends Error {
  constructor(
    public code: string,
    message: string,
    public usage?: AiUsage,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------------------
// Demo mode: until the `ai-assistant` function is deployed with ANTHROPIC_API_KEY,
// the assistant answers with clearly labelled sample text so Ultra Pro can be tried.
// ---------------------------------------------------------------------------
const DEMO_NOTE =
  "\n\n(Demo answer: the AI isn't connected yet, so this is sample text, not an analysis of your data.)";

function istMonth(d = new Date()): string {
  const ist = new Date(d.getTime() + 5.5 * 3600 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function demoRestaurant(): Promise<{ name: string; active: boolean }> {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth?.user?.id;
  if (!uid) throw new AiAssistantError("unauthorized", "Please sign in again.");
  const { data } = await supabase
    .from("restaurants")
    .select("name, plan_type, plan_end_date")
    .eq("owner_id", uid)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const r = data as { name?: string; plan_type?: string; plan_end_date?: string } | null;
  return {
    name: r?.name || "your cafe",
    active: r?.plan_type === "pro" && !!r?.plan_end_date && new Date(r.plan_end_date) > new Date(),
  };
}

async function demo<T>(body: Record<string, unknown>): Promise<T> {
  const usage: AiUsage = { used: 0, cap: 300, month: istMonth() };
  const r = await demoRestaurant();
  if (body.action === "usage") return { plan_active: r.active, ...usage } as unknown as T;
  if (!r.active) throw new AiAssistantError("upgrade_required", "AI Assistant is part of the Ultra Pro plan.");
  const item = String(body.item_name ?? "").trim() || "This dish";
  const question = String(body.question ?? "").trim();
  const texts: Record<string, string> = {
    daily_brief: `**Good morning, ${r.name}!**\n\n**Yesterday**\n- Steady lunch rush, quieter evening.\n- Most orders came in between 1 and 3 pm.\n\n**What's selling**\n- Cold coffee and sandwiches lead the list.\n\n**3 things to do today**\n1. Put your best seller on the counter board.\n2. Check milk and bread stock before the lunch rush.\n3. Add photos to items that don't have one.`,
    menu_insights: `**Promote**\n- Your beverages bring in most orders: keep them at the top of the menu.\n\n**Check the price**\n- One premium item around ₹320 could lift the average bill (a suggestion to try).\n\n**Remove or rethink**\n- Desserts with almost no orders in 30 days.\n\n**One quick tip**\n- Items with photos get noticeably more orders.`,
    write_description: `${item}: made fresh to order with simple, honest ingredients, a house favourite that pairs well with a cold coffee.`,
    ask: `**You asked:** "${question}"\n\nLook at your last 30 days of orders, compare weekdays with weekends, and test one change at a time for a week (a combo, a price tweak or a new photo).`,
  };
  const action = String(body.action) as AiAction;
  return { action, text: (texts[action] ?? texts.ask) + DEMO_NOTE, usage } as unknown as T;
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  // With several outlets, ask about the outlet picked in the switcher.
  const outlet = getActiveOutletId();
  const { data, error } = await supabase.functions.invoke("ai-assistant", { body: outlet ? { ...body, restaurant_id: outlet } : body });
  if (error) {
    // FunctionsHttpError carries the Response in `context`; read our JSON error from it.
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      // 404: the function isn't deployed yet -> demo mode.
      if (ctx.status === 404) return demo<T>(body);
      try {
        const payload = await ctx.json();
        // Deployed, but no ANTHROPIC_API_KEY yet -> demo mode.
        if (payload?.error === "ai_not_configured") return demo<T>(body);
        throw new AiAssistantError(
          payload?.error ?? "error",
          payload?.message ?? "Something went wrong. Please try again.",
          payload?.usage,
        );
      } catch (e) {
        if (e instanceof AiAssistantError) throw e;
      }
    }
    throw new AiAssistantError("network", "Could not reach the AI assistant. Check your internet and try again.");
  }
  return data as T;
}

export function getAiUsage(): Promise<AiUsageStatus> {
  return invoke<AiUsageStatus>({ action: "usage" });
}

export function getDailyBrief(): Promise<AiResponse> {
  return invoke<AiResponse>({ action: "daily_brief" });
}

export function getMenuInsights(): Promise<AiResponse> {
  return invoke<AiResponse>({ action: "menu_insights" });
}

export function writeDescription(input: {
  itemName: string;
  notes?: string;
  language?: DescriptionLanguage;
}): Promise<AiResponse> {
  return invoke<AiResponse>({
    action: "write_description",
    item_name: input.itemName,
    notes: input.notes ?? "",
    language: input.language ?? "en",
  });
}

export function askAssistant(question: string): Promise<AiResponse> {
  return invoke<AiResponse>({ action: "ask", question });
}

// ---------------------------------------------------------------------------
// Stock dictation: AI turns what was said into rows; the owner checks them before saving.
// Without an AI key (or offline) the built-in list reader is used instead.
// ---------------------------------------------------------------------------
export type StockRow = { name: string; qty: number; unit: "kg" | "g" | "l" | "ml" | "pcs" | "pack" | "dozen"; unsure?: boolean };

export async function parseStockWithAi(text: string): Promise<{ items: StockRow[]; source: "ai" | "basic" }> {
  const { parseStockList } = await import("@/lib/ultra");
  const basic = () => ({ items: parseStockList(text) as StockRow[], source: "basic" as const });
  try {
    const outlet = getActiveOutletId();
    const { data, error } = await supabase.functions.invoke("ai-assistant", {
      body: { action: "parse_stock", text, ...(outlet ? { restaurant_id: outlet } : {}) },
    });
    if (error || !Array.isArray((data as any)?.items)) return basic();
    const items = (data as any).items as StockRow[];
    return items.length ? { items, source: "ai" } : basic();
  } catch {
    return basic();
  }
}

/** A short festive WhatsApp text for a campaign. Falls back to the template's own text. */
export async function writeCampaignMessage(input: { occasion: string; offerPct?: number; language?: DescriptionLanguage }): Promise<string | null> {
  try {
    const outlet = getActiveOutletId();
    const { data, error } = await supabase.functions.invoke("ai-assistant", {
      body: { action: "campaign_message", occasion: input.occasion, offer_pct: input.offerPct ?? 0, language: input.language ?? "en", ...(outlet ? { restaurant_id: outlet } : {}) },
    });
    if (error) return null;
    return ((data as any)?.text as string) || null;
  } catch {
    return null;
  }
}
