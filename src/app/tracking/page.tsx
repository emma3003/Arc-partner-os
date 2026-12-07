import Link from "next/link";
import { prisma } from "@/lib/db";
import { CategoryTag, PageHeader, StageBadge, Stat } from "@/components/ui";
import { MetricBar } from "@/components/MetricBar";
import { dealHealth, LIVE_FILTER } from "@/lib/deals";
import { fmtDate } from "@/lib/format";
import { SnapshotCsvImport } from "./SnapshotCsvImport";

export default async function TrackingPage() {
  const deals = await prisma.deal.findMany({ where: LIVE_FILTER, include: { partner: true, snapshots: true }, orderBy: { startDate: "desc" } });
  const rows = deals.map((d) => ({ d, h: dealHealth(d) }));
  const overdue = rows.filter((r) => r.h.checkInOverdue);
  const behind = rows.filter((r) => r.h.behindCount > 0);
  const renewing = rows.filter((r) => r.h.daysToRenewal !== null && r.h.daysToRenewal <= 60);
  return (
    <div className="space-y-6">
      <PageHeader title="Tracking" subtitle="Live partners: agreed terms, success metrics against target, renewal timeline and check-ins.">
        <SnapshotCsvImport />
        <a href="/api/export/snapshots" className="btn-ghost">
          Export snapshots
        </a>
      </PageHeader>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Live partners" value={rows.length} />
        <Stat label="Check-ins overdue" value={overdue.length} hint={overdue.map((r) => r.d.partner.name).join(", ") || "None"} />
        <Stat label="Metrics behind target" value={behind.reduce((s, r) => s + r.h.behindCount, 0)} hint={`across ${behind.length} partners`} />
        <Stat label="Renewals in 60 days" value={renewing.length} hint={renewing.map((r) => r.d.partner.name).join(", ") || "None"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {rows.map(({ d, h }) => (
          <Link key={d.id} href={`/tracking/${d.id}`} className="card block space-y-4 transition-colors hover:border-accent/40">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-lg font-medium text-ink">{d.partner.name}</div>
                <CategoryTag category={d.partner.category} small />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <StageBadge stage={d.partner.stage} />
                {h.checkInOverdue && <span className="chip-alert">Check-in overdue</span>}
              </div>
            </div>
            <div className="space-y-3">
              {h.metrics.map((m) => (
                <MetricBar key={m.metric} m={m} />
              ))}
              {!h.metrics.length && <p className="text-sm text-muted">No success metrics yet.</p>}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
              <span>Started {fmtDate(d.startDate)}</span>
              <span>
                Renewal {fmtDate(d.renewalDate)}
                {h.daysToRenewal !== null && ` (${h.daysToRenewal >= 0 ? `in ${h.daysToRenewal} days` : `${-h.daysToRenewal} days ago`})`}
              </span>
              <span className={h.checkInOverdue ? "font-medium text-bad" : ""}>Next check-in {fmtDate(h.nextCheckIn)}</span>
            </div>
          </Link>
        ))}
        {!rows.length && <p className="text-sm text-muted">No live partners yet. Conclude a deal in Negotiation to start tracking it.</p>}
      </div>
      <p className="text-xs text-muted">The dark tick on each bar marks where the metric should be by now, assuming steady progress to the renewal date. Behind = below 80% of that.</p>
    </div>
  );
}
