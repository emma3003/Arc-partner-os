import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

/**
 * The single server-side entry point for every AI feature.
 * Without ANTHROPIC_API_KEY every caller gets { ok: false, reason: "NO_KEY" }
 * and the UI shows an "add your API key" state instead.
 */
export const AI_MODEL = "claude-opus-5-5";

export type AIResult<T> = { ok: true; data: T } | { ok: false; reason: "NO_KEY" | "ERROR"; message: string };

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

const SYSTEM = `You help the Founding Partnerships Manager at Arc (myarc.com), a UK doctor-led preventative health membership.
Arc: £299/yr founding price (£349 standard, £24.92/month billed annually); 100+ blood, urine and body markers; a dedicated GP with unlimited in-app messaging; a PT and nutritionist; retests from £39.
Tone: warm, confident, human. Doctors over AI. Never invent named contacts or email addresses; suggest roles to look for instead.
Never suggest sharing individual member health results with insurers or partners; aggregate, consented data only.`;

export async function aiJSON<S extends z.ZodType>(opts: {
  prompt: string;
  schema: S;
  webSearch?: boolean;
  maxTokens?: number;
}): Promise<AIResult<z.infer<S>>> {
  if (!aiEnabled()) {
    return { ok: false, reason: "NO_KEY", message: "Add your Anthropic API key in Settings to use this feature." };
  }
  const client = new Anthropic();
  try {
    const stream = client.messages.stream({
      model: AI_MODEL,
      max_tokens: opts.maxTokens ?? 16000,
      system: SYSTEM,
      output_config: { effort: "medium", format: zodOutputFormat(opts.schema) },
      ...(opts.webSearch ? { tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 5 }] } : {}),
      messages: [{ role: "user", content: opts.prompt }],
    } as Anthropic.MessageStreamParams);
    const msg = await stream.finalMessage();
    if (msg.stop_reason === "refusal") {
      return { ok: false, reason: "ERROR", message: "The model declined this request." };
    }
    const text = msg.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    const parsed = opts.schema.safeParse(JSON.parse(text));
    if (!parsed.success) return { ok: false, reason: "ERROR", message: "The AI response did not match the expected format." };
    return { ok: true, data: parsed.data };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      return { ok: false, reason: "ERROR", message: "Your Anthropic API key was rejected. Check it in Vercel settings." };
    }
    if (err instanceof Anthropic.RateLimitError) {
      return { ok: false, reason: "ERROR", message: "Rate limited by Anthropic. Try again in a minute." };
    }
    if (err instanceof Anthropic.APIError) {
      return { ok: false, reason: "ERROR", message: `Anthropic API error ${err.status}: ${err.message}` };
    }
    return { ok: false, reason: "ERROR", message: err instanceof Error ? err.message : "Unknown error" };
  }
}
