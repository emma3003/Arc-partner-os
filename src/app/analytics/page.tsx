import { prisma } from "@/lib/db";
import { CategoryTag, PageHeader } from "@/components/ui";
import { CATEGORIES, STAGES } from "@/lib/constants";
import { computeAnalytics, membershipSeries, MIN_N, timingSuggestions } from "@/lib/analytics";
import { fmtDate, fmtGBP } from "@/lib/format";
import { CategoryRateChart, HeroWinChart, MembershipChart, MonthRateChart } from "./Charts";
import { MembershipCsvImport } from "./MembershipCsvImport";

const Card = ({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) => (
  <div className="card">
    <h2 className="text-lg">{title}</h2>
    {sub && <p className="mb-3 text-xs text-muted">{sub}</p>}
    {children}
  </div>
);
const Thin = ({ n }: { n: number }) => <p className="text-sm text-muted">Not enough data yet ({n} data points; need {MIN_N}).</p>;

export default async function AnalyticsPage() {
  const [partners, outreach, metrics, deals] = await Promise.all([
    prisma.partner.findMany({ include: { outreach: true, conversations: true, commercialModels: true } }),
    prisma.outreach.findMany({ include: { partner: { select: { category: true } } } }),
    prisma.membershipMetric.findMany({ orderBy: { date: "asc" } }),
    prisma.deal.findMany({ include: { partner: { select: { name: true } } }, orderBy: { startDate: "asc" } }),
  ]);
  const a = computeAnalytics(partners);
  const timing = timingSuggestions(partners, outreach);
  const mem = membershipSeries(metrics);
  const months = new Set(mem.series.map((s) => s.month));
  const launchMap = new Map<string, string[]>();
  for (const d of deals) {
    const m = `${d.startDate.getFullYear()}-${String(d.startDate.getMonth() + 1).padStart(2, "0")}`;
    if (months.has(m)) launchMap.set(m, [...(launchMap.get(m) ?? []), d.partner.name.replace(/\s*\(sample\)$/, "")]);
  }
  const launches = [...launchMap].map(([month, names]) => ({ month, name: names.join(", ") }));

  return (
    <div className="space-y-8">
      <PageHeader title="Analytics" subtitle={`What's working, from ${a.wonCount} signed and ${a.lostCount} lost partners plus all outreach. Insights with fewer than ${MIN_N} data points are hidden.`} />

      <section>
        <h2 className="mb-3 text-xl">Insights</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {a.insights.map((i) => (
            <div key={i.title} className="card">
              <div className="font-bold text-ink">{i.title}</div>
              <p className="mt-1 text-sm">{i.body}</p>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-2 text-xs text-muted">
                <span>{i.numbers}</span>
                <span>n = {i.n}</span>
              </div>
            </div>
          ))}
        </div>
        {a.hiddenInsights > 0 && <p className="mt-2 text-xs text-muted">{a.hiddenInsights} more insights hidden until there's enough data.</p>}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Response rate by category" sub="Partners who replied (including declines) out of partners contacted.">
          {a.byCategory.length ? <CategoryRateChart data={a.byCategory.map((r) => ({ ...r, color: CATEGORIES[r.category].color, text: `${r.rate}% · ${r.yes} of ${r.n}` }))} /> : <Thin n={0} />}
        </Card>
        <Card title="Response rate by month" sub="Messages that got a reply, by month sent.">
          {a.byMonth.length ? <MonthRateChart data={a.byMonth} /> : <Thin n={0} />}
        </Card>
        <Card title="Win rate by hero model" sub="Signed out of decided deals (signed or lost), by the model that led the proposal.">
          {a.winByHero.length ? <HeroWinChart data={a.winByHero.map((r) => ({ ...r, text: `${r.rate}% · ${r.yes} of ${r.n}` }))} /> : <Thin n={0} />}
          {a.winByHero.some((r) => r.n < MIN_N) && <p className="mt-2 text-xs text-muted">Models with fewer than {MIN_N} decided deals are early signals only.</p>}
        </Card>
        <Card title="Conversations to close" sub={`Average conversations before signing. Overall: ${a.convOverall}.`}>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line/60">
              {a.convToClose.map((r) => (
                <tr key={r.category}>
                  <td className="py-2">
                    <CategoryTag category={r.category} />
                  </td>
                  <td className="py-2 text-right font-bold tabular-nums text-ink">{r.avg}</td>
                  <td className="py-2 pl-3 text-right text-xs text-muted">n = {r.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Where deals drop off" sub="The stage each lost partner reached before it was lost.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead className="border-b border-line">
                <tr>
                  <th className="th">Type</th>
                  {a.dropStages.map((s) => (
                    <th key={s} className="th text-right">
                      {STAGES[s].label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {a.dropoff.map((r) => (
                  <tr key={r.category}>
                    <td className="td">
                      <CategoryTag category={r.category} />
                    </td>
                    {a.dropStages.map((s) => (
                      <td key={s} className={`td text-right tabular-nums ${r.counts[s] ? "font-bold text-ink" : "text-muted"}`}>
                        {r.counts[s] || "·"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Time to close" sub="Weeks from first contact to signed. Uses your history once a type has 2+ closed deals; otherwise the starting assumption.">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line/60">
              {a.timeToClose.map((r) => (
                <tr key={r.category}>
                  <td className="py-2">
                    <CategoryTag category={r.category} />
                  </td>
                  <td className="py-2 text-right font-bold tabular-nums text-ink">{r.weeks} wks</td>
                  <td className="py-2 pl-3 text-right text-xs text-muted">{r.basis === "history" ? `history, n = ${r.n}` : "assumption"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <section>
        <h2 className="mb-1 text-xl">When to reach out</h2>
        <p className="mb-3 text-sm text-muted">Start dates work back from each seasonal window by the time a type usually takes to close, plus two weeks to set up the launch.</p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {timing.map((t) => (
            <div key={t.category} className="card space-y-2">
              <CategoryTag category={t.category} />
              <p className="text-sm">{t.note}</p>
              <ul className="space-y-1 text-sm">
                {t.windows.map((w) => (
                  <li key={w.name} title={w.why}>
                    <b className="text-ink">{w.name}</b> ({fmtDate(w.target, { month: "short", year: "numeric" })}): {w.late ? (
                      <b className="text-bad">late: start now</b>
                    ) : (
                      <>
                        start by <b className="text-accent">{fmtDate(w.startBy)}</b>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted">
                {t.bestDay ? `Best day to send: ${t.bestDay.day} (${t.bestDay.rate}% reply, ${t.bestDay.n} messages).` : `Best day to send: not enough outreach yet (${t.outreachN} messages).`} Close time: {t.weeks} wks ({t.basis}).
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg">Membership vs partner launches</h2>
            <p className="text-xs text-muted">Monthly sign-ups. Dashed lines mark the month each partnership started. A channel that matches a partner name counts as attributed.</p>
          </div>
          <MembershipCsvImport />
        </div>
        {mem.series.length ? (
          <>
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <div className="label">Total sign-ups</div>
                <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">{mem.totals.a + mem.totals.u}</div>
              </div>
              <div>
                <div className="label">Partner-attributed</div>
                <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">
                  {mem.totals.a} <span className="text-sm font-normal text-muted">({Math.round((mem.totals.a / Math.max(mem.totals.a + mem.totals.u, 1)) * 100)}%)</span>
                </div>
              </div>
              <div>
                <div className="label">Unattributed</div>
                <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">{mem.totals.u}</div>
              </div>
              <div>
                <div className="label">Revenue</div>
                <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">{fmtGBP(mem.totals.r)}</div>
              </div>
            </div>
            <MembershipChart data={mem.series} launches={launches} />
            <div>
              <div className="label">Attributed sign-ups by partner</div>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-line/60">
                  {mem.byChannel.map(([ch, n]) => (
                    <tr key={ch}>
                      <td className="py-1.5">{ch}</td>
                      <td className="py-1.5 text-right font-bold tabular-nums text-ink">{n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">No membership data yet. Upload a CSV with columns date, signups, revenue, channel.</p>
        )}
      </section>
    </div>
  );
}
