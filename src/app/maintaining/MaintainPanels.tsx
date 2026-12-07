"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addImprovement, endPartnership, renewDeal, saveHighlights, updateImprovementResult } from "@/app/actions/deals";
import type { Improvement } from "@/lib/deals";
import { fmtDate } from "@/lib/format";

export function HighlightsEditor({ dealId, highlights }: { dealId: string; highlights: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [text, setText] = useState(highlights.join("\n"));
  const dirty = text !== highlights.join("\n");
  return (
    <div>
      <label className="label">Wins to shout about (one per line, shown on the partner update)</label>
      <textarea className="input min-h-24" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. 40 members joined in the first month" />
      {dirty && (
        <button className="btn-secondary mt-2" disabled={pending} onClick={() => start(async () => (await saveHighlights(dealId, text.split("\n")), router.refresh()))}>
          Save highlights
        </button>
      )}
    </div>
  );
}

export function ImprovementPanel({ dealId, log }: { dealId: string; log: Improvement[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [action, setAction] = useState("");
  const [result, setResult] = useState("");
  return (
    <div className="space-y-2">
      <div className="label">Improvement history ({log.length})</div>
      {log.length === 0 && <p className="text-sm text-muted">Nothing tried yet.</p>}
      <ol className="space-y-2">
        {log.map((l, i) => (
          <li key={i} className="rounded-xl bg-bg p-3 text-sm">
            <div className="text-xs text-muted">{fmtDate(l.date)}</div>
            <div className="text-ink">{l.action}</div>
            <ResultField value={l.result ?? ""} onSave={(v) => start(async () => (await updateImprovementResult(dealId, i, v), router.refresh()))} />
          </li>
        ))}
      </ol>
      <div className="space-y-2 border-t border-line pt-3">
        <input className="input" placeholder="What are you trying?" value={action} onChange={(e) => setAction(e.target.value)} />
        <input className="input" placeholder="Result (optional, add later)" value={result} onChange={(e) => setResult(e.target.value)} />
        <button
          className="btn-secondary"
          disabled={pending || !action.trim()}
          onClick={() =>
            start(async () => {
              await addImprovement(dealId, action, result);
              setAction("");
              setResult("");
              router.refresh();
            })
          }
        >
          Log improvement
        </button>
      </div>
    </div>
  );
}

function ResultField({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  return (
    <div className="mt-1 flex gap-2">
      <input className="input py-1 text-xs" placeholder="Result" value={v} onChange={(e) => setV(e.target.value)} />
      {v !== value && (
        <button className="btn-ghost px-2 text-xs" onClick={() => onSave(v)}>
          Save
        </button>
      )}
    </div>
  );
}

export function RenewEnd({ dealId, endFirst }: { dealId: string; endFirst?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"" | "renew" | "end">("");
  const [months, setMonths] = useState(12);
  const [reason, setReason] = useState("");
  return (
    <div className="space-y-2 border-t border-line pt-3">
      <div className={`flex gap-2 ${endFirst ? "flex-row-reverse justify-end" : ""}`}>
        <button className="btn-secondary" onClick={() => setMode(mode === "renew" ? "" : "renew")}>
          Renew
        </button>
        <button className={endFirst ? "btn-primary" : "btn-ghost text-bad"} onClick={() => setMode(mode === "end" ? "" : "end")}>
          End partnership
        </button>
      </div>
      {mode === "renew" && (
        <div className="flex items-center gap-2 text-sm">
          Renew for
          <select className="input w-28" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            <option value={3}>3 months</option>
            <option value={6}>6 months</option>
            <option value={12}>12 months</option>
          </select>
          <button className="btn-primary" disabled={pending} onClick={() => start(async () => (await renewDeal(dealId, months), setMode(""), router.refresh()))}>
            Confirm
          </button>
        </div>
      )}
      {mode === "end" && (
        <div className="space-y-2">
          <input className="input" placeholder="Why are we ending it? (kept in the partner's notes)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button
            className="btn-primary"
            disabled={pending || !reason.trim()}
            onClick={() => confirm("End this partnership? It moves to Ended.") && start(async () => (await endPartnership(dealId, reason), router.refresh()))}
          >
            Confirm end
          </button>
        </div>
      )}
    </div>
  );
}
