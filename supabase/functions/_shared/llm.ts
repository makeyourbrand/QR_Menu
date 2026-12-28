// One place for every AI call (assistant, stock dictation, campaign text, owner WhatsApp bot).
//
// Pick the provider with function secrets — no code change needed to switch:
//   AI_PROVIDER   gemini (default) | deepseek | openai | groq | anthropic
//   AI_API_KEY    the key for that provider
//   AI_MODEL      optional; defaults below are the cheap, fast models
//   AI_BASE_URL   optional; any other OpenAI-compatible endpoint
// Older setups with only ANTHROPIC_API_KEY keep working.
//
// Gemini, DeepSeek, OpenAI and Groq all accept the OpenAI "chat/completions" format,
// so one request shape covers them.

export class AiError extends Error {
  constructor(public code: "ai_not_configured" | "ai_unavailable" | "ai_busy" | "ai_error", message: string) {
    super(message);
  }
}

type Provider = "gemini" | "deepseek" | "openai" | "groq" | "anthropic";

const OPENAI_STYLE: Record<Exclude<Provider, "anthropic">, { url: string; model: string }> = {
  gemini: { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-3.1-flash-lite" },
  deepseek: { url: "https://api.deepseek.com/chat/completions", model: "deepseek-v4-flash" },
  openai: { url: "https://api.openai.com/v1/chat/completions", model: "gpt-5.4-nano" },
  groq: { url: "https://api.groq.com/openai/v1/chat/completions", model: "openai/gpt-oss-20b" },
};

function config(): { provider: Provider; key: string; model: string; url: string } | null {
  const key = Deno.env.get("AI_API_KEY") || "";
  let provider = (Deno.env.get("AI_PROVIDER") || "").toLowerCase() as Provider;
  if (key) {
    if (!provider) provider = "gemini";
  } else if (Deno.env.get("ANTHROPIC_API_KEY")) {
    provider = "anthropic";
  } else {
    return null;
  }
  if (provider === "anthropic") {
    return {
      provider,
      key: key || Deno.env.get("ANTHROPIC_API_KEY")!,
      model: Deno.env.get("AI_MODEL") || Deno.env.get("ANTHROPIC_MODEL") || "claude-haiku-5-5",
      url: "https://api.anthropic.com/v1/messages",
    };
  }
  const p = OPENAI_STYLE[provider as keyof typeof OPENAI_STYLE] ?? OPENAI_STYLE.gemini;
  return { provider, key, model: Deno.env.get("AI_MODEL") || p.model, url: Deno.env.get("AI_BASE_URL") || p.url };
}

export function aiConfigured(): boolean {
  return config() !== null;
}

export function aiProviderName(): string {
  const c = config();
  return c ? `${c.provider}:${c.model}` : "none";
}

export interface AiResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export async function aiChat(opts: {
  system: string;
  user: string;
  maxTokens?: number;
  json?: boolean; // ask for a JSON object back
  timeoutMs?: number;
}): Promise<AiResult> {
  const c = config();
  if (!c) throw new AiError("ai_not_configured", "AI is not configured yet");
  const maxTokens = opts.maxTokens ?? 1024;
  let res: Response;
  try {
    if (c.provider === "anthropic") {
      res = await fetch(c.url, {
        method: "POST",
        headers: { "x-api-key": c.key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({
          model: c.model,
          max_tokens: maxTokens,
          system: opts.system + (opts.json ? "\nReply with one JSON object only, no other text." : ""),
          messages: [{ role: "user", content: opts.user }],
        }),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 60_000),
      });
    } else {
      res = await fetch(c.url, {
        method: "POST",
        headers: { authorization: `Bearer ${c.key}`, "content-type": "application/json" },
        body: JSON.stringify({
          model: c.model,
          max_tokens: maxTokens,
          temperature: opts.json ? 0 : 0.6,
          messages: [
            { role: "system", content: opts.system + (opts.json ? "\nReply with one JSON object only, no other text." : "") },
            { role: "user", content: opts.user },
          ],
          ...(opts.json ? { response_format: { type: "json_object" } } : {}),
        }),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 60_000),
      });
    }
  } catch (e) {
    console.error("AI request failed:", c.provider, e instanceof Error ? e.message : e);
    throw new AiError("ai_unavailable", "The AI service did not respond. Please try again.");
  }
  if (!res.ok) {
    // Log upstream details server-side only; never echo them (or the key) to the browser.
    console.error("AI API error", c.provider, res.status, (await res.text()).slice(0, 500));
    if (res.status === 429 || res.status === 529 || res.status >= 500) {
      throw new AiError("ai_busy", "The AI service is busy right now. Please try again in a minute.");
    }
    throw new AiError("ai_error", "The AI request failed. Please try again.");
  }
  // deno-lint-ignore no-explicit-any
  const body: any = await res.json();
  if (c.provider === "anthropic") {
    const text = (body.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n").trim();
    return { text, inputTokens: body.usage?.input_tokens ?? 0, outputTokens: body.usage?.output_tokens ?? 0 };
  }
  const text = String(body.choices?.[0]?.message?.content ?? "").trim();
  return { text, inputTokens: body.usage?.prompt_tokens ?? 0, outputTokens: body.usage?.completion_tokens ?? 0 };
}

/** Pull the first JSON object out of a reply (models sometimes wrap it in ```json fences). */
// deno-lint-ignore no-explicit-any
export function parseJsonReply(text: string): any {
  const t = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{");
    const b = t.lastIndexOf("}");
    if (a >= 0 && b > a) {
      try {
        return JSON.parse(t.slice(a, b + 1));
      } catch { /* fall through */ }
    }
    return null;
  }
}
