"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  saveArchetypeVersion,
  duplicateArchetype,
  setActiveArchetype,
  restoreArchetypeVersion,
  deleteArchetype,
  suggestPartners,
  type PartnerSuggestion,
} from "@/app/actions/archetype";
import { createPartner } from "@/app/actions/partners";
import { CategoryTag, NoKey, Unverified } from "@/components/ui";
import { fmtDate } from "@/lib/format";

const TRAIT_LABELS: Record<string, string> = {
  ageRange: "Age range",
  gender: "Gender",
  income: "Income",
  location: "Location",
  habits: "Habits",
  venues: "Venues",
  values: "Values",
  wearables: "Wearables",
  media: "Media",
  alreadyPaysFor: "Already pays for",
};

type Props = {
  archetype: { id: string; name: string; description: string; traits: Record<string, string[]>; isActive: boolean; version: number };
  all: { id: string; name: string; isActive: boolean }[];
  versions: { id: string; version: number; createdAt: string; name: string }[];
  aiEnabled: boolean;
};

export function ArchetypeEditor({ archetype, all, versions, aiEnabled }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(archetype.name);
  const [description, setDescription] = useState(archetype.description);
  const [traits, setTraits] = useState(archetype.traits);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [newGroup, setNewGroup] = useState("");
  const [saved, setSaved] = useState(false);
  const [suggestions, setSuggestions] = useState<PartnerSuggestion[] | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [aiError, setAiError] = useState<string | null>(null);
  const dirty = name !== archetype.name || description !== archetype.description || JSON.stringify(traits) !== JSON.stringify(archetype.traits);

  const addChip = (group: string) => {
    const v = (draft[group] ?? "").trim();
    if (!v) return;
    setTraits({ ...traits, [group]: [...(traits[group] ?? []), v] });
    setDraft({ ...draft, [group]: "" });
  };
  const removeChip = (group: string, i: number) => setTraits({ ...traits, [group]: traits[group].filter((_, j) => j !== i) });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {archetype.isActive ? (
              <span className="rounded-full bg-ink px-3 py-1 text-xs font-medium text-white">Active archetype</span>
            ) : (
              <button className="btn-secondary" disabled={pending} onClick={() => start(() => setActiveArchetype(archetype.id))}>
                Make active
              </button>
            )}
            <span className="text-xs text-muted">Version {archetype.version}</span>
          </div>
          <div>
            <label className="label">Name</label>
            <input className="input text-lg font-medium" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-40 leading-relaxed" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>

        <div className="card space-y-5">
          <h2 className="text-lg">Traits</h2>
          {[...Object.keys(TRAIT_LABELS).filter((k) => k in traits), ...Object.keys(traits).filter((k) => !(k in TRAIT_LABELS))].map((group) => (
            <div key={group}>
              <div className="label">{TRAIT_LABELS[group] ?? group}</div>
              <div className="flex flex-wrap items-center gap-2">
                {traits[group].map((t, i) => (
                  <span key={`${t}-${i}`} className="chip">
                    {t}
                    <button className="ml-1 text-muted hover:text-bad" onClick={() => removeChip(group, i)} aria-label={`Remove ${t}`}>
                      ×
                    </button>
                  </span>
                ))}
                <input
                  className="input w-36 py-1 text-xs"
                  placeholder="Add…"
                  value={draft[group] ?? ""}
                  onChange={(e) => setDraft({ ...draft, [group]: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addChip(group))}
                  onBlur={() => addChip(group)}
                />
              </div>
            </div>
          ))}
          <div className="flex gap-2">
            <input className="input w-56" placeholder="New trait group, e.g. Diet" value={newGroup} onChange={(e) => setNewGroup(e.target.value)} />
            <button
              className="btn-ghost"
              onClick={() => {
                if (newGroup.trim()) setTraits({ ...traits, [newGroup.trim()]: [] });
                setNewGroup("");
              }}
            >
              Add group
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            className="btn-primary"
            disabled={!dirty || pending}
            onClick={() =>
              start(async () => {
                await saveArchetypeVersion(archetype.id, { name, description, traits });
                setSaved(true);
                router.refresh();
              })
            }
          >
            Save as new version
          </button>
          <button
            className="btn-secondary"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const id = await duplicateArchetype(archetype.id);
                router.push(`/archetype?id=${id}`);
              })
            }
          >
            Duplicate as new cohort
          </button>
          {all.length > 1 && (
            <button
              className="btn-danger"
              disabled={pending}
              onClick={() => {
                if (confirm("Delete this archetype and its history?"))
                  start(async () => {
                    await deleteArchetype(archetype.id);
                    router.push("/archetype");
                  });
              }}
            >
              Delete
            </button>
          )}
          {saved && !dirty && <span className="self-center text-sm text-ok">Saved.</span>}
        </div>

        <div className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg">Suggest partners for this archetype</h2>
              <p className="text-sm text-muted">AI ideas by category, each with a reason. Add any to Sourcing with one click.</p>
            </div>
            <button
              className="btn-primary"
              disabled={pending || !aiEnabled}
              onClick={() =>
                start(async () => {
                  setAiError(null);
                  const r = await suggestPartners(archetype.id);
                  if (r.ok) setSuggestions(r.data.suggestions);
                  else setAiError(r.message);
                })
              }
            >
              {pending ? "Thinking…" : "Suggest partners"}
            </button>
          </div>
          {!aiEnabled && <NoKey feature="partner suggestions" />}
          {aiError && <p className="text-sm text-bad">{aiError}</p>}
          {suggestions && (
            <div className="divide-y divide-line">
              {suggestions.map((s) => (
                <div key={s.name} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div className="max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-ink">{s.name}</span>
                      <CategoryTag category={s.category} small />
                      <Unverified />
                    </div>
                    <div className="text-xs text-muted">
                      {s.subcategory} · {s.location} · target: {s.roleToTarget}
                    </div>
                    <p className="mt-1 text-sm">{s.reason}</p>
                  </div>
                  <button
                    className="btn-secondary"
                    disabled={added.has(s.name)}
                    onClick={() =>
                      start(async () => {
                        await createPartner({
                          name: s.name,
                          category: s.category,
                          subcategory: s.subcategory,
                          location: s.location,
                          source: "AI_SUGGESTED",
                          ownerNotes: `AI suggestion (unverified): ${s.reason}`,
                          suggestedRole: s.roleToTarget,
                        });
                        setAdded(new Set(added).add(s.name));
                      })
                    }
                  >
                    {added.has(s.name) ? "Added ✓" : "Add to Sourcing"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <aside className="space-y-4">
        <div className="card">
          <div className="label">Cohorts</div>
          <ul className="mt-2 space-y-1">
            {all.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/archetype?id=${a.id}`}
                  className={`block rounded-lg px-2 py-1.5 text-sm ${a.id === archetype.id ? "bg-panel font-medium text-ink" : "hover:bg-panel"}`}
                >
                  {a.name} {a.isActive && <span className="text-xs text-accent">· active</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <div className="label">Version history</div>
          <ul className="mt-2 space-y-2">
            {versions.map((v) => (
              <li key={v.id} className="flex items-center justify-between text-sm">
                <span>
                  v{v.version} <span className="text-xs text-muted">· {fmtDate(v.createdAt)}</span>
                </span>
                {v.version !== archetype.version && (
                  <button className="text-xs text-accent hover:underline" disabled={pending} onClick={() => start(() => restoreArchetypeVersion(v.id))}>
                    Restore
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
