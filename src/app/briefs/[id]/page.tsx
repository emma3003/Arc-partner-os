import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { aiEnabled } from "@/lib/ai";
import { CategoryTag, StageBadge } from "@/components/ui";
import { toBriefData } from "@/lib/brief";
import { fmtDate } from "@/lib/format";
import { BriefEditor } from "./BriefEditor";

export default async function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await prisma.partner.findUnique({ where: { id }, include: { brief: true } });
  if (!p) notFound();
  return (
    <div className="space-y-6">
      <div>
        <Link href="/briefs" className="text-sm text-muted hover:text-accent">
          ← Briefs
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-4xl md:text-5xl">{p.name}</h1>
          <StageBadge stage={p.stage} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
          <CategoryTag category={p.category} />
          <Link href={`/sourcing/${p.id}`} className="text-accent underline">
            Partner page
          </Link>
          <Link href={`/negotiation/${p.id}`} className="text-accent underline">
            Negotiation
          </Link>
          {p.brief && <span className="text-xs text-muted">Last saved {fmtDate(p.brief.updatedAt)}</span>}
        </div>
      </div>
      <BriefEditor partnerId={p.id} initial={toBriefData(p.brief as unknown as Record<string, unknown> | null)} aiEnabled={aiEnabled()} notes={p.ownerNotes} />
    </div>
  );
}
