"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { createPartnerFromForm } from "@/app/actions/partners";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/constants";

export function NewPartnerForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form
      className="card grid max-w-3xl gap-4 md:grid-cols-2"
      action={(fd) =>
        start(async () => {
          const id = await createPartnerFromForm(fd);
          router.push(`/sourcing/${id}`);
        })
      }
    >
      <div className="md:col-span-2">
        <label className="label">Name *</label>
        <input name="name" required className="input" />
      </div>
      <div>
        <label className="label">Category *</label>
        <select name="category" className="input" required defaultValue="GYM_HEALTH_CLUB">
          {CATEGORY_KEYS.map((c) => (
            <option key={c} value={c}>
              {CATEGORIES[c].label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Subcategory</label>
        <input name="subcategory" className="input" placeholder="e.g. Reformer Pilates" />
      </div>
      <div>
        <label className="label">Website</label>
        <input name="website" type="url" className="input" placeholder="https://" />
      </div>
      <div>
        <label className="label">Location / area</label>
        <input name="location" className="input" placeholder="e.g. Fitzrovia" />
      </div>
      <div>
        <label className="label">Fit score (0–5)</label>
        <input name="fitScore" type="number" min={0} max={5} step={0.1} defaultValue={3} className="input" />
      </div>
      <div>
        <label className="label">Role to target</label>
        <input name="suggestedRole" className="input" placeholder="e.g. Head of Partnerships" />
      </div>
      <div className="md:col-span-2">
        <label className="label">Notes</label>
        <textarea name="ownerNotes" className="input min-h-24" />
      </div>
      <div className="md:col-span-2">
        <button className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Add partner"}
        </button>
      </div>
    </form>
  );
}
