"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { OutreachOutcome, PartnerCategory, PartnerSource, Stage } from "@prisma/client";
import { CATEGORIES, CATEGORY_KEYS, OUTCOMES, STAGES, STAGE_KEYS } from "@/lib/constants";
import { CategoryTag, FitScore, StageBadge } from "@/components/ui";
import { fmtShort } from "@/lib/format";

export type Row = {
  id: string;
  name: string;
  category: PartnerCategory;
  location: string;
  fitScore: number;
  priorityRank: number | null;
  stage: Stage;
  source: PartnerSource;
  contact: string;
  contactKnown: boolean;
  lastActivity: string | null;
  lastOutcome: OutreachOutcome | null;
  nextStep: string;
};

type SortKey = "priority" | "name" | "fitScore" | "stage" | "lastActivity";

export function SourcingTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<PartnerCategory | "">("");
  const [stage, setStage] = useState<Stage | "">("");
  const [area, setArea] = useState("");
  const [hideClosed, setHideClosed] = useState(true);
  const [sort, setSort] = useState<SortKey>("priority");

  const filtered = useMemo(() => {
    const list = rows.filter(
      (r) =>
        (!q || `${r.name} ${r.contact} ${r.nextStep}`.toLowerCase().includes(q.toLowerCase())) &&
        (!cat || r.category === cat) &&
        (!stage || r.stage === stage) &&
        (!area || r.location.toLowerCase().includes(area.toLowerCase())) &&
        (!hideClosed || stage || !["LOST", "ENDED"].includes(r.stage)),
    );
    const cmp: Record<SortKey, (a: Row, b: Row) => number> = {
      priority: (a, b) => (a.priorityRank ?? 999) - (b.priorityRank ?? 999) || b.fitScore - a.fitScore,
      name: (a, b) => a.name.localeCompare(b.name),
      fitScore: (a, b) => b.fitScore - a.fitScore,
      stage: (a, b) => STAGE_KEYS.indexOf(a.stage) - STAGE_KEYS.indexOf(b.stage),
      lastActivity: (a, b) => (b.lastActivity ?? "").localeCompare(a.lastActivity ?? ""),
    };
    return list.sort(cmp[sort]);
  }, [rows, q, cat, stage, area, hideClosed, sort]);

  const Th = ({ k, children }: { k?: SortKey; children: React.ReactNode }) => (
    <th className="th">
      {k ? (
        <button className={`uppercase ${sort === k ? "text-ink" : ""}`} onClick={() => setSort(k)}>
          {children}
          {sort === k ? " ↓" : ""}
        </button>
      ) : (
        children
      )}
    </th>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="Search name, contact, next step…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value as PartnerCategory | "")}>
          <option value="">All categories</option>
          {CATEGORY_KEYS.map((c) => (
            <option key={c} value={c}>
              {CATEGORIES[c].label}
            </option>
          ))}
        </select>
        <select className="input w-auto" value={stage} onChange={(e) => setStage(e.target.value as Stage | "")}>
          <option value="">All stages</option>
          {STAGE_KEYS.map((s) => (
            <option key={s} value={s}>
              {STAGES[s].label}
            </option>
          ))}
        </select>
        <input className="input w-40" placeholder="Area, e.g. Soho" value={area} onChange={(e) => setArea(e.target.value)} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={hideClosed} onChange={(e) => setHideClosed(e.target.checked)} /> Hide lost & ended
        </label>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[980px]">
          <thead className="border-b border-line">
            <tr>
              <Th k="priority">#</Th>
              <Th k="name">Partner</Th>
              <Th>Category</Th>
              <Th>Area</Th>
              <Th k="fitScore">Fit</Th>
              <Th k="stage">Stage</Th>
              <Th>Primary contact</Th>
              <Th k="lastActivity">Last activity</Th>
              <Th>Next step</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-bg/60">
                <td className="td text-muted">{r.priorityRank ?? ""}</td>
                <td className="td">
                  <Link href={`/sourcing/${r.id}`} className="font-medium text-ink hover:text-accent">
                    {r.name}
                  </Link>
                  {r.source !== "MANUAL" && <div className="text-[11px] text-muted">{r.source === "AI_SUGGESTED" ? "AI suggested" : "Places"}</div>}
                </td>
                <td className="td">
                  <CategoryTag category={r.category} small />
                </td>
                <td className="td text-xs">{r.location}</td>
                <td className="td">
                  <FitScore value={r.fitScore} />
                </td>
                <td className="td">
                  <StageBadge stage={r.stage} />
                </td>
                <td className={`td text-xs ${r.contactKnown ? "" : "text-muted italic"}`}>{r.contact}</td>
                <td className="td text-xs">
                  {r.lastActivity ? fmtShort(r.lastActivity) : "—"}
                  {r.lastOutcome && <div className="text-muted">{OUTCOMES[r.lastOutcome]}</div>}
                </td>
                <td className="td max-w-56 text-xs">{r.nextStep}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && <p className="p-6 text-sm text-muted">No partners match these filters.</p>}
      </div>
      <p className="text-xs text-muted">
        {filtered.length} of {rows.length} partners
      </p>
    </div>
  );
}
