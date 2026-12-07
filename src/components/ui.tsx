import type { PartnerCategory, Stage } from "@prisma/client";
import { CATEGORIES, STAGES } from "@/lib/constants";

export function CategoryTag({ category, small }: { category: PartnerCategory; small?: boolean }) {
  const c = CATEGORIES[category];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${small ? "text-[11px]" : "text-xs"} font-medium`} style={{ color: c.color }}>
      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
      {c.label}
    </span>
  );
}

export function StageBadge({ stage }: { stage: Stage }) {
  const tone =
    stage === "LOST" || stage === "ENDED"
      ? "bg-[#F3E2DE] text-bad"
      : stage === "TRACKING" || stage === "MAINTAINING" || stage === "SIGNED" || stage === "RENEWED"
        ? "bg-[#DDE8E2] text-ok"
        : "bg-panel text-ink";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{STAGES[stage].label}</span>;
}

export function FitScore({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" title={`Fit ${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`h-1.5 w-3 rounded-full ${i <= Math.round(value) ? "bg-accent" : "bg-line"}`} />
      ))}
      <span className="ml-1 text-xs text-muted">{value.toFixed(1)}</span>
    </span>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="card">
      <div className="label">{label}</div>
      <div className="text-3xl font-bold text-ink">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}

export function Unverified({ verified }: { verified?: boolean }) {
  return verified ? (
    <span className="rounded-full bg-[#DDE8E2] px-2 py-0.5 text-[11px] font-medium text-ok">Verified</span>
  ) : (
    <span className="rounded-full bg-[#F4EBD6] px-2 py-0.5 text-[11px] font-medium text-warn">Unverified</span>
  );
}

export function NoKey({ feature }: { feature: string }) {
  return (
    <div className="panel text-sm">
      <div className="font-medium text-ink">Add your API key to use {feature}</div>
      <p className="mt-1 text-muted">
        AI features need an Anthropic API key. Add <code className="rounded bg-card px-1">ANTHROPIC_API_KEY</code> in your
        Vercel project settings (Settings → Environment Variables), then redeploy. Everything else works without it.
      </p>
    </div>
  );
}

export function ComingSoon({ title, phase, items }: { title: string; phase: number; items: string[] }) {
  return (
    <div>
      <PageHeader title={title} subtitle={`Arriving in Phase ${phase}.`} />
      <div className="card max-w-2xl">
        <div className="label">What this screen will do</div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
