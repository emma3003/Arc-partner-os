"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { CommercialModelType } from "@prisma/client";
import { generateBrief, saveBrief } from "@/app/actions/briefs";
import { BRIEF_FIELDS, type BriefData, type BriefFieldKey } from "@/lib/brief";
import { MODEL_TYPES } from "@/lib/models";
import { NoKey, Unverified } from "@/components/ui";

export function BriefEditor({ partnerId, initial, aiEnabled, notes }: { partnerId: string; initial: BriefData; aiEnabled: boolean; notes: string | null }) {
  const router = useRouter();
  const [b, setB] = useState<BriefData>(initial);
  const [pending, start] = useTransition();
  const [generating, setGenerating] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = JSON.stringify(b) !== JSON.stringify(initial);

  const set = <K extends keyof BriefData>(k: K, v: BriefData[K]) => setB((prev) => ({ ...prev, [k]: v }));
  const label = (k: BriefFieldKey) => BRIEF_FIELDS.find((f) => f.key === k)!.label;

  const sec = (k: BriefFieldKey) => ({
    title: label(k),
    verified: Boolean(b.verified[k]),
    onVerify: (v: boolean) => set("verified", { ...b.verified, [k]: v }),
  });

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-xl text-sm">
          <div className="font-medium text-ink">Generate brief with AI</div>
          <p className="text-muted">Researches the web and drafts every field with sources. Nothing is saved until you press Save, and every field starts unverified.</p>
        </div>
        <button
          className="btn-primary"
          disabled={!aiEnabled || generating}
          onClick={async () => {
            setGenerating(true);
            setMsg(null);
            const r = await generateBrief(partnerId);
            setGenerating(false);
            if (!r.ok) return setMsg({ ok: false, text: r.message });
            setB({ ...r.data, verified: {} });
            setMsg({ ok: true, text: "Draft ready. Review each field, tick what you've checked, then Save." });
          }}
        >
          {generating ? "Researching… (up to a minute)" : "Generate brief"}
        </button>
        {!aiEnabled && (
          <div className="w-full">
            <NoKey feature="AI briefs" />
          </div>
        )}
        {msg && <p className={`w-full text-sm ${msg.ok ? "text-ok" : "text-bad"}`}>{msg.text}</p>}
      </div>

      {notes && (
        <div className="panel text-sm">
          <div className="label">Your notes on this partner</div>
          {notes}
        </div>
      )}

      <Section {...sec("introBlurb")}>
        <textarea className="input min-h-20" value={b.introBlurb} onChange={(e) => set("introBlurb", e.target.value)} />
      </Section>
      <Section {...sec("history")}>
        <textarea className="input min-h-24" value={b.history} onChange={(e) => set("history", e.target.value)} />
      </Section>
      <Section {...sec("currentAndPastPartners")}>
        <ListEditor items={b.currentAndPastPartners} onChange={(v) => set("currentAndPastPartners", v)} placeholder="e.g. Hyrox (training studio)" />
      </Section>
      <Section {...sec("recentNews")}>
        <div className="space-y-2">
          {b.recentNews.map((n, i) => (
            <div key={i} className="flex flex-wrap gap-2">
              <input
                className="input flex-1"
                placeholder="Headline"
                value={n.title}
                onChange={(e) => set("recentNews", b.recentNews.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
              />
              <input
                className="input flex-1"
                placeholder="https://"
                value={n.url}
                onChange={(e) => set("recentNews", b.recentNews.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
              />
              {n.url && (
                <a href={n.url} target="_blank" rel="noreferrer" className="btn-ghost">
                  Open
                </a>
              )}
              <button className="btn-ghost" onClick={() => set("recentNews", b.recentNews.filter((_, j) => j !== i))}>
                ×
              </button>
            </div>
          ))}
          <button className="btn-secondary" onClick={() => set("recentNews", [...b.recentNews, { title: "", url: "" }])}>
            Add headline
          </button>
        </div>
      </Section>
      <Section {...sec("brandPillars")}>
        <ListEditor items={b.brandPillars} onChange={(v) => set("brandPillars", v)} placeholder="e.g. Performance" />
      </Section>
      <Section {...sec("mutualBenefits")}>
        <div className="grid gap-3 md:grid-cols-3">
          {(
            [
              ["arc", "For Arc"],
              ["partner", "For the partner"],
              ["members", "For their members"],
            ] as const
          ).map(([k, l]) => (
            <div key={k}>
              <label className="label">{l}</label>
              <textarea
                className="input min-h-28"
                value={b.mutualBenefits[k] ?? ""}
                onChange={(e) => set("mutualBenefits", { ...b.mutualBenefits, [k]: e.target.value })}
              />
            </div>
          ))}
        </div>
      </Section>
      <Section {...sec("suggestedCommercialModels")}>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(MODEL_TYPES) as CommercialModelType[]).map((t) => {
            const on = b.suggestedCommercialModels.includes(t);
            return (
              <button
                key={t}
                className={`chip ${on ? "bg-ink text-white" : ""}`}
                onClick={() => set("suggestedCommercialModels", on ? b.suggestedCommercialModels.filter((x) => x !== t) : [...b.suggestedCommercialModels, t])}
              >
                {MODEL_TYPES[t].label}
              </button>
            );
          })}
        </div>
      </Section>
      <Section {...sec("risks")}>
        <ListEditor items={b.risks} onChange={(v) => set("risks", v)} placeholder="e.g. Existing testing partner" />
      </Section>

      <div className="card space-y-3">
        <h2 className="text-base">Sources</h2>
        <ListEditor items={b.sources} onChange={(v) => set("sources", v)} placeholder="https://" links />
      </div>

      <div className="sticky bottom-4 flex items-center gap-3 rounded-full bg-card/95 p-2 pl-4 shadow-sm ring-1 ring-line backdrop-blur">
        <span className="text-sm text-muted">{dirty ? "Unsaved changes" : "All changes saved"}</span>
        <button
          className="btn-primary ml-auto"
          disabled={!dirty || pending}
          onClick={() =>
            start(async () => {
              await saveBrief(partnerId, b);
              router.refresh();
            })
          }
        >
          {pending ? "Saving…" : "Save brief"}
        </button>
      </div>
    </div>
  );
}

function ListEditor({ items, onChange, placeholder, links }: { items: string[]; onChange: (v: string[]) => void; placeholder: string; links?: boolean }) {
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex gap-2">
          <input className="input" value={it} placeholder={placeholder} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
          {links && it.startsWith("http") && (
            <a href={it} target="_blank" rel="noreferrer" className="btn-ghost">
              Open
            </a>
          )}
          <button className="btn-ghost" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove">
            ×
          </button>
        </div>
      ))}
      <button className="btn-secondary" onClick={() => onChange([...items, ""])}>
        Add
      </button>
    </div>
  );
}

function Section({ title, verified, onVerify, children }: { title: string; verified: boolean; onVerify: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base">{title}</h2>
        <div className="flex items-center gap-3">
          <Unverified verified={verified} />
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={verified} onChange={(e) => onVerify(e.target.checked)} />
            I&apos;ve checked this
          </label>
        </div>
      </div>
      {children}
    </div>
  );
}
