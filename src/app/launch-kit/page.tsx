import Link from "next/link";
import { prisma } from "@/lib/db";
import { aiEnabled } from "@/lib/ai";
import { CategoryTag, PageHeader, StageBadge } from "@/components/ui";
import { LIVE_FILTER } from "@/lib/deals";
import type { LaunchKit } from "@/lib/launchKit";
import { fmtDate } from "@/lib/format";
import { KitEditor } from "./KitEditor";

export default async function LaunchKitPage({ searchParams }: { searchParams: Promise<{ deal?: string }> }) {
  const { deal: dealId } = await searchParams;
  const deals = await prisma.deal.findMany({ where: LIVE_FILTER, include: { partner: true }, orderBy: { startDate: "desc" } });
  const selected = deals.find((d) => d.id === dealId) ?? deals[0];

  return (
    <div className="space-y-6">
      <PageHeader title="Launch kit" subtitle="When a deal goes live: a LinkedIn headline and post, key messages, promo ideas and things to shout about, in Arc's voice. Never includes internal economics." />
      {deals.length === 0 ? (
        <p className="text-sm text-muted">No live deals yet. Conclude a deal in Negotiation first.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <nav className="space-y-1">
            <div className="label">Live deals</div>
            {deals.map((d) => (
              <Link key={d.id} href={`?deal=${d.id}`} className={`block rounded-xl px-3 py-2 ${d.id === selected.id ? "bg-card shadow-[0_0_0_1px_#DDD7CA]" : "hover:bg-panel"}`}>
                <div className="text-sm font-medium text-ink">{d.partner.name}</div>
                <div className="mt-0.5 flex items-center gap-2">
                  <CategoryTag category={d.partner.category} small />
                  {d.launchKit ? <span className="text-[11px] text-ok">Kit ready</span> : <span className="text-[11px] text-muted">No kit</span>}
                </div>
              </Link>
            ))}
          </nav>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl">{selected.partner.name}</h2>
              <StageBadge stage={selected.partner.stage} />
              <span className="text-xs text-muted">Live since {fmtDate(selected.startDate)}</span>
            </div>
            <KitEditor key={selected.id} dealId={selected.id} initial={(selected.launchKit as LaunchKit | null) ?? null} aiEnabled={aiEnabled()} />
          </div>
        </div>
      )}
    </div>
  );
}
