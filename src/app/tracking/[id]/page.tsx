import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CategoryTag, StageBadge } from "@/components/ui";
import { MetricBar } from "@/components/MetricBar";
import { dealHealth, type CheckInSchedule, type Metric } from "@/lib/deals";
import { fmtDate, fmtGBP } from "@/lib/format";
import { MetricsEditor, CheckInPanel, SnapshotPanel } from "./DealPanels";
import { SnapshotChart } from "./SnapshotChart";

const TERM_LABELS: Record<string, string> = {
  summary: "Summary",
  model: "Model",
  memberPrice: "Member price (£/yr)",
  discountPct: "Member discount (%)",
  revSharePct: "Revenue share to partner (%)",
  feePerMember: "Fee per member (£)",
  seatPrice: "Seat price (£)",
  minimumVolume: "Minimum / target volume",
  length: "Length",
  exclusivity: "Exclusivity",
  cancellation: "Cancellation",
};

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await prisma.deal.findUnique({ where: { id }, include: { partner: true, snapshots: { orderBy: { date: "asc" } } } });
  if (!d) notFound();
  const h = dealHealth(d);
  const terms = Object.entries((d.finalTerms ?? {}) as Record<string, string | number>).filter(([, v]) => v !== "" && v !== null);
  const sched = (d.checkInSchedule ?? {}) as CheckInSchedule;
  const totals = d.snapshots.reduce((t, s) => ({ members: t.members + s.membersAcquired, revenue: t.revenue + s.revenue }), { members: 0, revenue: 0 });
  const start = new Date(d.startDate).getTime();
  const renewal = d.renewalDate ? new Date(d.renewalDate).getTime() : null;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/tracking" className="text-sm text-muted hover:text-accent">
          ← Tracking
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-4xl md:text-5xl">{d.partner.name}</h1>
          <StageBadge stage={d.partner.stage} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
          <CategoryTag category={d.partner.category} />
          <Link href={`/negotiation/${d.partnerId}`} className="text-accent underline">
            Negotiation
          </Link>
          <Link href="/maintaining" className="text-accent underline">
            Maintaining
          </Link>
          <Link href={`/launch-kit?deal=${d.id}`} className="text-accent underline">
            Launch kit
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg">Success metrics</h2>
            {h.metrics.map((m) => (
              <MetricBar key={m.metric} m={m} />
            ))}
            <MetricsEditor dealId={d.id} metrics={(d.successMetrics ?? []) as Metric[]} />
          </div>
          <div className="card">
            <h2 className="mb-1 text-lg">Members acquired per snapshot</h2>
            <p className="mb-3 text-xs text-muted">
              {totals.members} members and {fmtGBP(totals.revenue)} revenue across {d.snapshots.length} snapshots.
            </p>
            <SnapshotChart data={d.snapshots.map((s) => ({ date: s.date.toISOString(), members: s.membersAcquired, redemptions: s.codeRedemptions }))} />
          </div>
          <SnapshotPanel
            dealId={d.id}
            snapshots={d.snapshots.map((s) => ({ id: s.id, date: s.date.toISOString(), membersAcquired: s.membersAcquired, codeRedemptions: s.codeRedemptions, revenue: s.revenue, eventsHeld: s.eventsHeld, notes: s.notes }))}
          />
        </div>
        <div className="space-y-6">
          <div className="card">
            <h2 className="mb-3 text-lg">Agreed terms</h2>
            <dl className="space-y-2 text-sm">
              {terms.map(([k, v]) => (
                <div key={k}>
                  <dt className="label mb-0">{TERM_LABELS[k] ?? k}</dt>
                  <dd className="text-ink">{String(v)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="card">
            <h2 className="mb-3 text-lg">Timeline to renewal</h2>
            {renewal ? (
              <>
                <div className="relative h-2 rounded-full bg-panel">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${h.elapsed * 100}%` }} />
                </div>
                <div className="mt-2 flex justify-between text-xs text-muted">
                  <span>{fmtDate(d.startDate)}</span>
                  <span className={h.daysToRenewal !== null && h.daysToRenewal <= 30 ? "font-medium text-bad" : ""}>
                    {fmtDate(d.renewalDate)} · {h.daysToRenewal !== null && (h.daysToRenewal >= 0 ? `${h.daysToRenewal} days left` : "overdue")}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">No renewal date set.</p>
            )}
          </div>
          <CheckInPanel
            dealId={d.id}
            cadence={sched.cadence ?? "monthly"}
            nextCheckIn={sched.nextCheckIn ?? null}
            lastCheckIn={d.lastCheckIn?.toISOString() ?? null}
            overdue={h.checkInOverdue}
          />
        </div>
      </div>
    </div>
  );
}
