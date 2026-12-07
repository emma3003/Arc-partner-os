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
Tone: warm, confident, human. Doctors over AI.
The member archetype covers men and women: always refer to archetypes and members as they/them. Never invent named contacts or email addresses; suggest roles to look for instead.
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
    let text: string;
    if (opts.webSearch) {
      text = await runWithWebSearch(client, opts.prompt, opts.schema, opts.maxTokens ?? 32000);
    } else {
      const stream = client.messages.stream({
        model: AI_MODEL,
        max_tokens: opts.maxTokens ?? 16000,
        system: SYSTEM,
        output_config: { effort: "medium", format: zodOutputFormat(opts.schema) },
        messages: [{ role: "user", content: opts.prompt }],
      });
      const msg = await stream.finalMessage();
      if (msg.stop_reason === "refusal") return { ok: false, reason: "ERROR", message: "The model declined this request." };
      text = textOf(msg);
    }
    const parsed = opts.schema.safeParse(extractJSON(text));
    if (!parsed.success) return { ok: false, reason: "ERROR", message: "The AI response did not match the expected format. Try again." };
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

function textOf(msg: Anthropic.Message) {
  return msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

/** Pulls the JSON object out of a reply that may have prose around it. */
function extractJSON(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("The AI reply had no JSON in it. Try again.");
  return JSON.parse(body.slice(start, end + 1));
}

/**
 * Web search runs a server-side loop that can pause (stop_reason "pause_turn").
 * We resume by sending the paused reply back unchanged, a few times at most.
 * Structured-output format isn't combined with web search here; the prompt asks for JSON instead.
 */
async function runWithWebSearch(client: Anthropic, prompt: string, schema: z.ZodType, maxTokens: number) {
  const messages: Anthropic.MessageParam[] = [
    {
      role: "user",
      content: `${prompt}\n\nUse web search to research. Then reply with ONLY one JSON object matching this JSON Schema, no other text:\n${JSON.stringify(zodOutputFormat(schema).schema)}`,
    },
  ];
  let container: string | undefined;
  for (let i = 0; i < 4; i++) {
    const msg = await client.messages
      .stream({
        model: AI_MODEL,
        max_tokens: maxTokens,
        system: SYSTEM,
        output_config: { effort: "medium" },
        tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 6 }],
        messages,
        ...(container ? { container } : {}),
      } as Anthropic.MessageStreamParams)
      .finalMessage();
    const c = (msg as unknown as { container?: { id?: string } }).container;
    if (c?.id) container = c.id;
    if (msg.stop_reason === "refusal") throw new Error("The model declined this request.");
    if (msg.stop_reason !== "pause_turn") return textOf(msg);
    messages.push({ role: "assistant", content: msg.content });
  }
  throw new Error("Research took too long. Try again.");
}
