"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { CommercialModelType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { aiJSON } from "@/lib/ai";
import { CATEGORIES } from "@/lib/constants";
import { MODEL_TYPES } from "@/lib/models";
import type { BriefData } from "@/lib/brief";

export async function saveBrief(partnerId: string, data: BriefData) {
  const clean = {
    introBlurb: data.introBlurb,
    history: data.history,
    currentAndPastPartners: data.currentAndPastPartners.filter((s) => s.trim()),
    recentNews: data.recentNews.filter((n) => n.title.trim() || n.url.trim()),
    brandPillars: data.brandPillars.filter((s) => s.trim()),
    mutualBenefits: data.mutualBenefits,
    risks: data.risks.filter((s) => s.trim()),
    suggestedCommercialModels: data.suggestedCommercialModels,
    sources: data.sources.filter((s) => s.trim()),
    verified: data.verified,
  };
  await prisma.brief.upsert({ where: { partnerId }, create: { partnerId, ...clean }, update: clean });
  const p = await prisma.partner.findUniqueOrThrow({ where: { id: partnerId } });
  revalidatePath("/briefs");
  revalidatePath(`/briefs/${partnerId}`);
  revalidatePath(`/negotiation/${partnerId}`);
  return p.id;
}

const MODEL_KEYS = Object.keys(MODEL_TYPES) as [CommercialModelType, ...CommercialModelType[]];
const BriefSchema = z.object({
  introBlurb: z.string(),
  history: z.string(),
  currentAndPastPartners: z.array(z.string()),
  recentNews: z.array(z.object({ title: z.string(), url: z.string() })),
  brandPillars: z.array(z.string()),
  mutualBenefits: z.object({ arc: z.string(), partner: z.string(), members: z.string() }),
  risks: z.array(z.string()),
  suggestedCommercialModels: z.array(z.enum(MODEL_KEYS)),
  sources: z.array(z.string()),
});

/** AI draft of a brief. Returns the draft for review; nothing is saved until the user presses Save. */
export async function generateBrief(partnerId: string) {
  const p = await prisma.partner.findUniqueOrThrow({ where: { id: partnerId } });
  const archetype = await prisma.archetype.findFirst({ where: { isActive: true } });
  return aiJSON({
    schema: BriefSchema,
    webSearch: true,
    prompt: `Write a partnership research brief on "${p.name}" (${CATEGORIES[p.category].label}${p.subcategory ? `, ${p.subcategory}` : ""}${p.location ? `, ${p.location}` : ""}${p.website ? `, ${p.website}` : ""}) as a potential partner for Arc.
Owner notes: ${p.ownerNotes ?? "none"}
Arc's target member: ${archetype?.description ?? ""}

Fields:
- introBlurb: 2–3 sentences on who they are and why they matter to Arc.
- history: background, size, locations, ownership.
- currentAndPastPartners: brand partnerships they have run (only ones you found evidence for).
- recentNews: up to 5 recent headlines with the real article URL.
- brandPillars: 3–5 things the brand stands for.
- mutualBenefits: arc (what Arc gets), partner (what they get), members (what their members/customers get).
- risks: conflicts, competing offers, slow decision-making, data sensitivities.
- suggestedCommercialModels: from ${MODEL_KEYS.join(", ")}.
- sources: every URL you relied on.
Only state facts you found. If unsure, say so in the text. Never name individual employees.`,
  });
}
