"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addSnapshot, deleteSnapshot, logCheckIn, saveMetrics, setCheckInSchedule } from "@/app/actions/deals";
import type { Metric } from "@/lib/deals";
import { fmtDate, fmtGBP, toDateInput } from "@/lib/format";

export function MetricsEditor({ dealId, metrics }: { dealId: string; metrics: Metric[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(metrics);
  if (!open)
    return (
      <button className="btn-ghost -ml-3 text-xs" onClick={() => setOpen(true)}>
        Edit metrics
      </button>
    );
  return (
    <div className="space-y-2 rounded-xl bg-bg p-3">
      <div className="grid grid-cols-[1fr_90px_90px_32px] gap-2 text-xs text-muted">
        <span>Metric</span>
        <span>Target</span>
        <span>Current</span>
        <span />
      </div>
      {rows.map((m, i) => (
        <div key={i} className="grid grid-cols-[1fr_90px_90px_32px] gap-2">
          <input className="input" value={m.metric} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, metric: e.target.value } : x)))} />
          <input className="input" type="number" value={m.target} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, target: Number(e.target.value) } : x)))} />
          <input className="input" type="number" value={m.current} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, current: Number(e.target.value) } : x)))} />
          <button className="btn-ghost px-0" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
            ×
          </button>
        </div>
      ))}
      <p className="text-xs text-muted">Metrics named “Members acquired”, “Code redemptions” or “Events held” update automatically from snapshots.</p>
      <div className="flex gap-2">
        <button className="btn-secondary" onClick={() => setRows([...rows, { metric: "", target: 0, current: 0 }])}>
          Add metric
        </button>
        <button
          className="btn-primary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await saveMetrics(dealId, rows);
              setOpen(false);
              router.refresh();
            })
          }
        >
          Save
        </button>
        <button className="btn-ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export function CheckInPanel({ dealId, cadence, nextCheckIn, lastCheckIn, overdue }: { dealId: string; cadence: string; nextCheckIn: string | null; lastCheckIn: string | null; overdue: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const [c, setC] = useState(cadence);
  const [next, setNext] = useState(toDateInput(nextCheckIn));
  return (
    <div className={`card space-y-3 ${overdue ? "border-bad/50" : ""}`}>
      <h2 className="text-lg">Check-ins</h2>
      <div className="text-sm">
        Next: <b className={overdue ? "text-bad" : "text-ink"}>{fmtDate(nextCheckIn)}</b>
        {overdue && <span className="ml-2 rounded-full bg-[#F3E2DE] px-2 py-0.5 text-[11px] font-medium text-bad">⚠ Overdue</span>}
        <div className="text-xs text-muted">Last: {fmtDate(lastCheckIn)}</div>
      </div>
      <textarea className="input min-h-16" placeholder="What did you discuss? (saved to the conversation log)" value={note} onChange={(e) => setNote(e.target.value)} />
      <button
        className="btn-primary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            await logCheckIn(dealId, note);
            setNote("");
            router.refresh();
          })
        }
      >
        Log check-in today
      </button>
      <div className="flex gap-2 border-t border-line pt-3">
        <select className="input" value={c} onChange={(e) => setC(e.target.value)}>
          <option value="weekly">Weekly</option>
          <option value="fortnightly">Fortnightly</option>
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
        </select>
        <input className="input" type="date" value={next} onChange={(e) => setNext(e.target.value)} />
        <button className="btn-secondary" disabled={pending} onClick={() => start(async () => (await setCheckInSchedule(dealId, c, next), router.refresh()))}>
          Set
        </button>
      </div>
    </div>
  );
}

type Snap = { id: string; date: string; membersAcquired: number; codeRedemptions: number; revenue: number; eventsHeld: number; notes: string | null };

export function SnapshotPanel({ dealId, snapshots }: { dealId: string; snapshots: Snap[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg">Performance snapshots</h2>
        <button className="btn-secondary" onClick={() => setOpen(!open)}>
          Add snapshot
        </button>
      </div>
      {open && (
        <form
          className="grid gap-3 rounded-xl bg-bg p-3 sm:grid-cols-3"
          action={(fd) =>
            start(async () => {
              await addSnapshot(dealId, fd);
              setOpen(false);
              router.refresh();
            })
          }
        >
          <div>
            <label className="label">Date</label>
            <input name="date" type="date" required className="input" defaultValue={toDateInput(new Date())} />
          </div>
          <div>
            <label className="label">Members acquired</label>
            <input name="membersAcquired" type="number" className="input" defaultValue={0} />
          </div>
          <div>
            <label className="label">Code redemptions</label>
            <input name="codeRedemptions" type="number" className="input" defaultValue={0} />
          </div>
          <div>
            <label className="label">Revenue (£)</label>
            <input name="revenue" type="number" step="any" className="input" defaultValue={0} />
          </div>
          <div>
            <label className="label">Events held</label>
            <input name="eventsHeld" type="number" className="input" defaultValue={0} />
          </div>
          <div>
            <label className="label">Notes</label>
            <input name="notes" className="input" />
          </div>
          <div className="sm:col-span-3">
            <button className="btn-primary" disabled={pending}>
              Save snapshot
            </button>
          </div>
        </form>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px]">
          <thead className="border-b border-line">
            <tr>
              {["Date", "Members", "Redemptions", "Revenue", "Events", "Notes", ""].map((h) => (
                <th key={h} className="th">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {[...snapshots].reverse().map((s) => (
              <tr key={s.id}>
                <td className="td">{fmtDate(s.date)}</td>
                <td className="td tabular-nums">{s.membersAcquired}</td>
                <td className="td tabular-nums">{s.codeRedemptions}</td>
                <td className="td tabular-nums">{fmtGBP(s.revenue)}</td>
                <td className="td tabular-nums">{s.eventsHeld}</td>
                <td className="td text-xs text-muted">{s.notes}</td>
                <td className="td">
                  <button className="text-xs text-bad" onClick={() => confirm("Delete this snapshot?") && start(async () => (await deleteSnapshot(s.id), router.refresh()))}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
