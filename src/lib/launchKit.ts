import type { CommercialModel, Deal, Partner } from "@prisma/client";
import { CATEGORIES } from "./constants";
import { MODEL_TYPES } from "./models";

/** Launch kit content. Public-facing: it must never contain internal economics or revenue share. */
export type LaunchKit = {
  headline: string;
  post: string;
  keyMessages: string[];
  promoIdeas: string[];
  shoutAbout: string[];
  source: "template" | "ai";
  verified: boolean;
  updatedAt: string;
};

type D = Deal & { partner: Partner & { commercialModels: CommercialModel[] } };

/** The member offer in plain words, from the agreed terms. Only the member-facing price or discount is used. */
export function memberOffer(d: D): string | null {
  const t = (d.finalTerms ?? {}) as Record<string, unknown>;
  const disc = Number(t.discountPct) || 0;
  const price = Number(t.memberPrice) || 0;
  if (disc && price) return `${disc}% off Arc membership (£${price} a year)`;
  if (disc) return `${disc}% off Arc membership`;
  if (price) return `Arc membership at £${price} a year`;
  return null;
}

const CATEGORY_ANGLE: Record<Partner["category"], { who: string; promo: string[]; why: string }> = {
  GYM_HEALTH_CLUB: {
    who: "members",
    why: "You already train hard. Now you can see what's happening on the inside, with a doctor who looks at the whole picture.",
    promo: ["Arc testing morning at the club, with an Arc GP on hand for questions", "Front-desk QR code and a one-line script for coaches", "Before-and-after retest challenge across a 12-week training block"],
  },
  EMPLOYER: {
    who: "team",
    why: "A benefit people actually use: a real GP, 100+ markers and a plan to act on them.",
    promo: ["Lunch-and-learn with an Arc doctor on what blood tests can (and can't) tell you", "Launch email from a senior sponsor with a simple sign-up link", "Drop-in testing day in the office"],
  },
  BENEFITS_PLATFORM: {
    who: "members",
    why: "Preventative health that's doctor-led, joined up and good value, now one tap away.",
    promo: ["Featured listing with a clear hero image and member offer", "Newsletter feature: 'What your bloods say about your energy'", "Seasonal push in January and before summer"],
  },
  INSURER: {
    who: "members",
    why: "Understanding your health early, with a GP who follows up, is the best kind of cover.",
    promo: ["Rewards-app tile at policy renewal", "Explainer from an Arc doctor on preventative testing", "Aggregate, consented insights only: never individual results"],
  },
  FOOD_DRINK_BRAND: {
    who: "customers",
    why: "Good food is part of the plan. Arc shows you what your body needs; together we make it easy to act on.",
    promo: ["Co-branded menu item or product with an Arc nutritionist note", "QR code at the till or on pack linking to the member offer", "Sampling at Arc testing days in partner gyms"],
  },
  LIFESTYLE_PERKS: {
    who: "members",
    why: "The most valuable perk is knowing where your health stands, and having a doctor to talk it through with.",
    promo: ["Members' evening with an Arc doctor talk", "Exclusive founding-member offer in the perks app", "Story series: 'A year with Arc'"],
  },
  DIGITAL_CREATOR: {
    who: "community",
    why: "We've been working on this together: real tests, real doctors, real changes.",
    promo: ["Creator shares their own Arc results journey (with consent, their choice what to show)", "Live Q&A with an Arc GP", "Cook-along or training session built around their markers"],
  },
};

export function templateKit(d: D): LaunchKit {
  const name = d.partner.name.replace(/\s*\(sample\)$/, "");
  const a = CATEGORY_ANGLE[d.partner.category];
  const offer = memberOffer(d);
  const model = d.heroModelType ? MODEL_TYPES[d.heroModelType].label.toLowerCase() : "partnership";
  const highlights = ((d.highlights ?? []) as string[]).filter(Boolean);
  return {
    headline: `Arc × ${name}: a doctor in your corner, now for ${name} ${a.who}`,
    post: [
      `We're proud to partner with ${name}.`,
      "",
      `From today, the ${name} ${a.who} can join Arc${offer ? ` with ${offer}` : ""}: 100+ blood, urine and body markers, a dedicated GP they can message any time, and a PT and nutritionist to turn results into a plan.`,
      "",
      a.why,
      "",
      "Real doctors, real follow-up. Not just a dashboard.",
      "",
      `Thank you to the ${name} team for building this with us. More soon.`,
    ].join("\n"),
    keyMessages: [
      "Doctor-led: every member has a dedicated GP, not just an algorithm",
      "100+ markers, explained in plain English, with a plan to act on them",
      `Made for the ${name} ${a.who}${offer ? `: ${offer}` : ""}`,
      "Prevention over cure: find out early, act early",
    ],
    promoIdeas: a.promo,
    shoutAbout: [
      `${name} is one of Arc's founding partners (${CATEGORIES[d.partner.category].label})`,
      `A ${model} built around what the ${a.who} actually want`,
      ...highlights,
    ],
    source: "template",
    verified: false,
    updatedAt: new Date().toISOString(),
  };
}
