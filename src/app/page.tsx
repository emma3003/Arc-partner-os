import { prisma } from "@/lib/db";
import { BOARD_STAGES, CATEGORIES, CATEGORY_KEYS, STAGES } from "@/lib/constants";
import { closeAverages, firstContact, LIVE_STAGES, OPEN_STAGES, pipelineValue, projectedClose } from "@/lib/pipeline";
import { fmtGBP } from "@/lib/format";
import { KanbanBoard } from "@/components/KanbanBoard";
import { Timeline } from "@/components/Timeline";
import { Stat } from "@/components/ui";
import { StartHere } from "@/components/StartHere";

export default async function Dashboard() {
  const partners = await prisma.partner.findMany({ orderBy: [{ priorityRank: { sort: "asc", nulls: "last" } }, { fitScore: "desc" }] });
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const [snapshots, attributed] = await Promise.all([
    prisma.performanceSnapshot.aggregate({ _sum: { membersAcquired: true }, where: { date: { gte: monthStart } } }),
    prisma.membershipMetric.aggregate({ _sum: { signups: true }, where: { date: { gte: monthStart }, NOT: { channel: "Unattributed" } } }),
  ]);
  const membersThisMonth = (attributed._sum.signups ?? 0) || (snapshots._sum.membersAcquired ?? 0);

  const avgs = closeAverages(partners);
  const showcase = partners.find((p) => p.name === "Third Space") ?? partners.find((p) => p.stage === "NEGOTIATING" || p.stage === "BRIEFING");
  const tour = { negotiation: showcase ? `/negotiation/${showcase.id}` : "/negotiation" };
  const open = partners.filter((p) => OPEN_STAGES.includes(p.stage));
  const live = partners.filter((p) => LIVE_STAGES.includes(p.stage));
  const rows = open
    .filter((p) => p.stage !== "SOURCING" || p.expectedCloseDate)
    .map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      stage: p.stage,
      start: firstContact(p),
      end: projectedClose(p, avgs),
      explicit: Boolean(p.expectedCloseDate),
    }))
    .sort((a, b) => a.end.getTime() - b.end.getTime());

  const cards = partners
    .filter((p) => BOARD_STAGES.includes(p.stage))
    .map((p) => ({ id: p.id, name: p.name, category: p.category, stage: p.stage, fitScore: p.fitScore, nextStep: p.nextStep }));

  return (
    <div className="space-y-8">
      <section className="texture-olive relative overflow-hidden rounded-[32px] px-7 py-10 md:px-10 md:py-14">
        <div className="kicker text-[#4A5A2A]">Arc Partner OS · {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</div>
        <h1 className="mt-3 max-w-2xl text-4xl md:text-[56px]">
          <span className="text-[#6F7B4E]">{live.length} live partners,</span> {open.length} in the pipeline
        </h1>
        <p className="mt-4 max-w-lg text-[15px] text-[#3D4724]">Drag cards between columns to move a partner&apos;s stage. Everything else lives in the tabs above.</p>
      </section>

      <StartHere
        steps={[
          { title: "The pipeline", body: "Every target from sourcing to renewal. Drag a card on the board below to move its stage." },
          { title: "Negotiate a deal", body: "Deal models scored for Arc and the partner, a hero option plus alternatives, and a branded proposal download.", href: tour.negotiation, cta: "Third Space" },
          { title: "Keep partners strong", body: "Download a partner update (no internal numbers), and see a weak partnership flagged with its improvement history.", href: "/maintaining", cta: "Maintaining" },
          { title: "Learn what works", body: "Response and win rates by type, time to close, when to reach out, and sign-ups against partner launches.", href: "/analytics", cta: "Analytics" },
          { title: "Launch it", body: "A LinkedIn post, key messages and promo ideas in Arc's voice for a live deal, editable and marked unverified until checked.", href: "/launch-kit", cta: "Launch kit" },
        ]}
      />

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Open pipeline" value={open.length} hint={`${partners.length} partners in total`} />
        <Stat label="Live partners" value={live.length} hint="Signed, tracking or maintaining" />
        <Stat label="Members from partners" value={membersThisMonth} hint="This month (attributed sign-ups)" />
        <Stat label="Pipeline value" value={fmtGBP(pipelineValue(open))} hint="Weighted year-one revenue (assumptions)" />
      </section>

      <section className="card">
        <div className="label mb-3">Partners per stage</div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(STAGES) as (keyof typeof STAGES)[]).map((s) => {
            const n = partners.filter((p) => p.stage === s).length;
            return (
              <span key={s} className="chip">
                {STAGES[s].label} <b className="ml-1">{n}</b>
              </span>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl">Pipeline board</h2>
        <KanbanBoard cards={cards} columns={BOARD_STAGES} />
        <p className="mt-2 text-xs text-muted">On iPad: press and hold a card for a moment, then drag.</p>
      </section>

      <section className="card">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl">Timeline to close</h2>
          <span className="text-xs text-muted">Solid bars use your expected close date; faded bars are projected from average time-to-close.</span>
        </div>
        <div className="mb-4 mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {CATEGORY_KEYS.map((c) => (
            <span key={c}>
              <span style={{ color: CATEGORIES[c].color }}>● {CATEGORIES[c].label}</span>{" "}
              <span className="text-muted">
                {avgs[c].weeks}w {avgs[c].basis === "history" ? `(from ${avgs[c].n} deals)` : "(assumed)"}
              </span>
            </span>
          ))}
        </div>
        <Timeline rows={rows} />
      </section>
    </div>
  );
}
