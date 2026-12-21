// Client helper for the Ultra Pro AI assistant.
// All AI calls go through the `ai-assistant` Supabase Edge Function; the
// Anthropic API key never reaches the browser.
import { supabase } from "@/lib/supabase";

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

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("ai-assistant", { body });
  if (error) {
    // FunctionsHttpError carries the Response in `context`; read our JSON error from it.
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      try {
        const payload = await ctx.json();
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
