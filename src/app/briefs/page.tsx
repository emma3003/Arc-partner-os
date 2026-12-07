import Link from "next/link";
import { prisma } from "@/lib/db";
import { CategoryTag, PageHeader, StageBadge } from "@/components/ui";
import { briefProgress, toBriefData } from "@/lib/brief";
import { OPEN_STAGES } from "@/lib/pipeline";

export default async function BriefsPage() {
  const partners = await prisma.partner.findMany({
    where: { stage: { in: [...OPEN_STAGES, "SIGNED", "TRACKING", "MAINTAINING"] } },
    include: { brief: true },
    orderBy: [{ priorityRank: { sort: "asc", nulls: "last" } }, { fitScore: "desc" }],
  });
  return (
    <div>
      <PageHeader title="Briefs" subtitle="Research on each partner before you reach out. AI drafts stay marked unverified until you tick each field." />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {partners.map((p) => {
          const prog = briefProgress(p.brief ? toBriefData(p.brief as unknown as Record<string, unknown>) : null);
          return (
            <Link key={p.id} href={`/briefs/${p.id}`} className="card block transition-colors hover:border-accent/40">
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-ink">{p.name}</div>
                <StageBadge stage={p.stage} />
              </div>
              <div className="mt-1">
                <CategoryTag category={p.category} small />
              </div>
              <div className="mt-4 flex items-center gap-3 text-xs text-muted">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel">
                  <div className="h-full bg-accent" style={{ width: `${(prog.filled / prog.total) * 100}%` }} />
                </div>
                {p.brief ? `${prog.filled}/${prog.total} filled · ${prog.verified} verified` : "No brief yet"}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
