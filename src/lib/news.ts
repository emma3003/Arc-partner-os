import type { NewsItem } from "@prisma/client";

export const DEFAULT_KEYWORDS = ["preventative health", "longevity", "blood test", "Hyrox", "run club", "Pilates", "gym", "wellbeing benefits", "wearable", "VO2", "GP"];
const STOP = new Set(["and", "the", "or", "a", "of", "at", "to", "in", "on", "over", "they", "with", "men", "women", "&", "gym", "membership", "london", "events", "club", "clubs"]);
export const LEARN_RATE = 1;

export type NewsContext = {
  keywords: string[];
  partnerNames: string[];
  archetypeTokens: string[];
  weights: Map<string, number>; // "topic:x" or "source:y"
};

/** Words from the archetype's traits that make a useful match (e.g. "hyrox", "pilates", "oura"). */
export function archetypeTokens(traits: unknown): string[] {
  const t = (traits ?? {}) as Record<string, string[]>;
  const words = Object.values(t)
    .flat()
    .flatMap((s) => String(s).toLowerCase().split(/[^a-z0-9]+/))
    .filter((w) => w.length > 3 && !STOP.has(w));
  return [...new Set(words)];
}

export type Scored = NewsItem & { score: number; reasons: string[] };

/**
 * Relevance = keyword hits (2 each) + pipeline partner mentioned (4) + archetype words (1 each, max 3)
 * + learned topic and source weights from ticks and crosses, minus a little for age.
 */
export function scoreNews(item: NewsItem, ctx: NewsContext, now = new Date()): Scored {
  const text = `${item.title} ${item.summary ?? ""} ${item.topics.join(" ")}`.toLowerCase();
  const reasons: string[] = [];
  let score = 0;
  const kw = ctx.keywords.filter((k) => k && text.includes(k.toLowerCase()));
  if (kw.length) {
    score += kw.length * 2;
    reasons.push(`keywords: ${kw.join(", ")}`);
  }
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const partners = ctx.partnerNames.filter((n) => n.length > 3 && new RegExp(`\\b${esc(n.toLowerCase())}\\b`).test(text));
  if (partners.length) {
    score += partners.length * 4;
    reasons.push(`mentions ${partners.join(", ")}`);
  }
  const arch = ctx.archetypeTokens.filter((w) => new RegExp(`\\b${w}`).test(text)).slice(0, 3);
  if (arch.length) {
    score += arch.length;
    reasons.push(`archetype: ${arch.join(", ")}`);
  }
  const learned = item.topics.reduce((s, t) => s + (ctx.weights.get(`topic:${t.toLowerCase()}`) ?? 0), 0) + (ctx.weights.get(`source:${item.source.toLowerCase()}`) ?? 0);
  if (learned) {
    score += learned;
    reasons.push(`${learned > 0 ? "you liked" : "you dismissed"} similar items (${learned > 0 ? "+" : ""}${learned.toFixed(1)})`);
  }
  const ageDays = (now.getTime() - item.publishedAt.getTime()) / 86400000;
  score -= Math.min(ageDays / 7, 3) * 0.5;
  return { ...item, score: Math.round(score * 10) / 10, reasons };
}
