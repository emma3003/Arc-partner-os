import type { MetricStatus } from "@/lib/deals";

/** Target vs current, with a tick showing where the metric should be by now. */
export function MetricBar({ m }: { m: MetricStatus }) {
  const pct = Math.min(m.ratio, 1) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-ink">{m.metric}</span>
        <span className="tabular-nums">
          <b className="text-ink">{m.current}</b> <span className="text-muted">/ {m.target}</span>
          {m.behind && <span className="chip-alert ml-2">Behind</span>}
          {m.ahead && <span className="chip-optimal ml-2">Ahead</span>}
        </span>
      </div>
      <div className="relative mt-2 h-1.5 rounded-full bg-panel">
        <div className={`h-full rounded-full ${m.behind ? "bg-bad" : "bg-ok"}`} style={{ width: `${pct}%` }} />
        <div className="absolute -top-1 h-4 w-0.5 bg-ink/60" style={{ left: `${Math.min(m.expected, 1) * 100}%` }} title="Where it should be by now" />
      </div>
    </div>
  );
}
