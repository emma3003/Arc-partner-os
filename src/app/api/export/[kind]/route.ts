import { prisma } from "@/lib/db";
import { CATEGORIES, CHANNELS, RELATIONSHIPS, STAGES } from "@/lib/constants";

export const runtime = "nodejs";

/** CSV export. Internal economics are deliberately left out so an export is safe to share inside Arc. */
const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : Array.isArray(v) ? v.join("; ") : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCSV = (header: string[], rows: unknown[][]) => [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  let csv: string;
  if (kind === "partners") {
    const ps = await prisma.partner.findMany({ orderBy: { name: "asc" } });
    csv = toCSV(
      ["name", "type", "subcategory", "stage", "fitScore", "priorityRank", "location", "website", "nextStep", "expectedCloseDate", "lostReason", "dataIntegration", "notes", "createdAt"],
      ps.map((p) => [p.name, CATEGORIES[p.category].label, p.subcategory, STAGES[p.stage].label, p.fitScore.toFixed(1), p.priorityRank, p.location, p.website, p.nextStep, p.expectedCloseDate, p.lostReason, p.dataIntegration, p.ownerNotes, p.createdAt]),
    );
  } else if (kind === "contacts") {
    const cs = await prisma.contact.findMany({ include: { partner: { select: { name: true } } }, orderBy: [{ partner: { name: "asc" } }] });
    csv = toCSV(
      ["partner", "name", "role", "suggestedRole", "email", "phone", "linkedinUrl", "primary", "relationship", "toVerify", "notes"],
      cs.map((c) => [c.partner.name, c.name, c.role, c.suggestedRole, c.email, c.phone, c.linkedinUrl, c.isPrimary ? "yes" : "no", RELATIONSHIPS[c.relationship], c.toVerify ? "yes" : "no", c.notes]),
    );
  } else if (kind === "snapshots") {
    const ss = await prisma.performanceSnapshot.findMany({ include: { deal: { include: { partner: { select: { name: true } } } } }, orderBy: [{ date: "asc" }] });
    csv = toCSV(
      ["partner", "date", "membersAcquired", "codeRedemptions", "revenue", "eventsHeld", "notes"],
      ss.map((s) => [s.deal.partner.name, s.date, s.membersAcquired, s.codeRedemptions, s.revenue, s.eventsHeld, s.notes]),
    );
  } else if (kind === "outreach") {
    const os = await prisma.outreach.findMany({ include: { partner: { select: { name: true } } }, orderBy: { date: "asc" } });
    csv = toCSV(["partner", "date", "channel", "outcome", "followUpDate", "message"], os.map((o) => [o.partner.name, o.date, CHANNELS[o.channel], o.outcome, o.followUpDate, o.messageText]));
  } else return new Response("Unknown export", { status: 404 });
  const date = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="arc-${kind}-${date}.csv"` } });
}
