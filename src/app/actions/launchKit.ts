"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { aiJSON } from "@/lib/ai";
import { CATEGORIES } from "@/lib/constants";
import { memberOffer, templateKit, type LaunchKit } from "@/lib/launchKit";
import { partnerFacingSummary, type ModelParams } from "@/lib/models";

const load = (dealId: string) => prisma.deal.findUniqueOrThrow({ where: { id: dealId }, include: { partner: { include: { commercialModels: true } } } });

export async function saveLaunchKit(dealId: string, kit: LaunchKit) {
  await prisma.deal.update({ where: { id: dealId }, data: { launchKit: { ...kit, updatedAt: new Date().toISOString() } } });
  revalidatePath("/launch-kit");
}

/** Template draft: works without an API key. */
export async function draftLaunchKit(dealId: string) {
  const kit = templateKit(await load(dealId));
  await saveLaunchKit(dealId, kit);
  return kit;
}

const KitSchema = z.object({
  headline: z.string(),
  post: z.string(),
  keyMessages: z.array(z.string()),
  promoIdeas: z.array(z.string()),
  shoutAbout: z.array(z.string()),
});

export async function writeLaunchKitWithAI(dealId: string) {
  const d = await load(dealId);
  const hero = d.partner.commercialModels.find((m) => m.isHero);
  const offer = memberOffer(d);
  const r = await aiJSON({
    schema: KitSchema,
    prompt: `Write a launch kit for Arc's new partnership with "${d.partner.name.replace(/\s*\(sample\)$/, "")}" (${CATEGORIES[d.partner.category].label}).
What was agreed, in partner-facing words: ${hero ? (hero.partnerFacingSummary ?? partnerFacingSummary(hero.type, (hero.parameters ?? {}) as ModelParams)) : "a founding partnership"}
Member offer: ${offer ?? "none stated"}
Wins so far: ${((d.highlights ?? []) as string[]).join("; ") || "none yet"}

Fields:
- headline: a LinkedIn headline, under 90 characters.
- post: a LinkedIn post of 80–150 words in Arc's voice: warm, confident, human; doctors over AI. Short paragraphs, no hashtag spam (at most 2), no emojis.
- keyMessages: 4 key messages.
- promoIdeas: 4 practical promotion ideas for this type of partner.
- shoutAbout: 3–5 things worth shouting about.
Never mention revenue share, fees, margins or any internal commercial terms. Don't invent statistics or quotes. Refer to members as they/them.`,
  });
  if (!r.ok) return r;
  const kit: LaunchKit = { ...r.data, source: "ai", verified: false, updatedAt: new Date().toISOString() };
  await saveLaunchKit(dealId, kit);
  return { ok: true as const, data: kit };
}
