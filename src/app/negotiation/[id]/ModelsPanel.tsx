"use client";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import type { CommercialModelType, PartnerCategory } from "@prisma/client";
import { addDefaultModels, addModel, deleteModel, saveModel, setSelection } from "@/app/actions/negotiation";
import { CRITERIA, DEFAULT_MODELS, MODEL_TYPES, PARAM_FIELDS, type ModelParams, type Scores } from "@/lib/models";
import { CATEGORIES } from "@/lib/constants";

export type ModelRow = {
  id: string;
  type: CommercialModelType;
  label: string;
  parameters: ModelParams;
  scores: Scores | null;
  rank: number | null;
  isHero: boolean;
  isAlternative: boolean;
  partnerFacingSummary: string;
};

const tone = (v: number) => (v >= 4 ? "text-ok font-medium" : v < 2.5 ? "text-bad" : "text-ink");

export function ModelsPanel({ partnerId, category, models, suggested }: { partnerId: string; category: PartnerCategory; models: ModelRow[]; suggested: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | null>(null);
  const [newType, setNewType] = useState<CommercialModelType>("PILOT");
  const [sel, setSel] = useOptimistic({
    hero: models.find((m) => m.isHero)?.id ?? null,
    alts: models.filter((m) => m.isAlternative).map((m) => m.id),
  });
  const { hero, alts } = sel;

  const select = (h: string | null, a: string[]) =>
    start(async () => {
      setSel({ hero: h, alts: a });
      await setSelection(partnerId, h, a);
      router.refresh();
    });

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg">Commercial models</h2>
          <p className="max-w-2xl text-sm text-muted">
            Scored 1–5 for both sides and ranked by overall fit (60% Arc, 40% partner). Edit any parameters and the scores update. Pick one hero and two
            alternatives for the proposal.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" disabled={pending} onClick={() => start(async () => (await addDefaultModels(partnerId), router.refresh()))}>
            Add usual models for {CATEGORIES[category].label.toLowerCase()}
          </button>
          <select className="input w-auto" value={newType} onChange={(e) => setNewType(e.target.value as CommercialModelType)}>
            {(Object.keys(MODEL_TYPES) as CommercialModelType[]).map((t) => (
              <option key={t} value={t}>
                {MODEL_TYPES[t].label}
              </option>
            ))}
          </select>
          <button className="btn-ghost" disabled={pending} onClick={() => start(async () => (await addModel(partnerId, newType), router.refresh()))}>
            Add
          </button>
        </div>
      </div>

      {suggested.length > 0 && (
        <p className="text-xs text-muted">
          Brief suggests: {suggested.map((s) => MODEL_TYPES[s as CommercialModelType]?.label ?? s).join(", ")}. Usual for this category:{" "}
          {DEFAULT_MODELS[category].map((t) => MODEL_TYPES[t].label).join(", ")}.
        </p>
      )}

      {models.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead className="border-b border-line">
              <tr>
                <th className="th">#</th>
                <th className="th">Model</th>
                {CRITERIA.map((c) => (
                  <th key={c.key} className="th text-center">
                    {c.label}
                  </th>
                ))}
                <th className="th text-center">Arc</th>
                <th className="th text-center">Partner</th>
                <th className="th text-center">Overall</th>
                <th className="th text-center">Hero</th>
                <th className="th text-center">Alt</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {models.map((m) => (
                <Row
                  key={m.id}
                  m={m}
                  editing={editing === m.id}
                  onEdit={() => setEditing(editing === m.id ? null : m.id)}
                  isHero={hero === m.id}
                  isAlt={alts.includes(m.id)}
                  onHero={() => select(m.id, alts.filter((a) => a !== m.id))}
                  onAlt={(on) => {
                    if (on && alts.length >= 2) return alert("Pick at most two alternatives. Untick one first.");
                    select(hero === m.id ? null : hero, on ? [...alts, m.id] : alts.filter((a) => a !== m.id));
                  }}
                  disabled={pending}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted">No models yet. Add the usual ones for this category to start.</p>
      )}
      <p className="text-xs text-muted">
        Hero: {models.find((m) => m.id === hero)?.label ?? "not picked"} · Alternatives: {models.filter((m) => alts.includes(m.id)).map((m) => m.label).join(", ") || "none"}
      </p>
    </div>
  );
}

function Row({
  m,
  editing,
  onEdit,
  isHero,
  isAlt,
  onHero,
  onAlt,
  disabled,
}: {
  m: ModelRow;
  editing: boolean;
  onEdit: () => void;
  isHero: boolean;
  isAlt: boolean;
  onHero: () => void;
  onAlt: (on: boolean) => void;
  disabled: boolean;
}) {
  const s = m.scores;
  return (
    <>
      <tr className={isHero ? "bg-[#F6EDE7]" : ""}>
        <td className="td text-muted">{m.rank ?? ""}</td>
        <td className="td">
          <div className="font-medium text-ink">{m.label || MODEL_TYPES[m.type].label}</div>
          <div className="max-w-64 text-xs text-muted">{s?.reason}</div>
        </td>
        {CRITERIA.map((c) => (
          <td key={c.key} className={`td text-center ${s ? tone(s[c.key]) : ""}`}>
            {s ? s[c.key].toFixed(1) : "—"}
          </td>
        ))}
        <td className="td text-center font-medium text-ink">{s?.arc.toFixed(1) ?? "—"}</td>
        <td className="td text-center font-medium text-ink">{s?.partner.toFixed(1) ?? "—"}</td>
        <td className="td text-center text-base font-bold text-accent">{s?.overall.toFixed(1) ?? "—"}</td>
        <td className="td text-center">
          <input type="radio" name="hero" checked={isHero} onChange={onHero} aria-label="Hero option" />
        </td>
        <td className="td text-center">
          <input type="checkbox" checked={isAlt} disabled={isHero} onChange={(e) => onAlt(e.target.checked)} aria-label="Alternative" />
        </td>
        <td className="td">
          <button className="btn-ghost py-1 text-xs" onClick={onEdit}>
            {editing ? "Close" : "Edit"}
          </button>
        </td>
      </tr>
      {editing && (
        <tr>
          <td colSpan={14} className="bg-bg p-4">
            <EditModel m={m} onDone={onEdit} />
          </td>
        </tr>
      )}
    </>
  );
}

function EditModel({ m, onDone }: { m: ModelRow; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [label, setLabel] = useState(m.label);
  const [params, setParams] = useState<Record<string, string>>(Object.fromEntries(Object.entries(m.parameters).map(([k, v]) => [k, String(v)])));
  const [summary, setSummary] = useState(m.partnerFacingSummary);
  const [auto, setAuto] = useState(true);
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="label">Label</label>
          <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        {PARAM_FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label">
              {f.label}
              {f.suffix ? ` (${f.suffix})` : f.prefix ? ` (${f.prefix})` : ""}
            </label>
            <input
              className="input"
              type={f.text ? "text" : "number"}
              step="any"
              value={params[f.key] ?? ""}
              onChange={(e) => setParams({ ...params, [f.key]: e.target.value })}
            />
          </div>
        ))}
      </div>
      <div>
        <label className="label">Partner-facing summary (goes in the proposal)</label>
        <textarea className="input min-h-16" value={summary} disabled={auto} onChange={(e) => setSummary(e.target.value)} />
        <label className="mt-1 flex items-center gap-2 text-xs">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Write it automatically from the parameters
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          className="btn-primary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await saveModel(m.id, { label, parameters: params as unknown as ModelParams, partnerFacingSummary: summary, autoSummary: auto });
              onDone();
              router.refresh();
            })
          }
        >
          Save & rescore
        </button>
        <button className="btn-ghost" onClick={onDone}>
          Cancel
        </button>
        <button
          className="btn-danger ml-auto"
          disabled={pending}
          onClick={() => {
            if (confirm("Remove this model?"))
              start(async () => {
                await deleteModel(m.id);
                router.refresh();
              });
          }}
        >
          Remove
        </button>
      </div>
    </div>
  );
}
