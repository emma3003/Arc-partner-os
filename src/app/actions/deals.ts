"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { cadenceDays, type CheckInSchedule, type Improvement, type Metric } from "@/lib/deals";
import { moveStage } from "./partners";

function refresh(dealId?: string) {
  revalidatePath("/tracking");
  revalidatePath("/maintaining");
  revalidatePath("/analytics");
  revalidatePath("/");
  if (dealId) revalidatePath(`/tracking/${dealId}`);
}

/** Metrics named like a snapshot field are kept equal to the running total of snapshots. */
async function syncMetricsFromSnapshots(dealId: string) {
  const deal = await prisma.deal.findUniqueOrThrow({ where: { id: dealId }, include: { snapshots: true } });
  const sum = (k: "membersAcquired" | "codeRedemptions" | "eventsHeld") => deal.snapshots.reduce((s, x) => s + x[k], 0);
  const metrics = ((deal.successMetrics ?? []) as Metric[]).map((m) => {
    const n = m.metric.toLowerCase();
    if (n.includes("member") && n.includes("acquired")) return { ...m, current: sum("membersAcquired") };
    if (n.includes("redemption")) return { ...m, current: sum("codeRedemptions") };
    if (n.includes("event")) return { ...m, current: sum("eventsHeld") };
    return m;
  });
  await prisma.deal.update({ where: { id: dealId }, data: { successMetrics: metrics } });
}

export async function addSnapshot(dealId: string, fd: FormData) {
  await prisma.performanceSnapshot.create({
    data: {
      dealId,
      date: new Date(String(fd.get("date"))),
      membersAcquired: Number(fd.get("membersAcquired") || 0),
      codeRedemptions: Number(fd.get("codeRedemptions") || 0),
      revenue: Number(fd.get("revenue") || 0),
      eventsHeld: Number(fd.get("eventsHeld") || 0),
      notes: fd.get("notes") ? String(fd.get("notes")) : null,
    },
  });
  await syncMetricsFromSnapshots(dealId);
  refresh(dealId);
}

export async function deleteSnapshot(id: string) {
  const s = await prisma.performanceSnapshot.delete({ where: { id } });
  await syncMetricsFromSnapshots(s.dealId);
  refresh(s.dealId);
}

/** CSV columns: partner, date, membersAcquired, codeRedemptions, revenue, eventsHeld, notes. */
export async function importSnapshotsCSV(rows: Record<string, string>[]) {
  const deals = await prisma.deal.findMany({ include: { partner: true }, orderBy: { startDate: "desc" } });
  let created = 0;
  const skipped: string[] = [];
  const touched = new Set<string>();
  for (const r of rows) {
    const name = (r.partner ?? "").trim().toLowerCase();
    const deal = deals.find((d) => d.partner.name.toLowerCase() === name);
    const date = new Date(r.date);
    if (!deal || isNaN(date.getTime())) {
      skipped.push(r.partner || "(blank)");
      continue;
    }
    await prisma.performanceSnapshot.create({
      data: {
        dealId: deal.id,
        date,
        membersAcquired: Number(r.membersAcquired || 0),
        codeRedemptions: Number(r.codeRedemptions || 0),
        revenue: Number(r.revenue || 0),
        eventsHeld: Number(r.eventsHeld || 0),
        notes: r.notes || null,
      },
    });
    touched.add(deal.id);
    created++;
  }
  for (const id of touched) await syncMetricsFromSnapshots(id);
  refresh();
  return { created, skipped };
}

export async function saveMetrics(dealId: string, metrics: Metric[]) {
  await prisma.deal.update({ where: { id: dealId }, data: { successMetrics: metrics.filter((m) => m.metric.trim()) } });
  refresh(dealId);
}

/** Records a check-in today and schedules the next one from the cadence. */
export async function logCheckIn(dealId: string, note: string) {
  const d = await prisma.deal.findUniqueOrThrow({ where: { id: dealId } });
  const sched = (d.checkInSchedule ?? {}) as CheckInSchedule;
  const next = new Date(Date.now() + cadenceDays(sched.cadence) * 86400000);
  await prisma.deal.update({ where: { id: dealId }, data: { lastCheckIn: new Date(), checkInSchedule: { ...sched, nextCheckIn: next.toISOString() } } });
  if (note.trim()) await prisma.conversation.create({ data: { partnerId: d.partnerId, date: new Date(), type: "Check-in", summary: note } });
  refresh(dealId);
}

export async function setCheckInSchedule(dealId: string, cadence: string, nextCheckIn: string) {
  await prisma.deal.update({ where: { id: dealId }, data: { checkInSchedule: { cadence, nextCheckIn: nextCheckIn ? new Date(nextCheckIn).toISOString() : null } } });
  refresh(dealId);
}

export async function addImprovement(dealId: string, action: string, result: string) {
  const d = await prisma.deal.findUniqueOrThrow({ where: { id: dealId } });
  const log = [...((d.improvementLog ?? []) as Improvement[]), { date: new Date().toISOString(), action, result }];
  await prisma.deal.update({ where: { id: dealId }, data: { improvementLog: log } });
  refresh(dealId);
}

export async function updateImprovementResult(dealId: string, index: number, result: string) {
  const d = await prisma.deal.findUniqueOrThrow({ where: { id: dealId } });
  const log = [...((d.improvementLog ?? []) as Improvement[])];
  if (log[index]) log[index] = { ...log[index], result };
  await prisma.deal.update({ where: { id: dealId }, data: { improvementLog: log } });
  refresh(dealId);
}

export async function saveHighlights(dealId: string, highlights: string[]) {
  await prisma.deal.update({ where: { id: dealId }, data: { highlights: highlights.filter((h) => h.trim()) } });
  refresh(dealId);
}

export async function renewDeal(dealId: string, months: number) {
  const d = await prisma.deal.findUniqueOrThrow({ where: { id: dealId } });
  const from = d.renewalDate && d.renewalDate > new Date() ? d.renewalDate : new Date();
  const renewal = new Date(from);
  renewal.setMonth(renewal.getMonth() + months);
  await prisma.deal.update({ where: { id: dealId }, data: { renewalDate: renewal } });
  await moveStage(d.partnerId, "RENEWED");
  await moveStage(d.partnerId, "MAINTAINING");
  refresh(dealId);
}

export async function endPartnership(dealId: string, reason: string) {
  const d = await prisma.deal.findUniqueOrThrow({ where: { id: dealId } });
  await prisma.deal.update({ where: { id: dealId }, data: { endDate: new Date() } });
  const p = await prisma.partner.findUniqueOrThrow({ where: { id: d.partnerId } });
  const note = `Ended ${new Date().toLocaleDateString("en-GB")}: ${reason}`;
  await prisma.partner.update({ where: { id: d.partnerId }, data: { ownerNotes: p.ownerNotes ? `${p.ownerNotes}\n${note}` : note } });
  await moveStage(d.partnerId, "ENDED");
  refresh(dealId);
}

export async function moveToMaintaining(dealId: string) {
  const d = await prisma.deal.findUniqueOrThrow({ where: { id: dealId } });
  await moveStage(d.partnerId, "MAINTAINING");
  refresh(dealId);
}

