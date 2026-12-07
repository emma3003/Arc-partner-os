"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveInternalEconomics } from "@/app/actions/negotiation";
import { fmtGBP } from "@/lib/format";

export function EconomicsPanel({
  partnerId,
  initial,
  heroNet,
}: {
  partnerId: string;
  initial: { arcRevenuePerMember?: number; costPerMember?: number; walkAwayPoint?: string };
  heroNet: number | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [rev, setRev] = useState(String(initial.arcRevenuePerMember || heroNet || ""));
  const [cost, setCost] = useState(String(initial.costPerMember ?? ""));
  const [walk, setWalk] = useState(initial.walkAwayPoint ?? "");
  const [saved, setSaved] = useState(false);
  const margin = Number(rev) - Number(cost);
  const pct = Number(rev) ? (margin / Number(rev)) * 100 : 0;
  return (
    <div className="h-fit rounded-[16px] border-2 border-dashed border-ink/25 bg-panel p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg">Internal economics</h2>
        <span className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-medium text-white">Internal only</span>
      </div>
      <p className="mb-4 mt-1 text-xs text-muted">Never shown on proposals, contracts, partner updates or launch copy.</p>
      <div className="space-y-3" onChange={() => setSaved(false)}>
        <div>
          <label className="label">Arc revenue per member (£)</label>
          <input className="input" type="number" value={rev} onChange={(e) => setRev(e.target.value)} />
          {heroNet !== null && <p className="mt-1 text-xs text-muted">Hero option nets about £{heroNet} per member.</p>}
        </div>
        <div>
          <label className="label">Cost per member (£)</label>
          <input className="input" type="number" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Tests, GP time, PT, fulfilment" />
        </div>
        <div className="rounded-xl bg-card p-3">
          <div className="label">Margin per member</div>
          <div className={`text-3xl font-normal tracking-[-0.03em] tabular-nums ${margin < 0 ? "text-bad" : "text-ink"}`}>
            {Number(rev) > 0 && cost ? `${fmtGBP(margin)} · ${pct.toFixed(0)}%` : "—"}
          </div>
        </div>
        <div>
          <label className="label">Walk-away point</label>
          <textarea className="input min-h-16" value={walk} onChange={(e) => setWalk(e.target.value)} placeholder="e.g. Below £180 net per member, or rev share above 20%" />
        </div>
        <button
          className="btn-primary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await saveInternalEconomics(partnerId, { arcRevenuePerMember: Number(rev) || heroNet || 0, costPerMember: Number(cost) || 0, walkAwayPoint: walk });
              setSaved(true);
              router.refresh();
            })
          }
        >
          Save
        </button>
        {saved && <span className="ml-2 text-sm text-ok">Saved.</span>}
      </div>
    </div>
  );
}
