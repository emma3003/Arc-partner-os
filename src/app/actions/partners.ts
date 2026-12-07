"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import type { PartnerCategory, Stage, PartnerSource, Relationship, OutreachChannel, OutreachOutcome } from "@prisma/client";
import { CATEGORY_KEYS, STAGE_KEYS } from "@/lib/constants";
import { stageEvents } from "@/lib/pipeline";

function refresh(id?: string) {
  revalidatePath("/");
  revalidatePath("/sourcing");
  if (id) revalidatePath(`/sourcing/${id}`);
}

const str = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v.trim() : "";
  return s.length ? s : null;
};

export async function moveStage(partnerId: string, stage: Stage) {
  const p = await prisma.partner.findUniqueOrThrow({ where: { id: partnerId } });
  if (p.stage === stage) return;
  const hist = [...stageEvents(p), { stage, at: new Date().toISOString() }];
  await prisma.partner.update({ where: { id: partnerId }, data: { stage, stageHistory: hist } });
  refresh(partnerId);
}

export async function createPartner(input: {
  name: string;
  category: PartnerCategory;
  subcategory?: string | null;
  website?: string | null;
  location?: string | null;
  fitScore?: number;
  source?: PartnerSource;
  ownerNotes?: string | null;
  suggestedRole?: string | null;
}) {
  if (!input.name.trim()) throw new Error("Name is required");
  if (!CATEGORY_KEYS.includes(input.category)) throw new Error("Invalid category");
  const p = await prisma.partner.create({
    data: {
      name: input.name.trim(),
      category: input.category,
      subcategory: input.subcategory || null,
      website: input.website || null,
      location: input.location || null,
      fitScore: Math.max(0, Math.min(5, input.fitScore ?? 3)),
      source: input.source ?? "MANUAL",
      ownerNotes: input.ownerNotes || null,
      stage: "SOURCING",
      stageHistory: [{ stage: "SOURCING", at: new Date().toISOString() }],
      contacts: input.suggestedRole ? { create: { suggestedRole: input.suggestedRole, isPrimary: true } } : undefined,
    },
  });
  refresh();
  return p.id;
}

export async function createPartnerFromForm(fd: FormData) {
  return createPartner({
    name: String(fd.get("name") ?? ""),
    category: fd.get("category") as PartnerCategory,
    subcategory: str(fd.get("subcategory")),
    website: str(fd.get("website")),
    location: str(fd.get("location")),
    fitScore: Number(fd.get("fitScore") ?? 3),
    ownerNotes: str(fd.get("ownerNotes")),
    suggestedRole: str(fd.get("suggestedRole")),
  });
}

export async function updatePartner(id: string, fd: FormData) {
  const stage = fd.get("stage") as Stage | null;
  const current = await prisma.partner.findUniqueOrThrow({ where: { id } });
  const close = str(fd.get("expectedCloseDate"));
  const data = {
    name: String(fd.get("name") ?? current.name).trim() || current.name,
    category: (fd.get("category") as PartnerCategory) ?? current.category,
    subcategory: str(fd.get("subcategory")),
    website: str(fd.get("website")),
    location: str(fd.get("location")),
    fitScore: Math.max(0, Math.min(5, Number(fd.get("fitScore") ?? current.fitScore))),
    priorityRank: str(fd.get("priorityRank")) ? Number(fd.get("priorityRank")) : null,
    expectedCloseDate: close ? new Date(close) : null,
    ownerNotes: str(fd.get("ownerNotes")),
    dataIntegration: str(fd.get("dataIntegration")),
    nextStep: str(fd.get("nextStep")),
    lostReason: str(fd.get("lostReason")),
    linkedPartnerIds: fd.getAll("linkedPartnerIds").map(String).filter(Boolean),
  };
  await prisma.partner.update({ where: { id }, data });
  // Keep package links two-way.
  const added = data.linkedPartnerIds.filter((x) => !current.linkedPartnerIds.includes(x));
  const removed = current.linkedPartnerIds.filter((x) => !data.linkedPartnerIds.includes(x));
  for (const other of await prisma.partner.findMany({ where: { id: { in: [...added, ...removed] } } })) {
    const set = new Set(other.linkedPartnerIds);
    if (added.includes(other.id)) set.add(id);
    else set.delete(id);
    await prisma.partner.update({ where: { id: other.id }, data: { linkedPartnerIds: [...set] } });
  }
  if (stage && STAGE_KEYS.includes(stage) && stage !== current.stage) await moveStage(id, stage);
  refresh(id);
}

export async function deletePartner(id: string) {
  await prisma.partner.delete({ where: { id } });
  for (const other of await prisma.partner.findMany({ where: { linkedPartnerIds: { has: id } } })) {
    await prisma.partner.update({ where: { id: other.id }, data: { linkedPartnerIds: other.linkedPartnerIds.filter((x) => x !== id) } });
  }
  refresh();
}

export async function importPartnersCSV(rows: Record<string, string>[]) {
  let created = 0;
  const skipped: string[] = [];
  for (const r of rows) {
    const name = (r.name ?? "").trim();
    const cat = (r.category ?? "").trim().toUpperCase().replace(/[^A-Z]+/g, "_") as PartnerCategory;
    if (!name || !CATEGORY_KEYS.includes(cat)) {
      skipped.push(name || "(blank row)");
      continue;
    }
    await createPartner({
      name,
      category: cat,
      subcategory: r.subcategory || null,
      website: r.website || null,
      location: r.location || r.area || null,
      fitScore: r.fitScore ? Number(r.fitScore) : 3,
      ownerNotes: r.notes || null,
      suggestedRole: r.suggestedRole || null,
    });
    created++;
  }
  refresh();
  return { created, skipped };
}

// ---------- Contacts ----------
export async function saveContact(partnerId: string, fd: FormData) {
  const id = str(fd.get("id"));
  const isPrimary = fd.get("isPrimary") === "on";
  const data = {
    name: str(fd.get("name")),
    role: str(fd.get("role")),
    suggestedRole: str(fd.get("suggestedRole")),
    email: str(fd.get("email")),
    phone: str(fd.get("phone")),
    linkedinUrl: str(fd.get("linkedinUrl")),
    relationship: (fd.get("relationship") as Relationship) ?? "COLD",
    notes: str(fd.get("notes")),
    toVerify: fd.get("toVerify") === "on",
    isPrimary,
  };
  if (isPrimary) await prisma.contact.updateMany({ where: { partnerId }, data: { isPrimary: false } });
  if (id) await prisma.contact.update({ where: { id }, data });
  else await prisma.contact.create({ data: { ...data, partnerId } });
  refresh(partnerId);
}

/** UK GDPR: hard-deletes the contact. Outreach rows keep their history but lose the link. */
export async function deleteContact(id: string) {
  const c = await prisma.contact.delete({ where: { id } });
  refresh(c.partnerId);
}

// ---------- Outreach ----------
export async function saveOutreach(partnerId: string, fd: FormData) {
  const id = str(fd.get("id"));
  const follow = str(fd.get("followUpDate"));
  const data = {
    contactId: str(fd.get("contactId")),
    channel: fd.get("channel") as OutreachChannel,
    date: new Date(String(fd.get("date") || new Date().toISOString())),
    messageText: str(fd.get("messageText")),
    outcome: (fd.get("outcome") as OutreachOutcome) ?? "NO_REPLY",
    followUpDate: follow ? new Date(follow) : null,
  };
  if (id) await prisma.outreach.update({ where: { id }, data });
  else {
    await prisma.outreach.create({ data: { ...data, partnerId } });
    const p = await prisma.partner.findUniqueOrThrow({ where: { id: partnerId } });
    if (p.stage === "SOURCING" || p.stage === "BRIEFING") await moveStage(partnerId, "OUTREACH");
  }
  refresh(partnerId);
}

export async function deleteOutreach(id: string) {
  const o = await prisma.outreach.delete({ where: { id } });
  refresh(o.partnerId);
}
