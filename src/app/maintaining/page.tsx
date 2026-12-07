import Link from "next/link";
import { prisma } from "@/lib/db";
import { CategoryTag, PageHeader, StageBadge } from "@/components/ui";
import { MetricBar } from "@/components/MetricBar";
import { dealHealth, improvementIdeas, LIVE_FILTER, type Improvement } from "@/lib/deals";
import { RELATIONSHIPS } from "@/lib/constants";
import { fmtDate } from "@/lib/format";
import { HighlightsEditor, ImprovementPanel, RenewEnd } from "./MaintainPanels";

export default async function MaintainingPage() {
  const deals = await prisma.deal.findMany({
    where: LIVE_FILTER,
    include: { partner: { include: { contacts: true } } },
    orderBy: { renewalDate: "asc" },
  });
  const rows = deals.map((d) => ({ d, h: dealHealth(d) }));
  const good = rows.filter((r) => r.h.status !== "weak");
  const weak = rows.filter((r) => r.h.status === "weak");

  return (
    <div className="space-y-8">
      <PageHeader title="Maintaining" subtitle="Keep strong partners growing and fix (or end) the ones that aren't working. Partner updates never include internal economics." />

      <section className="space-y-4">
        <h2 className="text-xl">
          Strong and on track <span className="text-sm font-normal text-muted">· {good.length}</span>
        </h2>
        {good.map(({ d, h }) => {
          const toWin = d.partner.contacts.filter((c) => c.relationship !== "PERSONAL");
          return (
            <div key={d.id} className="card space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/tracking/${d.id}`} className="text-lg font-bold hover:text-accent">
                      {d.partner.name}
                    </Link>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${h.status === "strong" ? "bg-[#DDE8E2] text-ok" : "bg-panel text-ink"}`}>
                      {h.status === "strong" ? "Strong" : "On track"}
                    </span>
                    <StageBadge stage={d.partner.stage} />
                  </div>
                  <div className="mt-1">
                    <CategoryTag category={d.partner.category} />
                  </div>
                </div>
                <div className="text-right text-sm">
                  <div className="label mb-0">Renewal</div>
                  <div className={h.daysToRenewal !== null && h.daysToRenewal <= 45 ? "font-bold text-accent" : "text-ink"}>
                    {fmtDate(d.renewalDate)}
                    {h.daysToRenewal !== null && <span className="ml-1 text-xs font-normal text-muted">({h.daysToRenewal >= 0 ? `${h.daysToRenewal} days` : "overdue"})</span>}
                  </div>
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  {h.metrics.map((m) => (
                    <MetricBar key={m.metric} m={m} />
                  ))}
                  <div>
                    <div className="label">Who to win over before renewal</div>
                    {toWin.length ? (
                      <ul className="space-y-1 text-sm">
                        {toWin.map((c) => (
                          <li key={c.id}>
                            <b className="text-ink">{c.name ?? c.role ?? c.suggestedRole ?? "Unnamed contact"}</b>
                            {c.name ? c.role && <span className="text-muted"> · {c.role}</span> : <span className="text-muted"> · name to find</span>}
                            <span className="ml-2 rounded-full bg-panel px-2 py-0.5 text-[11px]">{RELATIONSHIPS[c.relationship]}</span>
                            {c.toVerify && <span className="ml-1 text-[11px] text-muted">to verify</span>}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted">
                        No contacts yet. <Link href={`/sourcing/${d.partnerId}`} className="text-accent underline">Add the decision-maker</Link>.
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-3">
                  <HighlightsEditor dealId={d.id} highlights={(d.highlights ?? []) as string[]} />
                  <div className="flex flex-wrap gap-2">
                    <a className="btn-primary" href={`/api/deals/${d.id}/update/pdf`}>
                      Partner update (PDF)
                    </a>
                    <a className="btn-secondary" href={`/api/deals/${d.id}/update/pptx`}>
                      Partner update (slides)
                    </a>
                  </div>
                  <RenewEnd dealId={d.id} />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl">
          Needs attention <span className="text-sm font-normal text-muted">· {weak.length}</span>
        </h2>
        {weak.length === 0 && <p className="text-sm text-muted">No weak partnerships right now.</p>}
        {weak.map(({ d, h }) => {
          const log = (d.improvementLog ?? []) as Improvement[];
          const off = h.metrics.filter((m) => m.behind);
          const recommendEnd = log.length >= 2;
          return (
            <div key={d.id} className="card space-y-4 border-bad/40">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/tracking/${d.id}`} className="text-lg font-bold hover:text-accent">
                      {d.partner.name}
                    </Link>
                    <span className="rounded-full bg-[#F3E2DE] px-2 py-0.5 text-[11px] font-medium text-bad">Weak</span>
                  </div>
                  <div className="mt-1">
                    <CategoryTag category={d.partner.category} />
                  </div>
                </div>
                <div className="text-right text-sm">
                  <div className="label mb-0">Renewal</div>
                  <div className="text-ink">
                    {fmtDate(d.renewalDate)} {h.daysToRenewal !== null && <span className="text-xs text-muted">({h.daysToRenewal} days)</span>}
                  </div>
                </div>
              </div>

              {recommendEnd && (
                <div className="rounded-xl border border-bad/40 bg-[#F3E2DE]/50 p-4 text-sm">
                  <b className="text-bad">Recommendation: end this partnership at renewal.</b>
                  <p className="mt-1 text-body">
                    {log.length} improvements have been tried and the deal is still at {Math.round(h.score * 100)}% of where it should be by now
                    {off.length ? ` (${off.map((m) => m.metric.toLowerCase()).join(", ")} behind)` : ""}. Thank them warmly, share what was learned and leave the door open.
                  </p>
                </div>
              )}

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <div className="label">What's off track</div>
                  {h.metrics.map((m) => (
                    <MetricBar key={m.metric} m={m} />
                  ))}
                  {!recommendEnd && off.length > 0 && (
                    <div>
                      <div className="label">Suggested improvements</div>
                      <ul className="list-disc space-y-1 pl-5 text-sm">
                        {[...new Set(off.flatMap((m) => improvementIdeas(m.metric, d.partner.category)))].slice(0, 5).map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <div className="space-y-3">
                  <ImprovementPanel dealId={d.id} log={log} />
                  <RenewEnd dealId={d.id} endFirst={recommendEnd} />
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
