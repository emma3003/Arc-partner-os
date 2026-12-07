import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { EVENT_TYPES } from "@/lib/constants";
import { scoreNews } from "@/lib/news";
import { getNewsContext } from "@/lib/newsContext";
import { fmtDate, toDateInput } from "@/lib/format";
import { EventForm, IdeasPanel, KeywordsEditor, NewsList } from "./CalendarPanels";

const DAY = 86400000;
const startOfWeek = (d: Date) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday
  return x;
};
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default async function CalendarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const view = sp.view === "week" ? "week" : "month";
  const anchor = sp.date ? new Date(`${sp.date}T00:00:00`) : new Date();
  const today = key(new Date());

  let gridStart: Date, days: number, prev: Date, next: Date, title: string;
  if (view === "month") {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    gridStart = startOfWeek(first);
    const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
    days = Math.ceil(((last.getTime() - gridStart.getTime()) / DAY + 1) / 7) * 7;
    prev = new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1);
    next = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
    title = anchor.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  } else {
    gridStart = startOfWeek(anchor);
    days = 7;
    prev = new Date(gridStart.getTime() - 7 * DAY);
    next = new Date(gridStart.getTime() + 7 * DAY);
    title = `Week of ${fmtDate(gridStart)}`;
  }
  const gridEnd = new Date(gridStart.getTime() + days * DAY);

  const [events, partners, news, ideas, ctx, upcoming] = await Promise.all([
    prisma.event.findMany({ where: { date: { gte: gridStart, lt: gridEnd } }, orderBy: { date: "asc" }, include: { relatedPartner: { select: { name: true } } } }),
    prisma.partner.findMany({ where: { stage: { notIn: ["LOST"] } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.newsItem.findMany({ orderBy: { publishedAt: "desc" }, take: 100 }),
    prisma.idea.findMany({ orderBy: [{ done: "asc" }, { createdAt: "desc" }] }),
    getNewsContext(),
    prisma.event.findMany({ where: { date: { gte: new Date(Date.now() - DAY) } }, orderBy: { date: "asc" }, take: 6 }),
  ]);
  const editing = sp.edit ? await prisma.event.findUnique({ where: { id: sp.edit } }) : null;
  const byDay = new Map<string, typeof events>();
  for (const e of events) byDay.set(key(e.date), [...(byDay.get(key(e.date)) ?? []), e]);
  const scored = news.map((n) => scoreNews(n, ctx));
  const unread = scored.filter((n) => n.status === "UNREAD").sort((a, b) => b.score - a.score);
  const handled = scored.filter((n) => n.status !== "UNREAD");
  const qs = (o: Record<string, string>) => `?${new URLSearchParams({ view, date: key(anchor), ...o })}`;

  return (
    <div className="space-y-8">
      <PageHeader title="Calendar & News" subtitle="Events worth being at, partner activations, and news ranked by how relevant it is to the archetype and your pipeline.">
        <Link className="btn-primary" href={qs({ new: key(anchor) })}>
          Add event
        </Link>
      </PageHeader>

      {(sp.new || editing) && (
        <EventForm
          key={editing?.id ?? sp.new}
          partners={partners}
          event={
            editing
              ? { id: editing.id, title: editing.title, date: toDateInput(editing.date), endDate: toDateInput(editing.endDate), type: editing.type, location: editing.location ?? "", url: editing.url ?? "", notes: editing.notes ?? "", relatedPartnerId: editing.relatedPartnerId ?? "" }
              : { id: null, title: "", date: sp.new!, endDate: "", type: "TALK", location: "", url: "", notes: "", relatedPartnerId: "" }
          }
          closeHref={qs({})}
        />
      )}

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link className="btn-ghost px-3" href={`?${new URLSearchParams({ view, date: key(prev) })}`} aria-label="Previous">
              ←
            </Link>
            <h2 className="min-w-48 text-center text-lg">{title}</h2>
            <Link className="btn-ghost px-3" href={`?${new URLSearchParams({ view, date: key(next) })}`} aria-label="Next">
              →
            </Link>
            <Link className="btn-ghost text-xs" href={`?${new URLSearchParams({ view, date: today })}`}>
              Today
            </Link>
          </div>
          <div className="flex rounded-full bg-panel p-1 text-sm">
            {(["month", "week"] as const).map((v) => (
              <Link key={v} href={`?${new URLSearchParams({ view: v, date: key(anchor) })}`} className={`rounded-full px-3 py-1 ${view === v ? "bg-card font-medium text-ink" : "text-muted"}`}>
                {v === "month" ? "Month" : "Week"}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          {Object.values(EVENT_TYPES).map((t) => (
            <span key={t.label} className="inline-flex items-center gap-1.5 text-body">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
              {t.label}
            </span>
          ))}
        </div>
        <div className="overflow-x-auto">
          <div className="grid min-w-[700px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="bg-panel px-2 py-1 text-xs font-medium text-muted">
                {d}
              </div>
            ))}
            {Array.from({ length: days }, (_, i) => {
              const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
              const k = key(d);
              const out = view === "month" && d.getMonth() !== anchor.getMonth();
              return (
                <div key={k} className={`group relative bg-card p-1.5 ${view === "week" ? "min-h-56" : "min-h-24"} ${out ? "bg-bg/80" : ""}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${k === today ? "rounded-full bg-accent px-1.5 font-bold text-white" : out ? "text-muted/60" : "text-muted"}`}>{d.getDate()}</span>
                    <Link href={qs({ new: k })} className="text-xs text-muted opacity-0 hover:text-accent group-hover:opacity-100" aria-label={`Add event on ${k}`}>
                      +
                    </Link>
                  </div>
                  <div className="mt-1 space-y-1">
                    {(byDay.get(k) ?? []).map((e) => (
                      <Link key={e.id} href={qs({ edit: e.id })} className="block rounded-md bg-bg px-1.5 py-1 text-[11px] leading-tight hover:bg-panel" title={`${EVENT_TYPES[e.type].label}: ${e.title}`}>
                        <span className="flex items-center gap-1 font-medium" style={{ color: EVENT_TYPES[e.type].color }}>
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: EVENT_TYPES[e.type].color }} />
                          {EVENT_TYPES[e.type].label}
                        </span>
                        <span className="line-clamp-2 text-ink">{e.title}</span>
                        {view === "week" && e.location && <span className="block text-muted">{e.location}</span>}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl">News</h2>
              <p className="text-xs text-muted">Tick what's useful, cross what isn't. Each tick or cross adjusts the weight of that item's topics and source, and the rest of the feed re-ranks.</p>
            </div>
          </div>
          <NewsList unread={unread} handled={handled} />
        </section>
        <aside className="space-y-6">
          <div className="card">
            <h2 className="mb-2 text-lg">Coming up</h2>
            <ul className="space-y-2 text-sm">
              {upcoming.map((e) => (
                <li key={e.id}>
                  <div className="text-xs text-muted">
                    {fmtDate(e.date, { weekday: "short", day: "numeric", month: "short" })} · <span style={{ color: EVENT_TYPES[e.type].color }}>{EVENT_TYPES[e.type].label}</span>
                  </div>
                  <Link href={`?${new URLSearchParams({ view, date: key(e.date), edit: e.id })}`} className="text-ink hover:text-accent">
                    {e.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <IdeasPanel ideas={ideas.map((i) => ({ id: i.id, title: i.title, body: i.body, kind: i.kind, done: i.done }))} />
          <KeywordsEditor keywords={ctx.keywords} weights={[...ctx.weights.entries()].filter(([, w]) => w !== 0).sort((a, b) => b[1] - a[1])} />
        </aside>
      </div>
    </div>
  );
}
