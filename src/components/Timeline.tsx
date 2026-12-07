import Link from "next/link";
import type { PartnerCategory, Stage } from "@prisma/client";
import { CATEGORIES, STAGES } from "@/lib/constants";
import { fmtShort } from "@/lib/format";

export type TimelineRow = { id: string; name: string; category: PartnerCategory; stage: Stage; start: Date; end: Date; explicit: boolean };

export function Timeline({ rows }: { rows: TimelineRow[] }) {
  if (!rows.length) return <p className="text-sm text-muted">No open partners.</p>;
  const today = new Date();
  const min = new Date(Math.min(today.getTime() - 14 * 86400000, ...rows.map((r) => r.start.getTime())));
  const latest = Math.max(today.getTime() + 30 * 86400000, ...rows.map((r) => r.end.getTime()));
  const max = new Date(latest + (latest - min.getTime()) * 0.08);
  min.setDate(1);
  const span = max.getTime() - min.getTime();
  const pct = (d: Date) => ((d.getTime() - min.getTime()) / span) * 100;

  const months: Date[] = [];
  for (let d = new Date(min); d <= max; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(d);

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[760px]">
        <div className="relative ml-52 h-6 border-b border-line text-[11px] text-muted">
          {months.map((m) => (
            <span key={m.toISOString()} className="absolute top-0 border-l border-line pl-1" style={{ left: `${pct(m)}%` }}>
              {m.toLocaleDateString("en-GB", { month: "short", year: "2-digit" })}
            </span>
          ))}
        </div>
        <div className="relative">
          <div className="absolute bottom-0 top-0 z-10 ml-52 w-[calc(100%-13rem)]">
            <div className="absolute bottom-0 top-0 w-px bg-accent" style={{ left: `${pct(today)}%` }}>
              <span className="absolute -top-0 left-1 text-[10px] font-medium text-accent">Today</span>
            </div>
          </div>
          {rows.map((r) => {
            const color = CATEGORIES[r.category].color;
            const left = pct(r.start);
            const width = Math.max(pct(r.end) - left, 1.5);
            const overdue = r.end < today;
            return (
              <div key={r.id} className="flex items-center border-b border-line/50 py-1.5">
                <div className="w-52 shrink-0 pr-3">
                  <Link href={`/sourcing/${r.id}`} className="block truncate text-sm font-medium text-ink hover:text-accent">
                    {r.name}
                  </Link>
                  <div className="text-[11px] text-muted">
                    <span style={{ color }}>{CATEGORIES[r.category].label}</span> · {STAGES[r.stage].label}
                  </div>
                </div>
                <div className="relative h-6 flex-1">
                  <div
                    className="absolute top-1 h-4 rounded-full"
                    style={{ left: `${left}%`, width: `${width}%`, background: color, opacity: r.explicit ? 1 : 0.55 }}
                    title={`${fmtShort(r.start)} → ${fmtShort(r.end)}${r.explicit ? " (set by you)" : " (projected)"}`}
                  />
                  <span className="absolute top-1 whitespace-nowrap text-[10px] text-muted" style={{ left: `calc(${left + width}% + 4px)` }}>
                    {fmtShort(r.end)}
                    {overdue ? " · overdue" : ""}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
