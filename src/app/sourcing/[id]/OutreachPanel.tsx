"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { OutreachChannel, OutreachOutcome } from "@prisma/client";
import { deleteOutreach, saveOutreach } from "@/app/actions/partners";
import { CHANNELS, OUTCOMES } from "@/lib/constants";
import { fmtDate, toDateInput } from "@/lib/format";

type O = { id: string; contactId: string | null; channel: OutreachChannel; date: string; messageText: string | null; outcome: OutreachOutcome; followUpDate: string | null };

export function OutreachPanel({ partnerId, contacts, outreach }: { partnerId: string; contacts: { id: string; label: string }[]; outreach: O[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const last = outreach[0];
  const today = new Date();
  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg">Outreach</h2>
          <p className="text-xs text-muted">
            Status:{" "}
            {last ? (
              <>
                <b className="text-ink">{OUTCOMES[last.outcome]}</b> via {CHANNELS[last.channel]} on {fmtDate(last.date)}
                {last.followUpDate && (
                  <span className={new Date(last.followUpDate) < today ? " font-medium text-bad" : ""}> · follow up {fmtDate(last.followUpDate)}</span>
                )}
              </>
            ) : (
              "not contacted yet"
            )}
          </p>
        </div>
        <button className="btn-secondary" onClick={() => setEditing("new")}>
          Log outreach
        </button>
      </div>
      <div className="space-y-2">
        {editing === "new" && <OutreachForm partnerId={partnerId} contacts={contacts} onDone={() => setEditing(null)} />}
        {outreach.map((o) =>
          editing === o.id ? (
            <OutreachForm key={o.id} partnerId={partnerId} contacts={contacts} item={o} onDone={() => setEditing(null)} />
          ) : (
            <div key={o.id} className="flex items-start justify-between gap-2 rounded-xl border border-line/70 p-3 text-sm">
              <div>
                <div className="font-medium text-ink">
                  {fmtDate(o.date)} · {CHANNELS[o.channel]} · {OUTCOMES[o.outcome]}
                </div>
                <div className="text-xs text-muted">
                  {contacts.find((c) => c.id === o.contactId)?.label ?? "No contact"}
                  {o.followUpDate && ` · follow up ${fmtDate(o.followUpDate)}`}
                </div>
                {o.messageText && <p className="mt-1 whitespace-pre-wrap">{o.messageText}</p>}
              </div>
              <button className="btn-ghost py-1 text-xs" onClick={() => setEditing(o.id)}>
                Edit
              </button>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

function OutreachForm({ partnerId, contacts, item, onDone }: { partnerId: string; contacts: { id: string; label: string }[]; item?: O; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3 rounded-xl bg-bg p-3 sm:grid-cols-2"
      action={(fd) =>
        start(async () => {
          await saveOutreach(partnerId, fd);
          onDone();
          router.refresh();
        })
      }
    >
      {item && <input type="hidden" name="id" value={item.id} />}
      <div>
        <label className="label">Date</label>
        <input name="date" type="date" required defaultValue={toDateInput(item?.date ?? new Date())} className="input" />
      </div>
      <div>
        <label className="label">Channel</label>
        <select name="channel" defaultValue={item?.channel ?? "EMAIL"} className="input">
          {(Object.keys(CHANNELS) as OutreachChannel[]).map((c) => (
            <option key={c} value={c}>
              {CHANNELS[c]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Contact</label>
        <select name="contactId" defaultValue={item?.contactId ?? contacts[0]?.id ?? ""} className="input">
          <option value="">—</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Outcome</label>
        <select name="outcome" defaultValue={item?.outcome ?? "NO_REPLY"} className="input">
          {(Object.keys(OUTCOMES) as OutreachOutcome[]).map((o) => (
            <option key={o} value={o}>
              {OUTCOMES[o]}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label">Message / reply</label>
        <textarea name="messageText" defaultValue={item?.messageText ?? ""} className="input min-h-20" />
      </div>
      <div>
        <label className="label">Follow-up date</label>
        <input name="followUpDate" type="date" defaultValue={toDateInput(item?.followUpDate)} className="input" />
      </div>
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
        <button className="btn-primary" disabled={pending}>
          Save
        </button>
        <button type="button" className="btn-ghost" onClick={onDone}>
          Cancel
        </button>
        {item && (
          <button
            type="button"
            className="btn-danger ml-auto"
            onClick={() =>
              start(async () => {
                await deleteOutreach(item.id);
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
  );
}
