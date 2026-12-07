import Link from "next/link";
import { prisma } from "@/lib/db";
import { CategoryTag, PageHeader, StageBadge } from "@/components/ui";
import { daysBetween } from "@/lib/format";
import { firstContact } from "@/lib/pipeline";

export default async function NegotiationList() {
  const partners = await prisma.partner.findMany({
    where: { stage: { in: ["BRIEFING", "OUTREACH", "NEGOTIATING", "SIGNED"] } },
    include: { conversations: true, commercialModels: true, proposals: true, outreach: true },
    orderBy: [{ priorityRank: { sort: "asc", nulls: "last" } }, { fitScore: "desc" }],
  });
  const order = ["NEGOTIATING", "OUTREACH", "BRIEFING", "SIGNED"];
  partners.sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage));
  return (
    <div>
      <PageHeader title="Negotiation" subtitle="Score commercial models for both sides, pick a hero and two alternatives, then generate the proposal and contract." />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {partners.map((p) => {
          const hero = p.commercialModels.find((m) => m.isHero);
          return (
            <Link key={p.id} href={`/negotiation/${p.id}`} className="card block transition-colors hover:border-accent/40">
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-ink">{p.name}</div>
                <StageBadge stage={p.stage} />
              </div>
              <div className="mt-1">
                <CategoryTag category={p.category} small />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-muted">Conversations</div>
                  <div className="text-lg font-medium text-ink">{p.conversations.length}</div>
                </div>
                <div>
                  <div className="text-muted">Days in</div>
                  <div className="text-lg font-medium text-ink">{p.outreach.length ? daysBetween(firstContact(p), new Date()) : "—"}</div>
                </div>
                <div>
                  <div className="text-muted">Proposals</div>
                  <div className="text-lg font-medium text-ink">{p.proposals.length}</div>
                </div>
              </div>
              <div className="mt-3 text-xs text-muted">{hero ? `Hero: ${hero.label}` : p.commercialModels.length ? `${p.commercialModels.length} models, no hero yet` : "No models yet"}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
