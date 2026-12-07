"use client";
import { useState, useTransition } from "react";
import { draftLaunchKit, saveLaunchKit, writeLaunchKitWithAI } from "@/app/actions/launchKit";
import { NoKey, Unverified } from "@/components/ui";
import type { LaunchKit } from "@/lib/launchKit";
import { fmtDate } from "@/lib/format";

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost px-2 text-xs"
      onClick={async () => {
        await navigator.clipboard?.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}

const LISTS: [keyof Pick<LaunchKit, "keyMessages" | "promoIdeas" | "shoutAbout">, string][] = [
  ["keyMessages", "Key messages"],
  ["promoIdeas", "Promo ideas"],
  ["shoutAbout", "Things to shout about"],
];

export function KitEditor({ dealId, initial, aiEnabled }: { dealId: string; initial: LaunchKit | null; aiEnabled: boolean }) {
  const [kit, setKit] = useState<LaunchKit | null>(initial);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [showNoKey, setShowNoKey] = useState(false);
  const edit = (patch: Partial<LaunchKit>) => {
    setKit((k) => (k ? { ...k, ...patch, verified: patch.verified ?? k.verified } : k));
    setDirty(true);
  };
  const generate = (ai: boolean) => {
    if (kit && dirty && !confirm("Replace your unsaved edits with a new draft?")) return;
    if (ai && !aiEnabled) return setShowNoKey(true);
    setErr(null);
    start(async () => {
      if (ai) {
        const r = await writeLaunchKitWithAI(dealId);
        if (r.ok) setKit(r.data);
        else setErr(r.message);
      } else setKit(await draftLaunchKit(dealId));
      setDirty(false);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-secondary" disabled={pending} onClick={() => generate(false)}>
          {kit ? "New draft from template" : "Create draft"}
        </button>
        <button className="btn-primary" disabled={pending} onClick={() => generate(true)}>
          {pending ? "Writing…" : "Write with AI"}
        </button>
        {kit && (
          <span className="ml-auto flex items-center gap-2 text-xs text-muted">
            <Unverified verified={kit.verified} /> {kit.source === "ai" ? "AI draft" : "Template draft"} · saved {fmtDate(kit.updatedAt)}
          </span>
        )}
      </div>
      {showNoKey && <NoKey feature="Write with AI" />}
      {err && <p className="text-sm text-bad">{err}</p>}
      {!kit && !pending && <p className="text-sm text-muted">No launch kit yet. Create a draft to start; everything is editable.</p>}
      {kit && (
        <>
          <div className="card space-y-2">
            <div className="flex items-center justify-between">
              <label className="label mb-0">LinkedIn headline</label>
              <Copy text={kit.headline} />
            </div>
            <input className="input text-base font-bold" value={kit.headline} onChange={(e) => edit({ headline: e.target.value })} />
          </div>
          <div className="card space-y-2">
            <div className="flex items-center justify-between">
              <label className="label mb-0">LinkedIn post</label>
              <span className="flex items-center gap-2 text-xs text-muted">
                {kit.post.split(/\s+/).filter(Boolean).length} words <Copy text={kit.post} />
              </span>
            </div>
            <textarea className="input min-h-64 leading-relaxed" value={kit.post} onChange={(e) => edit({ post: e.target.value })} />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {LISTS.map(([k, label]) => (
              <div key={k} className="card space-y-2">
                <div className="flex items-center justify-between">
                  <label className="label mb-0">{label}</label>
                  <Copy text={kit[k].map((x) => `• ${x}`).join("\n")} />
                </div>
                <textarea className="input min-h-44 text-sm" value={kit[k].join("\n")} onChange={(e) => edit({ [k]: e.target.value.split("\n") } as Partial<LaunchKit>)} />
                <p className="text-[11px] text-muted">One per line.</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              className="btn-primary"
              disabled={pending || !dirty}
              onClick={() => start(async () => (await saveLaunchKit(dealId, { ...kit, keyMessages: kit.keyMessages.filter((x) => x.trim()), promoIdeas: kit.promoIdeas.filter((x) => x.trim()), shoutAbout: kit.shoutAbout.filter((x) => x.trim()) }), setDirty(false)))}
            >
              Save changes
            </button>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={kit.verified} onChange={(e) => edit({ verified: e.target.checked })} />
              I've checked this (facts, offer and tone)
            </label>
            <span className="text-xs text-muted">Public copy: never add revenue share, fees or other internal terms.</span>
          </div>
        </>
      )}
    </div>
  );
}
