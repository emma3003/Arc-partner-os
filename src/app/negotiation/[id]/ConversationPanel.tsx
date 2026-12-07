"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Stage } from "@prisma/client";
import { deleteConversation, markLost, saveConversation } from "@/app/actions/negotiation";
import { fmtDate, toDateInput } from "@/lib/format";

type Conv = { id: string; date: string; type: string; summary: string; nextStep: string | null };
const TYPES = ["Call", "Meeting", "Email thread", "Video call", "Event chat", "Intro call"];

export function ConversationPanel({ partnerId, stage, conversations }: { partnerId: string; stage: Stage; conversations: Conv[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [lostOpen, setLostOpen] = useState(false);
  const [reason, setReason] = useState("");

  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg">
          Conversation log <span className="text-sm font-normal text-muted">· {conversations.length} so far</span>
        </h2>
        <div className="flex gap-2">
          {stage !== "LOST" && (
            <button className="btn-ghost text-bad" onClick={() => setLostOpen(!lostOpen)}>
              Mark as lost
            </button>
          )}
          <button className="btn-secondary" onClick={() => setEditing("new")}>
            Log conversation
          </button>
        </div>
      </div>
      {lostOpen && (
        <div className="flex flex-wrap gap-2 rounded-xl bg-[#F3E2DE] p-3">
          <input className="input flex-1" placeholder="Why was it lost? (feeds Analytics)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button
            className="btn-primary bg-bad"
            disabled={!reason.trim() || pending}
            onClick={() =>
              start(async () => {
                await markLost(partnerId, reason);
                setLostOpen(false);
                router.refresh();
              })
            }
          >
            Confirm lost
          </button>
        </div>
      )}
      {editing === "new" && <ConvForm partnerId={partnerId} onDone={() => setEditing(null)} />}
      {conversations.map((c) =>
        editing === c.id ? (
          <ConvForm key={c.id} partnerId={partnerId} c={c} onDone={() => setEditing(null)} />
        ) : (
          <div key={c.id} className="flex items-start justify-between gap-2 rounded-xl border border-line/70 p-3 text-sm">
            <div>
              <div className="font-medium text-ink">
                {fmtDate(c.date)} · {c.type}
              </div>
              <p className="mt-1 whitespace-pre-wrap">{c.summary}</p>
              {c.nextStep && <div className="mt-1 text-xs text-muted">Next: {c.nextStep}</div>}
            </div>
            <button className="btn-ghost py-1 text-xs" onClick={() => setEditing(c.id)}>
              Edit
            </button>
          </div>
        ),
      )}
      {!conversations.length && editing !== "new" && <p className="text-sm text-muted">No conversations logged yet.</p>}
    </div>
  );
}

function ConvForm({ partnerId, c, onDone }: { partnerId: string; c?: Conv; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3 rounded-xl bg-bg p-3 sm:grid-cols-3"
      action={(fd) =>
        start(async () => {
          await saveConversation(partnerId, fd);
          onDone();
          router.refresh();
        })
      }
    >
      {c && <input type="hidden" name="id" value={c.id} />}
      <div>
        <label className="label">Date</label>
        <input type="date" name="date" required className="input" defaultValue={toDateInput(c?.date ?? new Date())} />
      </div>
      <div>
        <label className="label">Type</label>
        <select name="type" className="input" defaultValue={c?.type ?? "Call"}>
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Next step</label>
        <input name="nextStep" className="input" defaultValue={c?.nextStep ?? ""} />
      </div>
      <div className="sm:col-span-3">
        <label className="label">Summary</label>
        <textarea name="summary" required className="input min-h-20" defaultValue={c?.summary ?? ""} />
      </div>
      <div className="flex gap-2 sm:col-span-3">
        <button className="btn-primary" disabled={pending}>
          Save
        </button>
        <button type="button" className="btn-ghost" onClick={() => onDone()}>
          Cancel
        </button>
        {c && (
          <button
            type="button"
            className="btn-danger ml-auto"
            onClick={() =>
              start(async () => {
                await deleteConversation(c.id);
                onDone();
                router.refresh();
              })
            }
          >
            Delete
          </button>
        )}
      </div>
    </form>
  )
}
