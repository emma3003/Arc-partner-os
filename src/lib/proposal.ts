import type { CommercialModelType, PartnerCategory } from "@prisma/client";
import { ARC, CATEGORIES } from "./constants";
import { MODEL_TYPES, partnerFacingSummary, type ModelParams } from "./models";
import type { Benefits } from "./brief";

/**
 * Everything that goes into a partner-facing proposal. This type deliberately has
 * no internal economics (Arc net revenue, cost per member, margin, walk-away point),
 * so they cannot end up in the deck.
 */
export type ProposalOption = { label: string; type: CommercialModelType; summary: string; bullets: string[] };
export type ProposalContent = {
  partnerName: string;
  category: PartnerCategory;
  categoryLabel: string;
  categoryColor: string;
  date: string;
  version: number;
  intro: string;
  whyUs: string[];
  whyYou: string[];
  partnerGets: string[];
  membersGet: string[];
  arcGets: string[];
  hero: ProposalOption;
  alternatives: ProposalOption[];
  pilot: { phases: { name: string; detail: string }[]; measures: string[] };
  nextSteps: string[];
};

type CategoryTemplate = {
  whyYou: string;
  partnerGets: string[];
  membersGet: string[];
  measures: string[];
  audience: string; // "members", "employees", "customers"…
};

const TEMPLATES: Record<PartnerCategory, CategoryTemplate> = {
  GYM_HEALTH_CLUB: {
    whyYou: "Your members already invest in training and measuring their performance.",
    partnerGets: ["A premium, doctor-led perk that sets your club apart", "Better retention: members who track results stay longer", "Arc doctor talks and testing days for your community"],
    membersGet: ["Members-only Arc rate", "100+ blood, urine and body markers", "A dedicated GP with unlimited in-app messaging", "Results read alongside their training data (with consent)"],
    measures: ["Members joining Arc through the club", "Code redemptions", "Event attendance", "Member feedback score"],
    audience: "members",
  },
  EMPLOYER: {
    whyYou: "Your people are your business, and prevention costs less than absence.",
    partnerGets: ["A standout preventative health benefit", "Aggregate, anonymised wellbeing insights (never individual results)", "Lunch-and-learn talks from Arc doctors"],
    membersGet: ["Arc membership as a company benefit", "A dedicated GP with unlimited messaging", "PT and nutritionist support", "Retests from £" + ARC.retestFrom],
    measures: ["Seats activated", "Staff completing first test", "Satisfaction score", "Benefit take-up vs other perks"],
    audience: "employees",
  },
  BENEFITS_PLATFORM: {
    whyYou: "Your platform reaches people choosing how to look after themselves.",
    partnerGets: ["A high-value preventative health listing", "Earnings on every member", "Ready-made content and assets"],
    membersGet: ["An exclusive Arc rate", "A dedicated GP and 100+ markers", "PT and nutritionist support"],
    measures: ["Listing click-through", "Members joining Arc", "Conversion rate", "Repeat retests"],
    audience: "users",
  },
  INSURER: {
    whyYou: "You reward healthy behaviour; Arc helps people measure and improve it.",
    partnerGets: ["A doctor-led prevention partner", "Aggregate, anonymised outcome data only. Arc never shares individual member results", "A differentiated rewards benefit"],
    membersGet: ["Discounted Arc membership as a reward", "A dedicated GP with unlimited messaging", "Retests from £" + ARC.retestFrom],
    measures: ["Policyholders joining Arc", "Retest rate", "Engagement with GP messaging", "Satisfaction score"],
    audience: "policyholders",
  },
  FOOD_DRINK_BRAND: {
    whyYou: "Your customers choose what they eat with their health in mind.",
    partnerGets: ["Credibility from Arc's doctors and nutritionist", "Co-branded content and in-store QR codes", "Sampling at Arc and partner testing days"],
    membersGet: ["An exclusive Arc offer", "Nutrition guidance grounded in their own markers", "A dedicated GP with unlimited messaging"],
    measures: ["QR scans", "Members joining Arc", "Sampling reach", "Content engagement"],
    audience: "customers",
  },
  LIFESTYLE_PERKS: {
    whyYou: "Your members expect perks that genuinely improve their lives.",
    partnerGets: ["A premium, doctor-led perk your members will use", "Brand alignment with prevention and longevity", "Exclusive events with Arc doctors"],
    membersGet: ["An exclusive Arc rate", "100+ markers and a dedicated GP", "PT and nutritionist support", "Retests from £" + ARC.retestFrom],
    measures: ["Members joining Arc", "Perk redemption rate", "Event attendance", "Member feedback"],
    audience: "members",
  },
  DIGITAL_CREATOR: {
    whyYou: "Your audience trusts you on how to train, cook and live well.",
    partnerGets: ["Earnings on every member you refer", "Content with Arc doctors and nutritionist", "Your own tracked code"],
    membersGet: ["An exclusive Arc offer", "A dedicated GP and 100+ markers", "Nutrition support that builds on your content"],
    measures: ["Code redemptions", "Members joining Arc", "Content reach", "Engagement rate"],
    audience: "followers",
  },
};

function optionBullets(type: CommercialModelType, p: ModelParams) {
  const b: string[] = [];
  if (p.length) b.push(`Length: ${p.length}`);
  if (p.discountPct) b.push(`${p.discountPct}% off for members`);
  if (p.revSharePct) b.push(`${p.revSharePct}% revenue share to you`);
  if (p.feePerMember) b.push(`£${p.feePerMember} per member to you`);
  if (p.minimumVolume) b.push(type === "BULK_SEATS" ? `From ${p.minimumVolume} seats` : `Target: ${p.minimumVolume} members`);
  b.push("Tracked with your own code or link");
  return b;
}

export function buildProposalContent(input: {
  partner: { name: string; category: PartnerCategory };
  brief: { introBlurb?: string; mutualBenefits?: Benefits; brandPillars?: string[] } | null;
  hero: { type: CommercialModelType; label: string | null; parameters: ModelParams; partnerFacingSummary: string | null };
  alternatives: { type: CommercialModelType; label: string | null; parameters: ModelParams; partnerFacingSummary: string | null }[];
  version: number;
}): ProposalContent {
  const t = TEMPLATES[input.partner.category];
  const mb = input.brief?.mutualBenefits ?? {};
  const toOption = (m: typeof input.hero): ProposalOption => ({
    type: m.type,
    label: m.label || MODEL_TYPES[m.type].label,
    summary: m.partnerFacingSummary || partnerFacingSummary(m.type, m.parameters),
    bullets: optionBullets(m.type, m.parameters),
  });
  return {
    partnerName: input.partner.name,
    category: input.partner.category,
    categoryLabel: CATEGORIES[input.partner.category].label,
    categoryColor: CATEGORIES[input.partner.category].color,
    date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
    version: input.version,
    intro: input.brief?.introBlurb || `A partnership proposal from Arc for ${input.partner.name}.`,
    whyUs: [
      "Doctor-led: every member has a dedicated GP, not a chatbot",
      "100+ blood, urine and body markers, with a PT and nutritionist",
      `Simple pricing: £${ARC.foundingPrice} a year founding price (£${ARC.monthlyBilledAnnually}/month billed annually)`,
      `Retests from £${ARC.retestFrom}, so progress is measured, not guessed`,
    ],
    whyYou: [t.whyYou, ...(input.brief?.brandPillars?.length ? [`Shared values: ${input.brief.brandPillars.slice(0, 3).join(", ")}`] : [])],
    partnerGets: mb.partner ? [mb.partner, ...t.partnerGets.slice(0, 2)] : t.partnerGets,
    membersGet: mb.members ? [mb.members, ...t.membersGet.slice(0, 3)] : t.membersGet,
    arcGets: mb.arc
      ? [mb.arc, `Introductions to ${t.audience} who care about their health`]
      : [`Introductions to ${t.audience} who care about their health`, "A trusted partner brand alongside ours", "Real-world feedback to improve the member experience"],
    hero: toOption(input.hero),
    alternatives: input.alternatives.slice(0, 2).map(toOption),
    pilot: {
      phases: [
        { name: "Weeks 1–2: Launch", detail: `Codes live, launch content to ${t.audience}, kick-off event` },
        { name: "Weeks 3–8: Grow", detail: "Arc doctor talk or testing day, monthly results check-in" },
        { name: "Weeks 9–12: Review", detail: "Results review together and decision on next phase" },
      ],
      measures: t.measures,
    },
    nextSteps: ["Agree the preferred option", "Confirm targets and launch date", "Sign a short pilot agreement", "Launch within two weeks"],
  };
}
