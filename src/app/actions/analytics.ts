"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

/** CSV columns: date, signups, revenue, channel. A channel matching a partner name is linked to that partner. */
export async function importMembershipCSV(rows: Record<string, string>[], replace: boolean) {
  const partners = await prisma.partner.findMany({ select: { id: true, name: true } });
  const data = [];
  let skipped = 0;
  for (const r of rows) {
    const date = new Date(r.date);
    const signups = Number(r.signups);
    if (isNaN(date.getTime()) || isNaN(signups)) {
      skipped++;
      continue;
    }
    const channel = (r.channel ?? "").trim() || "Unattributed";
    const partner = partners.find((p) => p.name.toLowerCase() === channel.toLowerCase());
    data.push({ date, signups, revenue: Number(r.revenue || 0), channel, partnerId: partner?.id ?? null, source: "CSV" as const });
  }
  if (replace) await prisma.membershipMetric.deleteMany({ where: { source: "CSV" } });
  await prisma.membershipMetric.createMany({ data });
  revalidatePath("/analytics");
  return { created: data.length, skipped, linked: data.filter((d) => d.partnerId).length };
}
