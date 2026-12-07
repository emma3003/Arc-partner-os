import type { CommercialModel, Conversation, Outreach, Partner, PartnerCategory, Stage } from "@prisma/client";
import { CATEGORIES, CATEGORY_KEYS, CHANNELS, STAGES } from "./constants";
import { MODEL_TYPES } from "./models";
import { closeAverages, signedAt, stageEvents } from "./pipeline";

/** Insights need at least this many data points to be shown. */
export const MIN_N = 3;

type P = Partner & { outreach: Outreach[]; conversations: Conversation[]; commercialModels: CommercialModel[] };

const REPLIED = new Set(["REPLIED", "MEETING", "DECLINED"]);
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export type Rate = { key: string; label: string; yes: number; n: number; rate: number };
export type Insight = { title: string; body: string; numbers: string; n: number };

export function computeAnalytics(partners: P[]) {
  const contacted = partners.filter((p) => p.outreach.length > 0);

  // Response rate by category (partners who replied / partners contacted)
  const byCategory: (Rate & { category: PartnerCategory })[] = CATEGORY_KEYS.map((c) => {
    const ps = contacted.filter((p) => p.category === c);
    const yes = ps.filter((p) => p.outreach.some((o) => REPLIED.has(o.outcome))).length;
    return { key: c, category: c, label: CATEGORIES[c].label, yes, n: ps.length, rate: pct(yes, ps.length) };
  }).filter((r) => r.n > 0);

  // Response rate by month (messages that got a reply / messages sent)
  const months = new Map<string, { yes: number; n: number; d: Date }>();
  for (const o of partners.flatMap((p) => p.outreach)) {
    const d = new Date(o.date.getFullYear(), o.date.getMonth(), 1);
    const k = d.toISOString().slice(0, 7);
    const m = months.get(k) ?? { yes: 0, n: 0, d };
    m.n++;
    if (REPLIED.has(o.outcome)) m.yes++;
    months.set(k, m);
  }
  const byMonth = [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, m]) => ({ key: k, label: m.d.toLocaleDateString("en-GB", { month: "short", year: "2-digit" }), yes: m.yes, n: m.n, rate: pct(m.yes, m.n) }));

  // Channel response
  const byChannel: Rate[] = Object.entries(CHANNELS)
    .map(([k, label]) => {
      const os = partners.flatMap((p) => p.outreach).filter((o) => o.channel === k);
      const yes = os.filter((o) => REPLIED.has(o.outcome)).length;
      return { key: k, label, yes, n: os.length, rate: pct(yes, os.length) };
    })
    .filter((r) => r.n > 0);

  // Won / lost
  const won = partners.filter((p) => signedAt(p));
  const lost = partners.filter((p) => p.stage === "LOST");

  // Conversations to close
  const convToClose = CATEGORY_KEYS.map((c) => {
    const ws = won.filter((p) => p.category === c);
    const avg = ws.length ? ws.reduce((s, p) => s + p.conversations.filter((x) => !signedAt(p) || x.date <= signedAt(p)!).length, 0) / ws.length : 0;
    return { category: c, label: CATEGORIES[c].label, avg: Math.round(avg * 10) / 10, n: ws.length };
  }).filter((r) => r.n > 0);
  const allConv = won.map((p) => p.conversations.filter((x) => x.date <= signedAt(p)!).length);
  const convOverall = allConv.length ? Math.round((allConv.reduce((a, b) => a + b, 0) / allConv.length) * 10) / 10 : 0;

  // Drop-off: the stage a lost partner was at before LOST
  const dropStages: Stage[] = ["SOURCING", "BRIEFING", "OUTREACH", "NEGOTIATING"];
  const dropOf = (p: Partner): Stage => {
    const ev = stageEvents(p).filter((e) => e.stage !== "LOST");
    return (ev[ev.length - 1]?.stage as Stage) ?? "SOURCING";
  };
  const dropoff = CATEGORY_KEYS.map((c) => {
    const ls = lost.filter((p) => p.category === c);
    const counts = Object.fromEntries(dropStages.map((s) => [s, ls.filter((p) => dropOf(p) === s).length])) as Record<Stage, number>;
    return { category: c, label: CATEGORIES[c].label, counts, n: ls.length };
  }).filter((r) => r.n > 0);

  // Win rate by hero model type (decided deals only)
  const decided = [...won, ...lost].filter((p) => p.commercialModels.some((m) => m.isHero));
  const heroTypes = [...new Set(decided.map((p) => p.commercialModels.find((m) => m.isHero)!.type))];
  const winByHero = heroTypes
    .map((t) => {
      const ps = decided.filter((p) => p.commercialModels.find((m) => m.isHero)!.type === t);
      const yes = ps.filter((p) => signedAt(p)).length;
      return { key: t, label: MODEL_TYPES[t].label, yes, n: ps.length, rate: pct(yes, ps.length) };
    })
    .sort((a, b) => b.rate - a.rate || b.n - a.n);

  // Time to close
  const close = closeAverages(partners);
  const timeToClose = CATEGORY_KEYS.map((c) => ({ category: c, label: CATEGORIES[c].label, ...close[c] }));

  // Insights (only with enough data)
  const candidates: Insight[] = [];
  const total = { yes: byCategory.reduce((s, r) => s + r.yes, 0), n: byCategory.reduce((s, r) => s + r.n, 0) };
  const qualCat = byCategory.filter((r) => r.n >= MIN_N).sort((a, b) => b.rate - a.rate);
  if (qualCat.length >= 2) {
    const best = qualCat[0];
    const worst = qualCat[qualCat.length - 1];
    candidates.push({
      title: `${best.label} reply most often`,
      body: `Of the types with ${MIN_N}+ partners contacted, ${best.label.toLowerCase()} replied most (${best.rate}%) and ${worst.label.toLowerCase()} least (${worst.rate}%). Overall: ${pct(total.yes, total.n)}%.`,
      numbers: `${best.yes} of ${best.n} replied`,
      n: best.n,
    });
  } else {
    byCategory.filter((r) => r.n < MIN_N).forEach((r) => candidates.push({ title: `${r.label} response rate`, body: "", numbers: "", n: r.n }));
  }
  const bestChannel = byChannel.filter((r) => r.n >= MIN_N).sort((a, b) => b.rate - a.rate)[0];
  if (bestChannel)
    candidates.push({ title: `${bestChannel.label} gets the best response`, body: `${bestChannel.rate}% of ${bestChannel.label.toLowerCase()} messages got a reply.`, numbers: `${bestChannel.yes} of ${bestChannel.n} messages`, n: bestChannel.n });
  const qualHero = winByHero.filter((r) => r.n >= MIN_N);
  if (qualHero.length)
    candidates.push({
      title: `${qualHero[0].label} wins most often as the hero model`,
      body: `When ${qualHero[0].label.toLowerCase()} led the proposal, ${qualHero[0].rate}% of decided deals were signed.`,
      numbers: `${qualHero[0].yes} of ${qualHero[0].n} decided deals`,
      n: qualHero[0].n,
    });
  else winByHero.forEach((r) => candidates.push({ title: `${r.label} win rate`, body: "", numbers: "", n: r.n }));
  const allDrops = dropoff.reduce((acc, r) => {
    for (const s of dropStages) acc[s] = (acc[s] ?? 0) + r.counts[s];
    return acc;
  }, {} as Record<string, number>);
  const topDrop = Object.entries(allDrops).sort((a, b) => b[1] - a[1])[0];
  candidates.push({
    title: topDrop ? `Most deals are lost at ${STAGES[topDrop[0] as Stage].label.toLowerCase()}` : "Where deals are lost",
    body: topDrop ? `${topDrop[1]} of ${lost.length} lost partners dropped out at ${STAGES[topDrop[0] as Stage].label.toLowerCase()}. ${topDrop[0] === "NEGOTIATING" ? "Check the lost reasons: terms and data requests come up most." : "More follow-ups or warmer intros could help."}` : "",
    numbers: topDrop ? `${topDrop[1]} of ${lost.length} lost` : "",
    n: lost.length,
  });
  if (allConv.length)
    candidates.push({ title: `It takes about ${convOverall} conversations to close`, body: `Signed partners had ${Math.min(...allConv)} to ${Math.max(...allConv)} conversations before signing.`, numbers: `${allConv.length} signed partners`, n: allConv.length });
  const hist = timeToClose.filter((t) => t.basis === "history").sort((a, b) => a.weeks - b.weeks);
  if (hist.length >= 2)
    candidates.push({
      title: `${hist[0].label} close fastest`,
      body: `${hist[0].label} took about ${hist[0].weeks} weeks from first contact to signing; ${hist[hist.length - 1].label} took ${hist[hist.length - 1].weeks}.`,
      numbers: `${hist[0].n} + ${hist[hist.length - 1].n} closed deals`,
      n: Math.min(hist[0].n, hist[hist.length - 1].n),
    });
  else candidates.push({ title: "Time to close by category", body: "", numbers: "", n: hist.reduce((s, h) => s + h.n, 0) });

  const insights = candidates.filter((c) => c.n >= MIN_N && c.body);
  const hiddenInsights = candidates.length - insights.length;

  return { byCategory, byMonth, byChannel, convToClose, convOverall, dropoff, dropStages, winByHero, timeToClose, insights, hiddenInsights, wonCount: won.length, lostCount: lost.length };
}

/** Seasonal windows: when members are most likely to join. */
const SEASONS = [
  { name: "January reset", month: 0, day: 1, why: "New Year health goals: the biggest sign-up window of the year" },
  { name: "Pre-summer", month: 4, day: 1, why: "People get in shape before summer; gyms and food brands push hard" },
  { name: "September restart", month: 8, day: 1, why: "Back-to-routine after summer; employers relaunch benefits" },
];
const CATEGORY_TIMING: Record<PartnerCategory, string> = {
  GYM_HEALTH_CLUB: "Gyms plan January campaigns in October. Avoid December, when teams are stretched.",
  EMPLOYER: "UK benefits budgets are set Oct–Feb for an April financial year. Pitch in autumn.",
  BENEFITS_PLATFORM: "Platforms refresh featured offers quarterly; ask when the next content slot closes.",
  INSURER: "Rewards programmes change slowly; start 6+ months ahead of any launch you want.",
  FOOD_DRINK_BRAND: "Menu and pack changes are locked months ahead; pitch January items by September.",
  LIFESTYLE_PERKS: "Perks teams refresh partner line-ups around January and September.",
  DIGITAL_CREATOR: "Creators book campaigns 4–8 weeks ahead; lock January content in November.",
};

export function timingSuggestions(partners: Pick<Partner, "category" | "stageHistory" | "createdAt">[], outreach: (Outreach & { partner: Pick<Partner, "category"> })[], now = new Date()) {
  const close = closeAverages(partners);
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return CATEGORY_KEYS.map((c) => {
    const weeks = close[c].weeks;
    const windows = SEASONS.map((s) => {
      let target = new Date(now.getFullYear(), s.month, s.day);
      if (target <= now) target = new Date(now.getFullYear() + 1, s.month, s.day);
      const startBy = new Date(target.getTime() - (weeks + 2) * 7 * 86400000); // +2 weeks to set up the launch
      return { ...s, target, startBy, late: startBy < now };
    }).sort((a, b) => +a.target - +b.target);
    // Best weekday from history, shown only with enough replies
    const os = outreach.filter((o) => o.partner.category === c);
    const byDay = days.map((d, i) => {
      const xs = os.filter((o) => o.date.getDay() === i);
      return { day: d, n: xs.length, yes: xs.filter((o) => REPLIED.has(o.outcome)).length };
    });
    const best = byDay.filter((d) => d.n >= MIN_N).sort((a, b) => b.yes / b.n - a.yes / a.n)[0];
    return {
      category: c,
      label: CATEGORIES[c].label,
      weeks,
      basis: close[c].basis,
      note: CATEGORY_TIMING[c],
      windows,
      bestDay: best ? { ...best, rate: pct(best.yes, best.n) } : null,
      outreachN: os.length,
    };
  });
}

/** Membership metrics grouped by month: attributed (partner channel) vs unattributed. */
export function membershipSeries(rows: { date: Date; signups: number; revenue: number; channel: string | null; partnerId: string | null }[]) {
  const isAttr = (r: { channel: string | null; partnerId: string | null }) => Boolean(r.partnerId) || Boolean(r.channel && !/^(unattributed|organic|direct|other)?$/i.test(r.channel.trim()));
  const months = new Map<string, { attributed: number; unattributed: number; revenue: number }>();
  for (const r of rows) {
    const k = `${r.date.getFullYear()}-${String(r.date.getMonth() + 1).padStart(2, "0")}`;
    const m = months.get(k) ?? { attributed: 0, unattributed: 0, revenue: 0 };
    if (isAttr(r)) m.attributed += r.signups;
    else m.unattributed += r.signups;
    m.revenue += r.revenue;
    months.set(k, m);
  }
  const series = [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, m]) => ({ month: k, ...m }));
  const byChannel = new Map<string, number>();
  for (const r of rows.filter(isAttr)) byChannel.set(r.channel ?? "Partner", (byChannel.get(r.channel ?? "Partner") ?? 0) + r.signups);
  const tot = series.reduce((s, m) => ({ a: s.a + m.attributed, u: s.u + m.unattributed, r: s.r + m.revenue }), { a: 0, u: 0, r: 0 });
  return { series, byChannel: [...byChannel.entries()].sort((a, b) => b[1] - a[1]), totals: tot };
}

