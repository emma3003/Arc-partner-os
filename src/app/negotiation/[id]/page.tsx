import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CategoryTag, StageBadge, Unverified } from "@/components/ui";
import { daysBetween, fmtDate } from "@/lib/format";
import { firstContact } from "@/lib/pipeline";
import { toBriefData } from "@/lib/brief";
import type { ModelParams, Scores } from "@/lib/models";
import type { ContractTerms } from "@/lib/contract";
import { ModelsPanel } from "./ModelsPanel";
import { ProposalPanel } from "./ProposalPanel";
import { EconomicsPanel } from "./EconomicsPanel";
import { ConversationPanel } from "./ConversationPanel";
import { ContractPanel } from "./ContractPanel";
import { DealPanel } from "./DealPanel";

export default async function NegotiationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await prisma.partner.findUnique({
    where: { id },
    include: {
      brief: true,
      commercialModels: { orderBy: [{ rank: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }] },
      proposals: { orderBy: { version: "desc" } },
      conversations: { orderBy: { date: "desc" } },
      outreach: true,
      contracts: { orderBy: { createdAt: "desc" } },
      deals: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!p) notFound();
  const brief = p.brief ? toBriefData(p.brief as unknown as Record<string, unknown>) : null;
  const models = p.commercialModels.map((m) => ({
    id: m.id,
    type: m.type,
    label: m.label ?? "",
    parameters: (m.parameters ?? {}) as ModelParams,
    scores: (m.scores && Object.keys(m.scores as object).length ? m.scores : null) as Scores | null,
    rank: m.rank,
    isHero: m.isHero,
    isAlternative: m.isAlternative,
    partnerFacingSummary: m.partnerFacingSummary ?? "",
  }));
  const hero = models.find((m) => m.isHero) ?? null;
  const started = p.outreach.length > 0 || p.conversations.length > 0;
  const econ = (p.internalEconomics ?? {}) as { arcRevenuePerMember?: number; costPerMember?: number; walkAwayPoint?: string };

  return (
    <div className="space-y-6">
      <div>
        <Link href="/negotiation" className="text-sm text-muted hover:text-accent">
          ← Negotiation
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
          <Link href={`/briefs/${p.id}`} className="text-accent underline">
            Brief
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card py-4">
          <div className="label">Conversations</div>
          <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">{p.conversations.length}</div>
        </div>
        <div className="card py-4">
          <div className="label">Days since first contact</div>
          <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">{started ? daysBetween(firstContact(p), new Date()) : "—"}</div>
        </div>
        <div className="card py-4">
          <div className="label">Outcome</div>
          <div className="text-3xl font-normal tracking-[-0.03em] tabular-nums text-ink">
            {p.deals.length ? "Signed" : p.stage === "LOST" ? "Lost" : "Open"}
          </div>
          {p.stage === "LOST" && p.lostReason && <div className="text-xs text-muted">{p.lostReason}</div>}
        </div>
      </div>

      <div className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg">From the brief</h2>
          <Link href={`/briefs/${p.id}`} className="text-sm text-accent underline">
            Edit brief
          </Link>
        </div>
        {brief ? (
          <div className="grid gap-4 text-sm md:grid-cols-3">
            <div className="md:col-span-3">
              {brief.introBlurb} <Unverified verified={brief.verified.introBlurb} />
            </div>
            {(
              [
                ["For Arc", brief.mutualBenefits.arc],
                ["For the partner", brief.mutualBenefits.partner],
                ["For their members", brief.mutualBenefits.members],
              ] as const
            ).map(([l, v]) => (
              <div key={l} className="panel p-4">
                <div className="label">{l}</div>
                {v || <span className="text-muted">—</span>}
              </div>
            ))}
            {brief.risks.length > 0 && (
              <div className="md:col-span-3">
                <div className="label">Risks</div>
                <ul className="list-disc pl-5">
                  {brief.risks.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted">No brief yet. Write or generate one first so the proposal has something to say.</p>
        )}
      </div>

      <ModelsPanel partnerId={p.id} category={p.category} models={models} suggested={brief?.suggestedCommercialModels ?? []} />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <ProposalPanel
          partnerId={p.id}
          hasHero={Boolean(hero)}
          altCount={models.filter((m) => m.isAlternative).length}
          proposals={p.proposals.map((pr) => ({
            id: pr.id,
            version: pr.version,
            createdAt: pr.createdAt.toISOString(),
            sentDate: pr.sentDate?.toISOString() ?? null,
            acceptedModelId: pr.acceptedModelId,
            optionIds: [pr.heroModelId, ...pr.altModelIds].filter(Boolean) as string[],
          }))}
          models={models.map((m) => ({ id: m.id, label: m.label }))}
        />
        <EconomicsPanel partnerId={p.id} initial={econ} heroNet={hero?.scores?.netPerMember ?? null} />
      </div>

      <ConversationPanel
        partnerId={p.id}
        stage={p.stage}
        conversations={p.conversations.map((c) => ({ id: c.id, date: c.date.toISOString(), type: c.type, summary: c.summary, nextStep: c.nextStep }))}
      />

      <ContractPanel
        partnerId={p.id}
        partnerName={p.name}
        hero={hero ? { label: hero.label, type: hero.type, parameters: hero.parameters, summary: hero.partnerFacingSummary } : null}
        contracts={p.contracts.map((c) => ({ id: c.id, templateType: c.templateType, status: c.status, terms: c.agreedTerms as unknown as ContractTerms, updatedAt: c.updatedAt.toISOString() }))}
      />

      {p.deals.length ? (
        <div className="card">
          <h2 className="text-lg">Deal concluded</h2>
          <p className="mt-1 text-sm">
            Started {fmtDate(p.deals[0].startDate)}
            {p.deals[0].renewalDate && <> · renewal {fmtDate(p.deals[0].renewalDate)}</>}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`/tracking/${p.deals[0].id}`} className="btn-secondary">
              Track this deal
            </Link>
            <Link href={`/launch-kit?deal=${p.deals[0].id}`} className="btn-primary">
              Create launch kit
            </Link>
          </div>
        </div>
      ) : (
        p.stage !== "LOST" && (
          <DealPanel
            partnerId={p.id}
            category={p.category}
            hero={hero ? { type: hero.type, label: hero.label, parameters: hero.parameters, summary: hero.partnerFacingSummary } : null}
          />
        )
      )}
    </div>
  );
}
