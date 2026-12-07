import "server-only";
import { prisma } from "./db";
import { archetypeTokens, DEFAULT_KEYWORDS, type NewsContext } from "./news";

export async function getNewsContext(): Promise<NewsContext> {
  const [kw, partners, arch, weights] = await Promise.all([
    prisma.setting.findUnique({ where: { key: "newsKeywords" } }),
    prisma.partner.findMany({ where: { stage: { notIn: ["LOST", "ENDED"] } }, select: { name: true } }),
    prisma.archetype.findFirst({ where: { isActive: true } }),
    prisma.newsWeight.findMany(),
  ]);
  return {
    keywords: kw ? (JSON.parse(kw.value) as string[]) : DEFAULT_KEYWORDS,
    partnerNames: partners.map((p) => p.name),
    archetypeTokens: archetypeTokens(arch?.traits),
    weights: new Map(weights.map((w) => [`${w.kind}:${w.key}`, w.weight])),
  };
}

