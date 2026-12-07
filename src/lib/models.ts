import type { CommercialModelType, PartnerCategory } from "@prisma/client";
import { ARC, DEFAULT_MEMBERS_PER_DEAL } from "./constants";

export type ModelParams = {
  price?: number; // member price in £ per year
  discountPct?: number; // % off for the partner's members
  revSharePct?: number; // % of member price paid to partner
  feePerMember?: number; // £ paid to partner per member (affiliate)
  minimumVolume?: number; // members / seats
  seatPrice?: number; // £ per seat (bulk)
  length?: string; // e.g. "90 days", "12 months"
};

export const PARAM_FIELDS: { key: keyof ModelParams; label: string; suffix?: string; prefix?: string; text?: boolean }[] = [
  { key: "price", label: "Member price", prefix: "£" },
  { key: "discountPct", label: "Member discount", suffix: "%" },
  { key: "revSharePct", label: "Revenue share to partner", suffix: "%" },
  { key: "feePerMember", label: "Fee per member to partner", prefix: "£" },
  { key: "seatPrice", label: "Price per seat", prefix: "£" },
  { key: "minimumVolume", label: "Minimum volume" },
  { key: "length", label: "Length", text: true },
];

export const MODEL_TYPES: Record<CommercialModelType, { label: string; blurb: string; defaults: ModelParams }> = {
  PILOT: { label: "Pilot", blurb: "Time-boxed trial with clear success measures.", defaults: { price: 249, minimumVolume: 25, length: "90 days" } },
  MEMBER_DISCOUNT: { label: "Member discount", blurb: "Exclusive Arc rate for the partner's members.", defaults: { price: ARC.foundingPrice, discountPct: 15, length: "12 months" } },
  REVENUE_SHARE: { label: "Revenue share", blurb: "Partner earns a share of every membership they bring.", defaults: { price: ARC.foundingPrice, revSharePct: 15, length: "12 months" } },
  AFFILIATE_FEE: { label: "Affiliate fee", blurb: "Fixed fee per member via a tracked link or code.", defaults: { price: ARC.foundingPrice, feePerMember: 40, length: "12 months" } },
  BULK_SEATS: { label: "Bulk seats", blurb: "Partner buys memberships for its people.", defaults: { seatPrice: 239, minimumVolume: 50, length: "12 months" } },
  CO_MARKETING: { label: "Co-marketing", blurb: "Joint content, QR codes, in-venue promotion.", defaults: { price: ARC.foundingPrice, discountPct: 10, length: "6 months" } },
  EVENT_SPONSORSHIP: { label: "Event / talk", blurb: "Arc doctor talks, testing days or sampling events.", defaults: { price: ARC.foundingPrice, discountPct: 10, length: "1 event" } },
  BUNDLE: { label: "Bundle", blurb: "Arc packaged inside the partner's own offer.", defaults: { price: 269, revSharePct: 10, minimumVolume: 100, length: "12 months" } },
};

export const DEFAULT_MODELS: Record<PartnerCategory, CommercialModelType[]> = {
  GYM_HEALTH_CLUB: ["PILOT", "MEMBER_DISCOUNT", "REVENUE_SHARE", "EVENT_SPONSORSHIP"],
  EMPLOYER: ["BULK_SEATS", "PILOT", "MEMBER_DISCOUNT", "EVENT_SPONSORSHIP"],
  BENEFITS_PLATFORM: ["AFFILIATE_FEE", "MEMBER_DISCOUNT", "REVENUE_SHARE"],
  INSURER: ["MEMBER_DISCOUNT", "BULK_SEATS", "PILOT"],
  FOOD_DRINK_BRAND: ["CO_MARKETING", "EVENT_SPONSORSHIP", "MEMBER_DISCOUNT", "BUNDLE"],
  LIFESTYLE_PERKS: ["MEMBER_DISCOUNT", "BUNDLE", "REVENUE_SHARE", "EVENT_SPONSORSHIP"],
  DIGITAL_CREATOR: ["AFFILIATE_FEE", "CO_MARKETING", "MEMBER_DISCOUNT"],
};

export const CRITERIA = [
  { key: "arcRevenue", label: "Arc revenue / member", side: "arc" },
  { key: "volume", label: "Volume potential", side: "both" },
  { key: "partnerValue", label: "Partner value", side: "partner" },
  { key: "ease", label: "Ease to launch", side: "both" },
  { key: "trackability", label: "Trackability", side: "arc" },
  { key: "risk", label: "Low risk", side: "arc" },
] as const;
export type CriterionKey = (typeof CRITERIA)[number]["key"];
export type Scores = Record<CriterionKey, number> & { arc: number; partner: number; overall: number; netPerMember: number; reason: string };

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n * 10) / 10));

/** What a member pays under this model (before anything goes to the partner). */
export function memberPrice(type: CommercialModelType, p: ModelParams) {
  if (type === "BULK_SEATS") return p.seatPrice ?? MODEL_TYPES.BULK_SEATS.defaults.seatPrice!;
  const base = p.price ?? ARC.foundingPrice;
  return base * (1 - (p.discountPct ?? 0) / 100);
}

/** Arc's net revenue per member: member price minus revenue share and per-member fees. */
export function netPerMember(type: CommercialModelType, p: ModelParams) {
  const price = memberPrice(type, p);
  return Math.max(0, price - price * ((p.revSharePct ?? 0) / 100) - (p.feePerMember ?? 0));
}

const VOLUME_MULT: Record<CommercialModelType, number> = {
  BULK_SEATS: 1.3, BUNDLE: 1.3, MEMBER_DISCOUNT: 1.1, AFFILIATE_FEE: 1.0, REVENUE_SHARE: 1.0, PILOT: 0.7, CO_MARKETING: 0.6, EVENT_SPONSORSHIP: 0.5,
};
const EASE: Record<CommercialModelType, number> = {
  PILOT: 5, AFFILIATE_FEE: 4.7, MEMBER_DISCOUNT: 4.3, EVENT_SPONSORSHIP: 4.2, CO_MARKETING: 3.8, REVENUE_SHARE: 3.2, BULK_SEATS: 2.5, BUNDLE: 2,
};
const TRACK: Record<CommercialModelType, number> = {
  AFFILIATE_FEE: 5, MEMBER_DISCOUNT: 4.8, BULK_SEATS: 5, REVENUE_SHARE: 4.3, PILOT: 4.2, BUNDLE: 3.2, CO_MARKETING: 2.4, EVENT_SPONSORSHIP: 2.2,
};
const CATEGORY_EASE: Record<PartnerCategory, number> = {
  GYM_HEALTH_CLUB: 0.3, DIGITAL_CREATOR: 0.3, FOOD_DRINK_BRAND: 0.2, BENEFITS_PLATFORM: 0, LIFESTYLE_PERKS: -0.4, EMPLOYER: -0.5, INSURER: -1.2,
};

export function scoreModel(type: CommercialModelType, p: ModelParams, category: PartnerCategory): Scores {
  const net = netPerMember(type, p);
  const price = memberPrice(type, p);
  const arcRevenue = clamp((net / ARC.foundingPrice) * 5);

  const maxMembers = Math.max(...Object.values(DEFAULT_MEMBERS_PER_DEAL));
  const catVolume = 1.5 + (DEFAULT_MEMBERS_PER_DEAL[category] / maxMembers) * 3.5;
  const discountLift = 1 + Math.min(p.discountPct ?? 0, 30) / 100;
  const volume = clamp(catVolume * VOLUME_MULT[type] * discountLift);

  const partnerCash = price * ((p.revSharePct ?? 0) / 100) + (p.feePerMember ?? 0);
  const memberSaving = ARC.foundingPrice - price;
  let partnerValue = 1.5 + (partnerCash / 60) * 1.5 + (memberSaving / 60) * 1.2;
  if (type === "EVENT_SPONSORSHIP" || type === "CO_MARKETING") partnerValue += 1; // content and footfall
  if (type === "BULK_SEATS" && category === "EMPLOYER") partnerValue += 1.5; // a benefit for staff
  if (type === "BUNDLE") partnerValue += 1;
  partnerValue = clamp(partnerValue);

  const ease = clamp(EASE[type] + CATEGORY_EASE[category]);
  const trackability = clamp(TRACK[type]);

  let risk = 4.5;
  if ((p.revSharePct ?? 0) > 20) risk -= 1;
  if ((p.discountPct ?? 0) > 25) risk -= 1;
  if (net < 150) risk -= 1.2;
  if (type === "BUNDLE") risk -= 1;
  if (type === "BULK_SEATS" && (p.minimumVolume ?? 0) >= 50) risk += 0.3;
  if (category === "INSURER") risk -= 0.8; // data-sharing pressure: aggregate data only
  risk = clamp(risk);

  const arc = clamp(arcRevenue * 0.3 + volume * 0.25 + ease * 0.15 + trackability * 0.15 + risk * 0.15);
  const partner = clamp(partnerValue * 0.55 + ease * 0.25 + volume * 0.2);
  const overall = clamp(arc * 0.6 + partner * 0.4);

  const parts: Record<CriterionKey, number> = { arcRevenue, volume, partnerValue, ease, trackability, risk };
  const labels = Object.fromEntries(CRITERIA.map((c) => [c.key, c.label.toLowerCase()]));
  const sorted = (Object.keys(parts) as CriterionKey[]).sort((a, b) => parts[b] - parts[a]);
  const strengths = sorted.slice(0, 2).map((k) => labels[k]);
  const weak = sorted[sorted.length - 1];
  const reason = `Strong on ${strengths.join(" and ")}${parts[weak] < 3 ? `; weaker on ${labels[weak]}` : ""}. Arc nets about £${Math.round(net)} per member.`;

  return { ...parts, arc, partner, overall, netPerMember: Math.round(net), reason };
}

/** Plain-English, partner-facing description. Contains no internal economics. */
export function partnerFacingSummary(type: CommercialModelType, p: ModelParams) {
  const price = Math.round(memberPrice(type, p));
  const len = p.length ? ` for ${p.length}` : "";
  switch (type) {
    case "PILOT":
      return `A ${(p.length ?? "90 days").replace(/(\d+)\s*days?/i, "$1-day")} pilot: your members join Arc at £${price} a year, with agreed success measures reviewed together at the end.`;
    case "MEMBER_DISCOUNT":
      return `Your members get an exclusive ${p.discountPct ?? 0}% off Arc, paying £${price} a year${len}.`;
    case "REVENUE_SHARE":
      return `You earn ${p.revSharePct ?? 0}% of every Arc membership you refer, tracked through your own code${len}.`;
    case "AFFILIATE_FEE":
      return `You earn £${p.feePerMember ?? 0} for every member who joins through your link or code${len}.`;
    case "BULK_SEATS":
      return `Arc memberships for your people at £${price} per seat${p.minimumVolume ? ` (from ${p.minimumVolume} seats)` : ""}${len}.`;
    case "CO_MARKETING":
      return `Joint campaign${len}: co-branded content from Arc's nutritionist, in-venue QR codes and a member offer of ${p.discountPct ?? 0}% off.`;
    case "EVENT_SPONSORSHIP":
      return `Arc doctor talks or testing days for your community, with an event-only offer of ${p.discountPct ?? 0}% off.`;
    case "BUNDLE":
      return `Arc included in your package at £${price} a year per member${len}.`;
  }
}
