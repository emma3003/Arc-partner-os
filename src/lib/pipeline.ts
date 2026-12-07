import type { Partner, PartnerCategory, Stage } from "@prisma/client";
import { DEFAULT_CLOSE_WEEKS, DEFAULT_MEMBERS_PER_DEAL, CATEGORY_KEYS } from "./constants";

export type StageEvent = { stage: Stage; at: string };

export function stageEvents(p: Pick<Partner, "stageHistory">): StageEvent[] {
  return Array.isArray(p.stageHistory) ? (p.stageHistory as unknown as StageEvent[]) : [];
}

/** First contact = first time the partner entered OUTREACH, else when it was created. */
export function firstContact(p: Pick<Partner, "stageHistory" | "createdAt">): Date {
  const ev = stageEvents(p).find((e) => e.stage === "OUTREACH");
  return ev ? new Date(ev.at) : new Date(p.createdAt);
}

export function signedAt(p: Pick<Partner, "stageHistory">): Date | null {
  const ev = stageEvents(p).find((e) => e.stage === "SIGNED");
  return ev ? new Date(ev.at) : null;
}

export type CloseAverage = { weeks: number; basis: "history" | "assumption"; n: number; range: [number, number] };

/** Average weeks from first contact to signed, per category. Uses real history once 2+ deals closed. */
export function closeAverages(partners: Pick<Partner, "category" | "stageHistory" | "createdAt">[]): Record<PartnerCategory, CloseAverage> {
  const out = {} as Record<PartnerCategory, CloseAverage>;
  for (const cat of CATEGORY_KEYS) {
    const durations = partners
      .filter((p) => p.category === cat)
      .map((p) => {
        const s = signedAt(p);
        return s ? (s.getTime() - firstContact(p).getTime()) / (7 * 86400000) : null;
      })
      .filter((d): d is number => d !== null && d > 0);
    const def = DEFAULT_CLOSE_WEEKS[cat];
    if (durations.length >= 2) {
      const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
      out[cat] = { weeks: Math.round(avg * 10) / 10, basis: "history", n: durations.length, range: [Math.min(...durations), Math.max(...durations)] };
    } else {
      out[cat] = { weeks: (def[0] + def[1]) / 2, basis: "assumption", n: durations.length, range: def };
    }
  }
  return out;
}

export function projectedClose(p: Pick<Partner, "category" | "stageHistory" | "createdAt" | "expectedCloseDate">, avgs: Record<PartnerCategory, CloseAverage>) {
  if (p.expectedCloseDate) return new Date(p.expectedCloseDate);
  return new Date(firstContact(p).getTime() + avgs[p.category].weeks * 7 * 86400000);
}

export const OPEN_STAGES: Stage[] = ["SOURCING", "BRIEFING", "OUTREACH", "NEGOTIATING"];
export const LIVE_STAGES: Stage[] = ["SIGNED", "TRACKING", "MAINTAINING", "RENEWED"];

const STAGE_PROBABILITY: Partial<Record<Stage, number>> = { SOURCING: 0.05, BRIEFING: 0.1, OUTREACH: 0.2, NEGOTIATING: 0.5 };
export const AVG_NET_PER_MEMBER = 254;

/** Weighted first-year revenue: members per deal × avg price × stage probability. */
export function pipelineValue(partners: Pick<Partner, "category" | "stage">[]) {
  return partners.reduce((sum, p) => sum + (STAGE_PROBABILITY[p.stage] ?? 0) * DEFAULT_MEMBERS_PER_DEAL[p.category] * AVG_NET_PER_MEMBER, 0);
}
