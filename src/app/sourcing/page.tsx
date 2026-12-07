import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { SourcingTable, type Row } from "./SourcingTable";
import { CsvImport } from "./CsvImport";

export default async function SourcingPage() {
  const partners = await prisma.partner.findMany({
    include: {
      contacts: { where: { isPrimary: true }, take: 1 },
      outreach: { orderBy: { date: "desc" }, take: 1 },
      conversations: { orderBy: { date: "desc" }, take: 1 },
    },
  });
  const rows: Row[] = partners.map((p) => {
    const last = [p.outreach[0]?.date, p.conversations[0]?.date].filter(Boolean).sort((a, b) => b!.getTime() - a!.getTime())[0];
    const c = p.contacts[0];
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      location: p.location ?? "",
      fitScore: p.fitScore,
      priorityRank: p.priorityRank,
      stage: p.stage,
      source: p.source,
      contact: c ? (c.name ? `${c.name}${c.toVerify ? " (to verify)" : ""}` : `Find: ${c.suggestedRole ?? "contact"}`) : "",
      contactKnown: Boolean(c?.name),
      lastActivity: last ? last.toISOString() : null,
      lastOutcome: p.outreach[0]?.outcome ?? null,
      nextStep: p.nextStep ?? "",
    };
  });
  return (
    <div>
      <PageHeader title="Sourcing" subtitle="Every partner in one place. Filter, sort, and open a partner to manage contacts and outreach.">
        <CsvImport />
        <a href="/api/export/partners" className="btn-ghost">
          Export partners
        </a>
        <a href="/api/export/contacts" className="btn-ghost">
          Export contacts
        </a>
        <Link href="/sourcing/new" className="btn-primary">
          Add partner
        </Link>
      </PageHeader>
      <SourcingTable rows={rows} />
    </div>
  );
}
