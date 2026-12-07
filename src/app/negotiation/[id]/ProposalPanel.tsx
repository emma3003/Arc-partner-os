"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createProposal, markProposalSent, setAcceptedModel } from "@/app/actions/negotiation";
import { fmtDate } from "@/lib/format";

type Pr = { id: string; version: number; createdAt: string; sentDate: string | null; acceptedModelId: string | null; optionIds: string[] };

export function ProposalPanel({ partnerId, hasHero, altCount, proposals, models }: { partnerId: string; hasHero: boolean; altCount: number; proposals: Pr[]; models: { id: string; label: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const label = (id: string) => models.find((m) => m.id === id)?.label ?? "(removed option)";
  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg">Proposal</h2>
          <p className="max-w-xl text-sm text-muted">
            A branded PowerPoint: cover, why us / why you, what each side gets, the hero option, two alternatives, a 90-day pilot plan and next steps.
            Internal economics are never included.
          </p>
        </div>
        <button
          className="btn-primary"
          disabled={!hasHero || pending}
          onClick={() =>
            start(async () => {
              setErr(null);
              try {
                const id = await createProposal(partnerId);
                router.refresh();
                window.location.href = `/api/proposals/${id}`;
              } catch (e) {
                setErr(e instanceof Error ? e.message : "Couldn't create the proposal.");
              }
            })
          }
        >
          {pending ? "Building…" : "Generate proposal (.pptx)"}
        </button>
      </div>
      {!hasHero && <p className="text-sm text-warn">Pick a hero option in the table above first.</p>}
      {hasHero && altCount < 2 && <p className="text-sm text-muted">Tip: pick two alternatives so the deck shows options B and C.</p>}
      {err && <p className="text-sm text-bad">{err}</p>}
      {proposals.length > 0 && (
        <div className="divide-y divide-line/60">
          {proposals.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="font-medium text-ink">v{p.version}</span>
              <span className="text-muted">{fmtDate(p.createdAt)}</span>
              <a href={`/api/proposals/${p.id}`} className="text-accent underline">
                Download
              </a>
              <label className="flex items-center gap-1.5 text-xs">
                <input type="checkbox" checked={Boolean(p.sentDate)} onChange={(e) => start(async () => (await markProposalSent(p.id, e.target.checked), router.refresh()))} />
                Sent{p.sentDate ? ` ${fmtDate(p.sentDate)}` : ""}
              </label>
              <label className="ml-auto flex items-center gap-1.5 text-xs">
                Partner chose
                <select
                  className="input w-auto py-1 text-xs"
                  value={p.acceptedModelId ?? ""}
                  onChange={(e) => start(async () => (await setAcceptedModel(p.id, e.target.value || null), router.refresh()))}
                >
                  <option value="">—</option>
                  {p.optionIds.map((id, i) => (
                    <option key={id} value={id}>
                      {i === 0 ? "Hero" : `Option ${String.fromCharCode(65 + i)}`}: {label(id)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
