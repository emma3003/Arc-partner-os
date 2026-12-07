import type { PartnerCategory, Stage, Relationship, OutreachChannel, OutreachOutcome } from "@prisma/client";

export const CATEGORIES: Record<PartnerCategory, { label: string; color: string }> = {
  GYM_HEALTH_CLUB: { label: "Gym / health club", color: "#A24E2E" },
  EMPLOYER: { label: "Employer", color: "#2F5D4A" },
  BENEFITS_PLATFORM: { label: "Benefits platform", color: "#3F7A62" },
  INSURER: { label: "Insurer", color: "#3B5B8C" },
  FOOD_DRINK_BRAND: { label: "Food & drink brand", color: "#9C3D6B" },
  LIFESTYLE_PERKS: { label: "Lifestyle & perks", color: "#8A6A1F" },
  DIGITAL_CREATOR: { label: "Digital / creator", color: "#6B4E8A" },
};
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as PartnerCategory[];

export const STAGES: Record<Stage, { label: string }> = {
  SOURCING: { label: "Sourcing" },
  BRIEFING: { label: "Briefing" },
  OUTREACH: { label: "Outreach" },
  NEGOTIATING: { label: "Negotiating" },
  SIGNED: { label: "Signed" },
  TRACKING: { label: "Tracking" },
  MAINTAINING: { label: "Maintaining" },
  RENEWED: { label: "Renewed" },
  ENDED: { label: "Ended" },
  LOST: { label: "Lost" },
};
export const STAGE_KEYS = Object.keys(STAGES) as Stage[];

/** Columns shown on the dashboard Kanban board. */
export const BOARD_STAGES: Stage[] = ["SOURCING", "BRIEFING", "OUTREACH", "NEGOTIATING", "TRACKING", "MAINTAINING"];

export const RELATIONSHIPS: Record<Relationship, string> = { COLD: "Cold", WARM: "Warm", PERSONAL: "Personal" };
export const CHANNELS: Record<OutreachChannel, string> = {
  LINKEDIN: "LinkedIn",
  EMAIL: "Email",
  INTRO: "Intro",
  EVENT: "Event",
  CALL: "Call",
};
export const OUTCOMES: Record<OutreachOutcome, string> = {
  NO_REPLY: "No reply",
  REPLIED: "Replied",
  MEETING: "Meeting",
  DECLINED: "Declined",
};

/** Assumed weeks to close per category (min, max). Replaced by real averages once deals close. */
export const DEFAULT_CLOSE_WEEKS: Record<PartnerCategory, [number, number]> = {
  GYM_HEALTH_CLUB: [4, 8],
  BENEFITS_PLATFORM: [6, 10],
  EMPLOYER: [8, 16],
  LIFESTYLE_PERKS: [12, 24],
  INSURER: [26, 52],
  FOOD_DRINK_BRAND: [4, 10],
  DIGITAL_CREATOR: [2, 6],
};

/** Rough pipeline value assumptions (members a typical deal brings in year one). */
export const DEFAULT_MEMBERS_PER_DEAL: Record<PartnerCategory, number> = {
  GYM_HEALTH_CLUB: 60,
  EMPLOYER: 120,
  BENEFITS_PLATFORM: 250,
  INSURER: 400,
  FOOD_DRINK_BRAND: 40,
  LIFESTYLE_PERKS: 150,
  DIGITAL_CREATOR: 50,
};

export const ARC = {
  foundingPrice: 299,
  standardPrice: 349,
  monthlyBilledAnnually: 24.92,
  retestFrom: 39,
};

export const EVENT_TYPES: Record<import("@prisma/client").EventType, { label: string; color: string }> = {
  RUN_CLUB: { label: "Run club", color: "#A24E2E" },
  HYROX: { label: "Hyrox", color: "#1B1A17" },
  TALK: { label: "Talk", color: "#3B5B8C" },
  CONFERENCE: { label: "Conference", color: "#6B4E8A" },
  NETWORKING: { label: "Networking", color: "#8A6A1F" },
  AWARDS: { label: "Awards", color: "#9C3D6B" },
  PARTNER_ACTIVATION: { label: "Partner activation", color: "#2F5D4A" },
};
