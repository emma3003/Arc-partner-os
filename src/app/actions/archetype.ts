"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { aiJSON } from "@/lib/ai";
import { CATEGORY_KEYS } from "@/lib/constants";
import type { PartnerCategory } from "@prisma/client";

export type Traits = Record<string, string[]>;

export async function saveArchetypeVersion(id: string, input: { name: string; description: string; traits: Traits }) {
  const a = await prisma.archetype.findUniqueOrThrow({ where: { id } });
  const version = a.version + 1;
  await prisma.archetype.update({
    where: { id },
    data: {
      name: input.name,
      description: input.description,
      traits: input.traits,
      version,
      versions: { create: { version, name: input.name, description: input.description, traits: input.traits } },
    },
  });
  revalidatePath("/archetype");
}

export async function duplicateArchetype(id: string) {
  const a = await prisma.archetype.findUniqueOrThrow({ where: { id } });
  const name = `${a.name} (new cohort)`;
  const created = await prisma.archetype.create({
    data: {
      name,
      description: a.description,
      traits: a.traits ?? {},
      isActive: false,
      version: 1,
      versions: { create: { version: 1, name, description: a.description, traits: a.traits ?? {} } },
    },
  });
  revalidatePath("/archetype");
  return created.id;
}

export async function setActiveArchetype(id: string) {
  await prisma.archetype.updateMany({ data: { isActive: false } });
  await prisma.archetype.update({ where: { id }, data: { isActive: true } });
  revalidatePath("/archetype");
}

export async function restoreArchetypeVersion(versionId: string) {
  const v = await prisma.archetypeVersion.findUniqueOrThrow({ where: { id: versionId } });
  await saveArchetypeVersion(v.archetypeId, { name: v.name, description: v.description, traits: (v.traits ?? {}) as Traits });
}

export async function deleteArchetype(id: string) {
  const count = await prisma.archetype.count();
  if (count <= 1) throw new Error("Keep at least one archetype.");
  const a = await prisma.archetype.delete({ where: { id } });
  if (a.isActive) {
    const next = await prisma.archetype.findFirst();
    if (next) await prisma.archetype.update({ where: { id: next.id }, data: { isActive: true } });
  }
  revalidatePath("/archetype");
}

const SuggestionSchema = z.object({
  suggestions: z.array(
    z.object({
      name: z.string(),
      category: z.enum(CATEGORY_KEYS as [PartnerCategory, ...PartnerCategory[]]),
      subcategory: z.string(),
      location: z.string(),
      reason: z.string(),
      roleToTarget: z.string(),
    }),
  ),
});
export type PartnerSuggestion = z.infer<typeof SuggestionSchema>["suggestions"][number];

export async function suggestPartners(archetypeId: string) {
  const a = await prisma.archetype.findUniqueOrThrow({ where: { id: archetypeId } });
  const existing = await prisma.partner.findMany({ select: { name: true } });
  return aiJSON({
    schema: SuggestionSchema,
    prompt: `Our target member archetype:
${a.name}
${a.description}
Traits: ${JSON.stringify(a.traits)}

Suggest 12 UK (mostly London) partner organisations that reach this person, spread across these categories: ${CATEGORY_KEYS.join(", ")}.
For each give: name, category, subcategory, location, a one-sentence reason it fits Arc and this archetype, and the job role to target (a role, never a person's name).
Do not include any of these, which are already in the pipeline: ${existing.map((e) => e.name).join("; ")}.`,
  });
}
