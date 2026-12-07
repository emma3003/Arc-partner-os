"use server";
import { revalidatePath } from "next/cache";
import type { CommercialModelType, ContractStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { DEFAULT_MODELS, MODEL_TYPES, partnerFacingSummary, scoreModel, type ModelParams } from "@/lib/models";
import { buildProposalContent } from "@/lib/proposal";
import { toBriefData } from "@/lib/brief";
import type { ContractTerms, TemplateType } from "@/lib/contract";
import { moveStage } from "./partners";

const refresh = (partnerId: string) => {
  revalidatePath(`/negotiation/${partnerId}`);
  revalidatePath("/negotiation");
  revalidatePath("/");
};

/** Recomputes scores for every model of a partner and ranks them by overall score. */
async function rerank(partnerId: string) {
  const p = await prisma.partner.findUniqueOrThrow({ where: { id: partnerId }, include: { commercialModels: true } });
  const scored = p.commercialModels
    .map((m) => ({ m, s: scoreModel(m.type, (m.parameters ?? {}) as ModelParams, p.category) }))
    .sort((a, b) => b.s.overall - a.s.overall);
  await prisma.$transaction(scored.map(({ m, s }, i) => prisma.commercialModel.update({ where: { id: m.id }, data: { scores: s, rank: i + 1 } })));
}

export async function addDefaultModels(partnerId: string) {
  const p = await prisma.partner.findUniqueOrThrow({ where: { id: partnerId }, include: { commercialModels: true } });
  const have = new Set(p.commercialModels.map((m) => m.type));
  for (const type of DEFAULT_MODELS[p.category].filter((t) => !have.has(t))) {
    const parameters = MODEL_TYPES[type].defaults;
    await prisma.commercialModel.create({ data: { partnerId, type, label: MODEL_TYPES[type].label, parameters, partnerFacingSummary: partnerFacingSummary(type, parameters) } });
  }
  await rerank(partnerId);
  refresh(partnerId);
}

export async function addModel(partnerId: string, type: CommercialModelType) {
  const parameters = MODEL_TYPES[type].defaults;
  await prisma.commercialModel.create({ data: { partnerId, type, label: MODEL_TYPES[type].label, parameters, partnerFacingSummary: partnerFacingSummary(type, parameters) } });
  await rerank(partnerId);
  refresh(partnerId);
}

export async function saveModel(id: string, input: { label: string; parameters: ModelParams; partnerFacingSummary: string; autoSummary: boolean }) {
  const m = await prisma.commercialModel.findUniqueOrThrow({ where: { id } });
  const params: ModelParams = {};
  for (const [k, v] of Object.entries(input.parameters)) {
    if (v === "" || v === null || v === undefined) continue;
    (params as Record<string, unknown>)[k] = k === "length" ? String(v) : Number(v);
  }
  await prisma.commercialModel.update({
    where: { id },
    data: {
      label: input.label || MODEL_TYPES[m.type].label,
      parameters: params,
      partnerFacingSummary: input.autoSummary ? partnerFacingSummary(m.type, params) : input.partnerFacingSummary,
    },
  });
  await rerank(m.partnerId);
  refresh(m.partnerId);
}

export async function deleteModel(id: string) {
  const m = await prisma.commercialModel.delete({ where: { id } });
  await rerank(m.partnerId);
  refresh(m.partnerId);
}

export async function setSelection(partnerId: string, heroId: string | null, altIds: string[]) {
  await prisma.commercialModel.updateMany({ where: { partnerId }, data: { isHero: false, isAlternative: false } });
  if (heroId) await prisma.commercialModel.update({ where: { id: heroId }, data: { isHero: true } });
  const alts = altIds.filter((a) => a !== heroId).slice(0, 2);
  if (alts.length) await prisma.commercialModel.updateMany({ where: { id: { in: alts } }, data: { isAlternative: true } });
  refresh(partnerId);
}

// ---------- Proposal ----------
export async function createProposal(partnerId: string) {
  const p = await prisma.partner.findUniqueOrThrow({ where: { id: partnerId }, include: { brief: true, commercialModels: true, proposals: true } });
  const hero = p.commercialModels.find((m) => m.isHero);
  if (!hero) throw new Error("Pick a hero option first.");
  const alts = p.commercialModels.filter((m) => m.isAlternative).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  const version = p.proposals.reduce((v, x) => Math.max(v, x.version), 0) + 1;
  const brief = p.brief ? toBriefData(p.brief as unknown as Record<string, unknown>) : null;
  const asOpt = (m: typeof hero) => ({ type: m.type, label: m.label, parameters: (m.parameters ?? {}) as ModelParams, partnerFacingSummary: m.partnerFacingSummary });
  // Snapshot of partner-facing content only, so each version downloads exactly as generated.
  const content = buildProposalContent({ partner: p, brief, hero: asOpt(hero), alternatives: alts.map(asOpt), version });
  const proposal = await prisma.proposal.create({
    data: { partnerId, heroModelId: hero.id, altModelIds: alts.map((a) => a.id), version, files: { content } as unknown as Prisma.InputJsonValue },
  });
  if (["SOURCING", "BRIEFING", "OUTREACH"].includes(p.stage)) await moveStage(partnerId, "NEGOTIATING");
  refresh(partnerId);
  return proposal.id;
}

export async function markProposalSent(id: string, sent: boolean) {
  const pr = await prisma.proposal.update({ where: { id }, data: { sentDate: sent ? new Date() : null } });
  refresh(pr.partnerId);
}

export async function setAcceptedModel(proposalId: string, modelId: string | null) {
  const pr = await prisma.proposal.update({ where: { id: proposalId }, data: { acceptedModelId: modelId } });
  refresh(pr.partnerId);
}

// ---------- Internal economics (never partner-facing) ----------
export async function saveInternalEconomics(partnerId: string, e: { arcRevenuePerMember: number; costPerMember: number; walkAwayPoint: string }) {
  await prisma.partner.update({ where: { id: partnerId }, data: { internalEconomics: e } });
  refresh(partnerId);
}

// ---------- Conversations ----------
export async function saveConversation(partnerId: string, fd: FormData) {
  const id = fd.get("id") ? String(fd.get("id")) : null;
  const data = {
    date: new Date(String(fd.get("date"))),
    type: String(fd.get("type") || "Call"),
    summary: String(fd.get("summary") || ""),
    nextStep: fd.get("nextStep") ? String(fd.get("nextStep")) : null,
  };
  if (id) await prisma.conversation.update({ where: { id }, data });
  else await prisma.conversation.create({ data: { ...data, partnerId } });
  if (data.nextStep) await prisma.partner.update({ where: { id: partnerId }, data: { nextStep: data.nextStep } });
  refresh(partnerId);
  revalidatePath(`/sourcing/${partnerId}`);
}

export async function deleteConversation(id: string) {
  const c = await prisma.conversation.delete({ where: { id } });
  refresh(c.partnerId);
}

export async function markLost(partnerId: string, reason: string) {
  await prisma.partner.update({ where: { id: partnerId }, data: { lostReason: reason || null } });
  await moveStage(partnerId, "LOST");
  refresh(partnerId);
}

// ---------- Contract ----------
export async function saveContract(partnerId: string, input: { id?: string; templateType: TemplateType; terms: ContractTerms }) {
  const data = { templateType: input.templateType, agreedTerms: input.terms };
  const c = input.id
    ? await prisma.contract.update({ where: { id: input.id }, data })
    : await prisma.contract.create({ data: { ...data, partnerId, status: "DRAFT" } });
  refresh(partnerId);
  return c.id;
}

export async function setContractStatus(id: string, status: ContractStatus) {
  const c = await prisma.contract.update({ where: { id }, data: { status } });
  refresh(c.partnerId);
}

export async function deleteContract(id: string) {
  const c = await prisma.contract.delete({ where: { id } });
  refresh(c.partnerId);
}

// ---------- Deal conclusion ----------
export async function concludeDeal(
  partnerId: string,
  input: {
    finalTerms: Record<string, string | number>;
    startDate: string;
    endDate: string;
    renewalDate: string;
    successMetrics: { metric: string; target: number; current: number }[];
    cadence: string;
    nextCheckIn: string;
    heroModelType: CommercialModelType | null;
  },
) {
  const p = await prisma.partner.findUniqueOrThrow({ where: { id: partnerId } });
  const deal = await prisma.deal.create({
    data: {
      partnerId,
      heroModelType: input.heroModelType,
      finalTerms: input.finalTerms,
      startDate: new Date(input.startDate),
      endDate: input.endDate ? new Date(input.endDate) : null,
      renewalDate: input.renewalDate ? new Date(input.renewalDate) : null,
      successMetrics: input.successMetrics.filter((m) => m.metric.trim()),
      checkInSchedule: { cadence: input.cadence, nextCheckIn: input.nextCheckIn ? new Date(input.nextCheckIn).toISOString() : null },
      internalEconomics: p.internalEconomics ?? {},
    },
  });
  // Record which option the partner actually accepted on the latest proposal (feeds analytics).
  const latest = await prisma.proposal.findFirst({ where: { partnerId }, orderBy: { version: "desc" } });
  if (latest && !latest.acceptedModelId && input.heroModelType) {
    const accepted = await prisma.commercialModel.findFirst({ where: { partnerId, type: input.heroModelType } });
    if (accepted) await prisma.proposal.update({ where: { id: latest.id }, data: { acceptedModelId: accepted.id } });
  }
  await moveStage(partnerId, "SIGNED");
  await moveStage(partnerId, "TRACKING");
  refresh(partnerId);
  revalidatePath("/tracking");
  return deal.id;
}
