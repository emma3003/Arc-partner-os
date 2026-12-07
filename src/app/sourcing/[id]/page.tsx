import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CategoryTag, FitScore, StageBadge } from "@/components/ui";
import { CATEGORIES, OUTCOMES } from "@/lib/constants";
import { daysBetween, fmtDate } from "@/lib/format";
import { firstContact, stageEvents } from "@/lib/pipeline";
import { PartnerForm } from "./PartnerForm";
import { ContactsPanel } from "./ContactsPanel";
import { OutreachPanel } from "./OutreachPanel";

export default async function PartnerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await prisma.partner.findUnique({
    where: { id },
    include: {
      contacts: { orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }] },
      outreach: { orderBy: { date: "desc" }, include: { contact: true } },
      conversations: { orderBy: { date: "desc" } },
    },
  });
  if (!p) notFound();
  const others = await prisma.partner.findMany({ where: { NOT: { id } }, select: { id: true, name: true, category: true }, orderBy: { name: "asc" } });
  const linked = others.filter((o) => p.linkedPartnerIds.includes(o.id));
  const replies = p.outreach.filter((o) => o.outcome !== "NO_REPLY").length;
  const hasOutreach = p.outreach.length > 0;

  const timeline = [
    ...p.outreach.map((o) => ({
      key: `o-${o.id}`,
      date: o.date,
      title: `${o.channel.charAt(0) + o.channel.slice(1).toLowerCase()} · ${OUTCOMES[o.outcome]}`,
      body: o.messageText,
      who: o.contact?.name ?? o.contact?.suggestedRole ?? null,
    })),
    ...p.conversations.map((c) => ({ key: `c-${c.id}`, date: c.date, title: `Conversation · ${c.type}`, body: c.summary, who: c.nextStep ? `Next: ${c.nextStep}` : null })),
    ...stageEvents(p).map((e, i) => ({ key: `s-${i}`, date: new Date(e.at), title: `Moved to ${e.stage.charAt(0) + e.stage.slice(1).toLowerCase()}`, body: null, who: null })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <div className="space-y-6">
      <div>
        <Link href="/sourcing" className="text-sm text-muted hover:text-accent">
          ← Sourcing
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-4xl md:text-5xl">{p.name}</h1>
          <StageBadge stage={p.stage} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
          <CategoryTag category={p.category} />
          {p.subcategory && <span className="text-muted">{p.subcategory}</span>}
          {p.location && <span className="text-muted">{p.location}</span>}
          <FitScore value={p.fitScore} />
          {p.website && (
            <a href={p.website} target="_blank" rel="noreferrer" className="text-accent underline">
              Website
            </a>
          )}
        </div>
        {linked.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Pitch as a package with:</span>
            {linked.map((l) => (
              <Link key={l.id} href={`/sourcing/${l.id}`} className="chip hover:bg-[#DCD6C9]">
                {l.name}
                <span className="text-[11px]" style={{ color: CATEGORIES[l.category].color }}>
                  ● {CATEGORIES[l.category].label}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card py-4">
          <div className="label">Outreach</div>
          <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">
            {p.outreach.length} <span className="text-sm font-normal text-muted">messages · {replies} replies</span>
          </div>
        </div>
        <div className="card py-4">
          <div className="label">Days since first contact</div>
          <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">{hasOutreach ? daysBetween(firstContact(p), new Date()) : "—"}</div>
        </div>
        <div className="card py-4">
          <div className="label">Expected close</div>
          <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">{fmtDate(p.expectedCloseDate)}</div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="space-y-6">
          <ContactsPanel
            partnerId={p.id}
            contacts={p.contacts.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() }))}
          />
          <OutreachPanel
            partnerId={p.id}
            contacts={p.contacts.map((c) => ({ id: c.id, label: c.name ?? `(${c.suggestedRole ?? "unnamed"})` }))}
            outreach={p.outreach.map((o) => ({
              id: o.id,
              contactId: o.contactId,
              channel: o.channel,
              date: o.date.toISOString(),
              messageText: o.messageText,
              outcome: o.outcome,
              followUpDate: o.followUpDate?.toISOString() ?? null,
            }))}
          />
          <div className="card">
            <h2 className="mb-4 text-lg">Timeline</h2>
            {timeline.length ? (
              <ol className="relative space-y-4 border-l border-line pl-5">
                {timeline.map((t) => (
                  <li key={t.key} className="relative">
                    <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
                    <div className="text-xs text-muted">{fmtDate(t.date)}</div>
                    <div className="text-sm font-medium text-ink">{t.title}</div>
                    {t.who && <div className="text-xs text-muted">{t.who}</div>}
                    {t.body && <p className="mt-1 text-sm">{t.body}</p>}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted">Nothing yet.</p>
            )}
          </div>
        </div>
        <PartnerForm
          partner={{
            id: p.id,
            name: p.name,
            category: p.category,
            subcategory: p.subcategory,
            website: p.website,
            location: p.location,
            fitScore: p.fitScore,
            priorityRank: p.priorityRank,
            stage: p.stage,
            expectedCloseDate: p.expectedCloseDate?.toISOString() ?? null,
            ownerNotes: p.ownerNotes,
            dataIntegration: p.dataIntegration,
            nextStep: p.nextStep,
            lostReason: p.lostReason,
            linkedPartnerIds: p.linkedPartnerIds,
          }}
          others={others}
        />
      </div>
    </div>
  );
}
