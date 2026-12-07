"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { CommercialModelType, PartnerCategory } from "@prisma/client";
import { concludeDeal } from "@/app/actions/negotiation";
import { MODEL_TYPES, memberPrice, type ModelParams } from "@/lib/models";
import { toDateInput } from "@/lib/format";

type Hero = { type: CommercialModelType; label: string; parameters: ModelParams; summary: string } | null;

const METRICS: Record<PartnerCategory, { metric: string; target: number }[]> = {
  GYM_HEALTH_CLUB: [{ metric: "Members acquired", target: 40 }, { metric: "Code redemptions", target: 120 }, { metric: "Events held", target: 2 }],
  EMPLOYER: [{ metric: "Seats activated", target: 50 }, { metric: "First tests completed", target: 40 }],
  BENEFITS_PLATFORM: [{ metric: "Members acquired", target: 150 }, { metric: "Listing click-through (%)", target: 3 }],
  INSURER: [{ metric: "Members acquired", target: 200 }, { metric: "Retest rate (%)", target: 30 }],
  FOOD_DRINK_BRAND: [{ metric: "Members acquired", target: 30 }, { metric: "QR scans", target: 1000 }],
  LIFESTYLE_PERKS: [{ metric: "Members acquired", target: 100 }, { metric: "Perk redemptions", target: 300 }],
  DIGITAL_CREATOR: [{ metric: "Members acquired", target: 30 }, { metric: "Code redemptions", target: 100 }],
};

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);

export function DealPanel({ partnerId, category, hero }: { partnerId: string; category: PartnerCategory; hero: Hero }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const today = new Date();
  const p = hero?.parameters ?? {};
  const [model, setModel] = useState<CommercialModelType | "">(hero?.type ?? "");
  const [terms, setTerms] = useState(hero?.summary ?? "");
  const [price, setPrice] = useState(hero ? String(Math.round(memberPrice(hero.type, p))) : "");
  const [startDate, setStartDate] = useState(toDateInput(today));
  const [endDate, setEndDate] = useState("");
  const [renewal, setRenewal] = useState(toDateInput(addDays(today, hero?.type === "PILOT" ? 90 : 365)));
  const [cadence, setCadence] = useState("monthly");
  const [nextCheck, setNextCheck] = useState(toDateInput(addDays(today, 30)));
  const [metrics, setMetrics] = useState(METRICS[category].map((m) => ({ ...m, current: 0 })));

  if (!open)
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">Conclude the deal</h2>
          <p className="text-sm text-muted">Record the final terms and agreed success metrics. This creates the live deal and moves the partner to Tracking.</p>
        </div>
        <button className="btn-primary" onClick={() => setOpen(true)}>
          Record final terms
        </button>
      </div>
    );

  return (
    <div className="card space-y-4">
      <h2 className="text-lg">Conclude the deal</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="label">Model agreed</label>
          <select className="input" value={model} onChange={(e) => setModel(e.target.value as CommercialModelType)}>
            <option value="">—</option>
            {(Object.keys(MODEL_TYPES) as CommercialModelType[]).map((t) => (
              <option key={t} value={t}>
                {MODEL_TYPES[t].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Member price (£/yr)</label>
          <input className="input" type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <div>
          <label className="label">Start date</label>
          <input className="input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="label">End date (optional)</label>
          <input className="input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div>
          <label className="label">Renewal / review date</label>
          <input className="input" type="date" value={renewal} onChange={(e) => setRenewal(e.target.value)} />
        </div>
        <div>
          <label className="label">Check-ins</label>
          <div className="flex gap-2">
            <select className="input" value={cadence} onChange={(e) => setCadence(e.target.value)}>
              <option value="weekly">Weekly</option>
              <option value="fortnightly">Fortnightly</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
            </select>
            <input className="input" type="date" value={nextCheck} onChange={(e) => setNextCheck(e.target.value)} title="Next check-in" />
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="label">Final terms (as agreed with the partner)</label>
          <textarea className="input min-h-20" value={terms} onChange={(e) => setTerms(e.target.value)} />
        </div>
      </div>
      <div>
        <div className="label">Success metrics</div>
        <div className="space-y-2">
          {metrics.map((m, i) => (
            <div key={i} className="flex gap-2">
              <input className="input" value={m.metric} placeholder="Metric" onChange={(e) => setMetrics(metrics.map((x, j) => (j === i ? { ...x, metric: e.target.value } : x)))} />
              <input
                className="input w-32"
                type="number"
                value={m.target}
                placeholder="Target"
                onChange={(e) => setMetrics(metrics.map((x, j) => (j === i ? { ...x, target: Number(e.target.value) } : x)))}
              />
              <button className="btn-ghost" onClick={() => setMetrics(metrics.filter((_, j) => j !== i))}>
                ×
              </button>
            </div>
          ))}
          <button className="btn-secondary" onClick={() => setMetrics([...metrics, { metric: "", target: 0, current: 0 }])}>
            Add metric
          </button>
        </div>
      </div>
      <p className="text-xs text-muted">The internal economics you saved above are copied onto the deal (internal only).</p>
      <div className="flex gap-2">
        <button
          className="btn-primary"
          disabled={pending || !startDate}
          onClick={() =>
            start(async () => {
              const finalTerms: Record<string, string | number> = { summary: terms };
              if (model) finalTerms.model = MODEL_TYPES[model].label;
              if (price) finalTerms.memberPrice = Number(price);
              for (const [k, v] of Object.entries(p)) if (v !== undefined && k !== "price") finalTerms[k] = v as string | number;
              await concludeDeal(partnerId, {
                finalTerms,
                startDate,
                endDate,
                renewalDate: renewal,
                successMetrics: metrics,
                cadence,
                nextCheckIn: nextCheck,
                heroModelType: model || null,
              });
              router.refresh();
            })
          }
        >
          {pending ? "Saving…" : "Create deal & move to Tracking"}
        </button>
        <button className="btn-ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}
