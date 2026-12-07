import type { PartnerCategory, Stage } from "@prisma/client";

const LIVE: Stage[] = ["SIGNED", "TRACKING", "MAINTAINING", "RENEWED"];
/** Prisma filter for deals whose partner is live. */
export const LIVE_FILTER = { partner: { stage: { in: LIVE } } };

export type Metric = { metric: string; target: number; current: number };
export type CheckInSchedule = { cadence?: string; nextCheckIn?: string | null };
export type Improvement = { date: string; action: string; result?: string };

const DAY = 86400000;
const CADENCE_DAYS: Record<string, number> = { weekly: 7, fortnightly: 14, monthly: 30, quarterly: 91 };
export const cadenceDays = (c?: string) => CADENCE_DAYS[c ?? "monthly"] ?? 30;

export type MetricStatus = Metric & { ratio: number; expected: number; behind: boolean; ahead: boolean };
export type DealHealth = {
  metrics: MetricStatus[];
  elapsed: number; // 0..1 of the way from start to renewal
  daysToRenewal: number | null;
  checkInOverdue: boolean;
  nextCheckIn: Date | null;
  score: number; // average progress vs where we should be by now (1 = on track)
  status: "strong" | "on_track" | "weak";
  behindCount: number;
};

/**
 * A metric is "behind" when its progress is below 80% of where it should be by now,
 * assuming steady progress from the start date to the renewal (or end) date.
 */
export function dealHealth(d: {
  startDate: Date;
  endDate: Date | null;
  renewalDate: Date | null;
  successMetrics: unknown;
  checkInSchedule: unknown;
}, now = new Date()): DealHealth {
  const start = new Date(d.startDate).getTime();
  const endRef = d.renewalDate ?? d.endDate;
  const end = endRef ? new Date(endRef).getTime() : start + 365 * DAY;
  const elapsed = Math.max(0.05, Math.min(1, (now.getTime() - start) / Math.max(end - start, DAY)));
  const raw = (Array.isArray(d.successMetrics) ? d.successMetrics : []) as Metric[];
  const metrics = raw.map((m) => {
    const ratio = m.target > 0 ? m.current / m.target : 1;
    const expected = elapsed;
    return { ...m, ratio, expected, behind: ratio < expected * 0.8, ahead: ratio >= expected * 1.1 };
  });
  const score = metrics.length ? metrics.reduce((s, m) => s + Math.min(m.ratio / m.expected, 1.5), 0) / metrics.length : 1;
  const sched = (d.checkInSchedule ?? {}) as CheckInSchedule;
  const nextCheckIn = sched.nextCheckIn ? new Date(sched.nextCheckIn) : null;
  const behindCount = metrics.filter((m) => m.behind).length;
  return {
    metrics,
    elapsed,
    daysToRenewal: d.renewalDate ? Math.round((new Date(d.renewalDate).getTime() - now.getTime()) / DAY) : null,
    checkInOverdue: Boolean(nextCheckIn && nextCheckIn < now),
    nextCheckIn,
    score,
    status: score >= 0.95 ? "strong" : score < 0.65 ? "weak" : "on_track",
    behindCount,
  };
}

/** Rule-based improvement ideas for a metric that is behind. */
export function improvementIdeas(metric: string, category: PartnerCategory): string[] {
  const m = metric.toLowerCase();
  const ideas: string[] = [];
  if (m.includes("member") || m.includes("seat") || m.includes("sign")) {
    ideas.push("Run an Arc doctor talk or testing day on site to give members a reason to join now");
    ideas.push("Add a time-limited extra (e.g. a free retest) for sign-ups this month");
  }
  if (m.includes("redemption") || m.includes("code") || m.includes("qr") || m.includes("click")) {
    ideas.push("Move the code or QR to a higher-traffic spot (front desk, booking confirmation email, app)");
    ideas.push("Ask the partner to feature the offer in their next member newsletter");
  }
  if (m.includes("event")) ideas.push("Book the next event date now and co-promote it two weeks ahead");
  const byCat: Record<PartnerCategory, string> = {
    GYM_HEALTH_CLUB: "Brief front-desk and coaching staff so they can explain Arc in one line",
    EMPLOYER: "Get a senior sponsor to email staff, and run a lunch-and-learn",
    BENEFITS_PLATFORM: "Refresh the listing copy and hero image; ask for a featured slot",
    INSURER: "Agree a reminder in the rewards app at renewal time",
    FOOD_DRINK_BRAND: "Pair the offer with sampling at a partner gym testing day",
    LIFESTYLE_PERKS: "Host an exclusive members' evening with an Arc doctor",
    DIGITAL_CREATOR: "Agree a dedicated post or story series rather than a mention",
  };
  ideas.push(byCat[category]);
  return [...new Set(ideas)];
}
