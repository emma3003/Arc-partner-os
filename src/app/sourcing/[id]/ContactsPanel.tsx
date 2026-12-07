"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Relationship } from "@prisma/client";
import { deleteContact, saveContact } from "@/app/actions/partners";
import { RELATIONSHIPS } from "@/lib/constants";

type C = {
  id: string;
  name: string | null;
  role: string | null;
  suggestedRole: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  isPrimary: boolean;
  relationship: Relationship;
  toVerify: boolean;
  notes: string | null;
};

export function ContactsPanel({ partnerId, contacts }: { partnerId: string; contacts: C[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg">Contacts</h2>
        <button className="btn-secondary" onClick={() => setEditing("new")}>
          Add contact
        </button>
      </div>
      <p className="mb-4 text-xs text-muted">
        Work details only, entered by hand or from compliant sources. Never scraped from LinkedIn. AI may only suggest a role to look for.
      </p>
      <div className="space-y-3">
        {editing === "new" && <ContactForm partnerId={partnerId} onDone={() => setEditing(null)} />}
        {contacts.map((c) =>
          editing === c.id ? (
            <ContactForm key={c.id} partnerId={partnerId} contact={c} onDone={() => setEditing(null)} />
          ) : (
            <div key={c.id} className="rounded-xl border border-line/70 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {c.name ? (
                      <span className="font-medium text-ink">{c.name}</span>
                    ) : (
                      <span className="font-medium italic text-muted">Find: {c.suggestedRole ?? "contact"}</span>
                    )}
                    {c.isPrimary && <span className="chip py-0.5">Primary</span>}
                    <span className="chip py-0.5">{RELATIONSHIPS[c.relationship]}</span>
                    {c.name && c.toVerify && <span className="rounded-full bg-[#F4EBD6] px-2 py-0.5 text-[11px] font-medium text-warn">To verify</span>}
                  </div>
                  {c.role && <div className="text-sm">{c.role}</div>}
                  {c.suggestedRole && c.name && <div className="text-xs text-muted">Suggested role: {c.suggestedRole}</div>}
                  <div className="mt-1 flex flex-wrap gap-3 text-xs">
                    {c.email && <a href={`mailto:${c.email}`} className="text-accent">{c.email}</a>}
                    {c.phone && <span>{c.phone}</span>}
                    {c.linkedinUrl && (
                      <a href={c.linkedinUrl} target="_blank" rel="noreferrer" className="text-accent">
                        LinkedIn
                      </a>
                    )}
                  </div>
                  {c.notes && <p className="mt-1 text-xs text-muted">{c.notes}</p>}
                </div>
                <button className="btn-ghost py-1 text-xs" onClick={() => setEditing(c.id)}>
                  Edit
                </button>
              </div>
            </div>
          ),
        )}
        {!contacts.length && editing !== "new" && <p className="text-sm text-muted">No contacts yet.</p>}
      </div>
    </div>
  );
}

function ContactForm({ partnerId, contact, onDone }: { partnerId: string; contact?: C; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3 rounded-xl bg-bg p-3 sm:grid-cols-2"
      action={(fd) =>
        start(async () => {
          await saveContact(partnerId, fd);
          onDone();
          router.refresh();
        })
      }
    >
      {contact && <input type="hidden" name="id" value={contact.id} />}
      <div>
        <label className="label">Suggested role to target</label>
        <input name="suggestedRole" defaultValue={contact?.suggestedRole ?? ""} className="input" placeholder="e.g. Head of Partnerships" />
      </div>
      <div>
        <label className="label">Name</label>
        <input name="name" defaultValue={contact?.name ?? ""} className="input" />
      </div>
      <div>
        <label className="label">Position</label>
        <input name="role" defaultValue={contact?.role ?? ""} className="input" />
      </div>
      <div>
        <label className="label">Relationship</label>
        <select name="relationship" defaultValue={contact?.relationship ?? "COLD"} className="input">
          {(Object.keys(RELATIONSHIPS) as Relationship[]).map((r) => (
            <option key={r} value={r}>
              {RELATIONSHIPS[r]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Work email</label>
        <input name="email" type="email" defaultValue={contact?.email ?? ""} className="input" />
      </div>
      <div>
        <label className="label">Work phone</label>
        <input name="phone" defaultValue={contact?.phone ?? ""} className="input" />
      </div>
      <div className="sm:col-span-2">
        <label className="label">LinkedIn URL (paste manually)</label>
        <input name="linkedinUrl" defaultValue={contact?.linkedinUrl ?? ""} className="input" />
      </div>
      <div className="sm:col-span-2">
        <label className="label">Notes</label>
        <textarea name="notes" defaultValue={contact?.notes ?? ""} className="input" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isPrimary" defaultChecked={contact?.isPrimary ?? false} /> Primary contact
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="toVerify" defaultChecked={contact?.toVerify ?? true} /> Details still to verify
      </label>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button className="btn-primary" disabled={pending}>
          Save contact
        </button>
        <button type="button" className="btn-ghost" onClick={onDone}>
          Cancel
        </button>
        {contact && (
          <button
            type="button"
            className="btn-danger ml-auto"
            onClick={() => {
              if (confirm("Permanently delete this contact's details? (UK GDPR erasure)"))
                start(async () => {
                  await deleteContact(contact.id);
                  onDone();
                  router.refresh();
                });
            }}
          >
            Delete contact
          </button>
        )}
      </div>
    </form>
  );
}
