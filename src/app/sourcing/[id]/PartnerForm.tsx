"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { PartnerCategory, Stage } from "@prisma/client";
import { deletePartner, updatePartner } from "@/app/actions/partners";
import { CATEGORIES, CATEGORY_KEYS, STAGES, STAGE_KEYS } from "@/lib/constants";
import { toDateInput } from "@/lib/format";

type P = {
  id: string;
  name: string;
  category: PartnerCategory;
  subcategory: string | null;
  website: string | null;
  location: string | null;
  fitScore: number;
  priorityRank: number | null;
  stage: Stage;
  expectedCloseDate: string | null;
  ownerNotes: string | null;
  dataIntegration: string | null;
  nextStep: string | null;
  lostReason: string | null;
  linkedPartnerIds: string[];
};

export function PartnerForm({ partner: p, others }: { partner: P; others: { id: string; name: string; category: PartnerCategory }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const [category, setCategory] = useState(p.category);
  const [stage, setStage] = useState(p.stage);
  return (
    <form
      className="card h-fit space-y-4"
      onChange={() => setSaved(false)}
      action={(fd) =>
        start(async () => {
          await updatePartner(p.id, fd);
          setSaved(true);
          router.refresh();
        })
      }
    >
      <h2 className="text-lg">Details</h2>
      <div>
        <label className="label">Name</label>
        <input name="name" defaultValue={p.name} className="input" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Category</label>
          <select name="category" value={category} onChange={(e) => setCategory(e.target.value as PartnerCategory)} className="input">
            {CATEGORY_KEYS.map((c) => (
              <option key={c} value={c}>
                {CATEGORIES[c].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Stage</label>
          <select name="stage" value={stage} onChange={(e) => setStage(e.target.value as Stage)} className="input">
            {STAGE_KEYS.map((s) => (
              <option key={s} value={s}>
                {STAGES[s].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Subcategory</label>
          <input name="subcategory" defaultValue={p.subcategory ?? ""} className="input" />
        </div>
        <div>
          <label className="label">Area</label>
          <input name="location" defaultValue={p.location ?? ""} className="input" />
        </div>
        <div>
          <label className="label">Fit (0–5)</label>
          <input name="fitScore" type="number" step={0.1} min={0} max={5} defaultValue={p.fitScore} className="input" />
        </div>
        <div>
          <label className="label">Priority rank</label>
          <input name="priorityRank" type="number" min={1} defaultValue={p.priorityRank ?? ""} className="input" />
        </div>
        <div className="col-span-2">
          <label className="label">Website</label>
          <input name="website" defaultValue={p.website ?? ""} className="input" />
        </div>
        <div className="col-span-2">
          <label className="label">Expected close date</label>
          <input name="expectedCloseDate" type="date" defaultValue={toDateInput(p.expectedCloseDate)} className="input" />
        </div>
      </div>
      <div>
        <label className="label">Next step</label>
        <input name="nextStep" defaultValue={p.nextStep ?? ""} className="input" />
      </div>
      <div>
        <label className="label">Notes</label>
        <textarea name="ownerNotes" defaultValue={p.ownerNotes ?? ""} className="input min-h-28" />
      </div>
      {category === "GYM_HEALTH_CLUB" && (
        <div>
          <label className="label">Data integration</label>
          <textarea
            name="dataIntegration"
            defaultValue={p.dataIntegration ?? ""}
            className="input min-h-24"
            placeholder="What data they hold (VO2, body scans…) and how it could show in the Arc member dashboard, with consent."
          />
        </div>
      )}
      {category !== "GYM_HEALTH_CLUB" && <input type="hidden" name="dataIntegration" value={p.dataIntegration ?? ""} />}
      {(stage === "LOST" || p.lostReason) && (
        <div>
          <label className="label">Lost reason</label>
          <input name="lostReason" defaultValue={p.lostReason ?? ""} className="input" />
        </div>
      )}
      <div>
        <label className="label">Linked partners (pitch as a package)</label>
        <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-line bg-white p-2">
          {others.map((o) => (
            <label key={o.id} className="flex items-center gap-2 rounded-lg px-1 py-1 text-sm hover:bg-bg">
              <input type="checkbox" name="linkedPartnerIds" value={o.id} defaultChecked={p.linkedPartnerIds.includes(o.id)} />
              <span>{o.name}</span>
              <span className="text-[11px]" style={{ color: CATEGORIES[o.category].color }}>
                {CATEGORIES[o.category].label}
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        {saved && <span className="text-sm text-ok">Saved.</span>}
        <button
          type="button"
          className="btn-danger ml-auto"
          onClick={() => {
            if (confirm(`Delete ${p.name} and all its contacts, outreach and history?`))
              start(async () => {
                await deletePartner(p.id);
                router.push("/sourcing");
              });
          }}
        >
          Delete partner
        </button>
      </div>
    </form>
  );
}
