import { scoreModel, partnerFacingSummary, type ModelParams } from "./models";
import type { PrismaClient, PartnerCategory, Stage, CommercialModelType, OutreachChannel, OutreachOutcome, Relationship } from "@prisma/client";

/**
 * Sample data. Real organisations are pipeline targets only (no deal implied).
 * Every partner whose name ends in "(sample)" is fictional and exists so the
 * tracking and analytics screens have history to show. Contact names are marked
 * "to verify" and every email is a placeholder at example.com.
 */

const DAY = 86400000;
const now = () => new Date();
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
const daysAhead = (n: number) => new Date(Date.now() + n * DAY);

// Deterministic pseudo-random so the seed is stable between runs.
let s = 42;
const rand = () => {
  s = (s * 16807) % 2147483647;
  return (s - 1) / 2147483646;
};
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

function history(stages: [Stage, number][]) {
  return stages.map(([stage, ago]) => ({ stage, at: daysAgo(ago).toISOString() }));
}

/** Previous seeded text, used to upgrade databases that still have it unedited. */
export const OLD_ARCHETYPE_DESCRIPTION =
  "The Performance Optimiser: late 20s to late 30s, earning around £80k, London-based. Wears a Whoop, Oura or Apple Watch and reads the data. Run club midweek, reformer Pilates and sauna/cold plunge at weekends. Low alcohol, matcha over wine. Already pays for a gym, ClassPass and supplements. Not 'crazy affluent': £24.92 a month is less than a late-night Uber. Trusts doctors, coaches and the creators she cooks and trains with.";

export const ARCHETYPE_DESCRIPTION =
  "The Performance Optimiser (men and women): late 20s to late 30s, earning around £80k, London-based. They wear a Whoop, Oura or Garmin and read the data. Run club or Hyrox midweek; reformer Pilates or a heavy strength block at the weekend, then sauna and cold plunge. Low alcohol: matcha or a protein shake over a second pint or glass of wine. Already pay for a gym, ClassPass and supplements. Not 'crazy affluent': £24.92 a month is less than a late-night Uber. They trust doctors, coaches and the creators they cook and train with.";

export const ARCHETYPE_TRAITS = {
  ageRange: ["28–38"],
  gender: ["Men and women"],
  income: ["~£80k"],
  location: ["London"],
  habits: ["Run club or Hyrox midweek", "Reformer Pilates or heavy strength at the weekend", "Sauna & cold plunge", "Low alcohol", "Matcha or a protein shake over a second drink"],
  venues: ["Boutique gyms", "Pilates studios", "Strength gyms", "Run clubs", "Hyrox events", "Wellness clubs", "Healthy fast-casual"],
  values: ["Data-driven", "Prevention", "Trusts doctors & coaches", "Value for money"],
  wearables: ["Whoop", "Oura", "Garmin"],
  media: ["Fitness & food creators they cook and train with", "Health podcasts", "Instagram", "Strava"],
  alreadyPaysFor: ["Gym membership", "ClassPass", "Supplements"],
};

export async function seedDatabase(prisma: PrismaClient) {
  s = 42;
  // Wipe in dependency order.
  await prisma.performanceSnapshot.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.proposal.deleteMany();
  await prisma.commercialModel.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.outreach.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.brief.deleteMany();
  await prisma.event.deleteMany();
  await prisma.partner.deleteMany();
  await prisma.archetypeVersion.deleteMany();
  await prisma.archetype.deleteMany();
  await prisma.newsItem.deleteMany();
  await prisma.newsWeight.deleteMany();
  await prisma.membershipMetric.deleteMany();
  await prisma.idea.deleteMany();

  // ---------- Archetype ----------
  await prisma.archetype.create({
    data: {
      name: "The Performance Optimiser",
      description: ARCHETYPE_DESCRIPTION,
      traits: ARCHETYPE_TRAITS,
      isActive: true,
      version: 1,
      versions: {
        create: { version: 1, name: "The Performance Optimiser", description: ARCHETYPE_DESCRIPTION, traits: ARCHETYPE_TRAITS },
      },
    },
  });

  // ---------- Helper to create partners ----------
  type ContactSeed = { name?: string; role?: string; suggestedRole?: string; relationship?: Relationship; isPrimary?: boolean; notes?: string };
  async function partner(p: {
    name: string;
    category: PartnerCategory;
    stage: Stage;
    subcategory?: string;
    website?: string;
    location?: string;
    fitScore: number;
    priorityRank?: number;
    ownerNotes?: string;
    dataIntegration?: string;
    nextStep?: string;
    expectedCloseDate?: Date;
    stageHistory?: { stage: Stage; at: string }[];
    createdAt?: Date;
    lostReason?: string;
    contacts?: ContactSeed[];
  }) {
    const { contacts, ...rest } = p;
    return prisma.partner.create({
      data: {
        ...rest,
        stageHistory: p.stageHistory ?? [{ stage: p.stage, at: (p.createdAt ?? now()).toISOString() }],
        contacts: contacts
          ? {
              create: contacts.map((c) => ({
                ...c,
                email: c.name ? `${c.name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "")}@example.com` : null,
                toVerify: true,
              })),
            }
          : undefined,
      },
      include: { contacts: true },
    });
  }

  // ---------- The top 10 ----------
  const thirdSpace = await partner({
    name: "Third Space",
    category: "GYM_HEALTH_CLUB",
    subcategory: "Luxury health club",
    website: "https://www.thirdspace.london",
    location: "Mayfair, London (multi-site)",
    stage: "BRIEFING",
    fitScore: 4.8,
    priorityRank: 1,
    createdAt: daysAgo(21),
    stageHistory: history([["SOURCING", 21], ["BRIEFING", 9]]),
    expectedCloseDate: daysAhead(35),
    nextStep: "Finish brief, then warm email to Maya re: 1-club pilot",
    ownerNotes:
      "Mayfair Performance Lab with VO2 testing, body scans and sweat profiling; Hyrox studio. Member value is key. Proposed: 1-club 90-day pilot, members-only rate, revenue share, Dr Misa Fini talk.",
    dataIntegration:
      "Holds VO2 max, DEXA/body composition scans and sweat profiles from the Mayfair Performance Lab. With member consent, these could appear alongside Arc blood markers in the member dashboard (e.g. VO2 trend next to cardiovascular markers).",
    contacts: [
      { name: "Maya Parmar Jenkins", role: "Senior Events & Partnerships Manager", isPrimary: true, relationship: "COLD" },
      { name: "Steven Dick", role: "Commercial Director", relationship: "COLD" },
      { name: "Tim Hart", role: "Head of Performance, Mayfair Performance Lab", relationship: "COLD" },
    ],
  });

  const soho = await partner({
    name: "Soho House / Soho Health Club",
    category: "LIFESTYLE_PERKS",
    subcategory: "Members' club & health club",
    website: "https://www.sohohouse.com",
    location: "London (global)",
    stage: "OUTREACH",
    fitScore: 4.5,
    priorityRank: 2,
    createdAt: daysAgo(40),
    stageHistory: history([["SOURCING", 40], ["BRIEFING", 30], ["OUTREACH", 18]]),
    expectedCloseDate: daysAhead(120),
    nextStep: "Follow up with Caroline after Longevity Studios launch news",
    ownerNotes: "Longevity Studios (HBOT, red light, cryotherapy) launching. Arc as the doctor-led testing layer that measures what the studio improves.",
    contacts: [{ name: "Caroline Curry", role: "Global Director, Soho Health Club", isPrimary: true, relationship: "WARM" }],
  });

  await partner({
    name: "Heka",
    category: "BENEFITS_PLATFORM",
    subcategory: "Wellbeing benefits marketplace",
    website: "https://www.heka.world",
    location: "London",
    stage: "SOURCING",
    fitScore: 4.2,
    priorityRank: 3,
    createdAt: daysAgo(6),
    nextStep: "Find Head of Partnerships",
    contacts: [{ suggestedRole: "Head of Partnerships", isPrimary: true, relationship: "COLD" }],
  });

  const elevate = await partner({
    name: "Elevate smoothies",
    category: "FOOD_DRINK_BRAND",
    subcategory: "Smoothie & functional drinks",
    location: "London",
    stage: "SOURCING",
    fitScore: 3.6,
    createdAt: daysAgo(5),
    nextStep: "Package with Beyond Fitness",
    ownerNotes:
      "Suggested models: co-branded product or menu item, in-store QR codes and member offers, Arc nutritionist content, sampling at gym testing days.",
    contacts: [{ suggestedRole: "Brand / Marketing Manager", isPrimary: true }],
  });

  const beyond = await partner({
    name: "Beyond Fitness",
    category: "GYM_HEALTH_CLUB",
    subcategory: "Pilates studio",
    location: "London",
    stage: "SOURCING",
    fitScore: 4.0,
    priorityRank: 5,
    createdAt: daysAgo(5),
    nextStep: "Pitch as package with Elevate",
    ownerNotes: "Pilates studio; brings brands like Elevate smoothies into the studio. Pitch together as one package.",
    dataIntegration: "Class attendance and reformer progression. Could show training load next to Arc recovery markers (with consent).",
    contacts: [{ suggestedRole: "Studio Owner / Founder", isPrimary: true }],
  });
  await prisma.partner.update({ where: { id: beyond.id }, data: { linkedPartnerIds: [elevate.id] } });
  await prisma.partner.update({ where: { id: elevate.id }, data: { linkedPartnerIds: [beyond.id] } });

  await partner({
    name: "Unbound",
    category: "GYM_HEALTH_CLUB",
    subcategory: "Performance gym",
    location: "Shoreditch, London",
    stage: "SOURCING",
    fitScore: 4.4,
    priorityRank: 4,
    createdAt: daysAgo(8),
    nextStep: "Research VO2 testing offer",
    ownerNotes: "Performance-focused, VO2 testing. Idea: import members' VO2 results into their Arc profile (with member consent).",
    dataIntegration:
      "VO2 max and lactate threshold tests. With explicit member consent, import results into the Arc profile so the GP can read fitness alongside bloods.",
    contacts: [{ suggestedRole: "Founder / Head Coach", isPrimary: true }],
  });

  await partner({
    name: "1Track club",
    category: "GYM_HEALTH_CLUB",
    subcategory: "Run & strength club",
    location: "Soho, Liverpool Street, Chelsea",
    stage: "SOURCING",
    fitScore: 3.9,
    createdAt: daysAgo(8),
    ownerNotes: "Sites in Soho, Liverpool Street and Chelsea.",
    dataIntegration: "Run and session data. Potential to show training volume in the Arc dashboard.",
    contacts: [{ suggestedRole: "Partnerships / Community Lead", isPrimary: true }],
  });

  await partner({
    name: "Ydun",
    category: "GYM_HEALTH_CLUB",
    subcategory: "Wellness & recovery",
    location: "London",
    stage: "SOURCING",
    fitScore: 3.8,
    createdAt: daysAgo(4),
    dataIntegration: "Recovery session history (sauna, cold plunge). Could be paired with Arc inflammation markers.",
    contacts: [{ suggestedRole: "Founder", isPrimary: true }],
  });

  await partner({
    name: "Emily English",
    category: "DIGITAL_CREATOR",
    subcategory: "Food & wellness creator",
    location: "London",
    stage: "SOURCING",
    fitScore: 3.5,
    createdAt: daysAgo(3),
    ownerNotes: "Creator affiliate. Has her own supplement brand (Epetome); check fit and any conflict with Arc's nutrition advice.",
    contacts: [{ suggestedRole: "Talent manager / agent", isPrimary: true }],
  });

  const home = await partner({
    name: "HOME, Primrose Hill",
    category: "GYM_HEALTH_CLUB",
    subcategory: "Wellness club",
    location: "Primrose Hill, London",
    stage: "OUTREACH",
    fitScore: 4.1,
    createdAt: daysAgo(25),
    stageHistory: history([["SOURCING", 25], ["OUTREACH", 12]]),
    expectedCloseDate: daysAhead(25),
    nextStep: "Coffee with founder (personal intro)",
    contacts: [{ suggestedRole: "Founder", isPrimary: true, relationship: "PERSONAL" }],
  });

  const ennismore = await partner({
    name: "Ennismore (The Hoxton, Gleneagles)",
    category: "LIFESTYLE_PERKS",
    subcategory: "Hospitality group",
    location: "London & UK",
    stage: "OUTREACH",
    fitScore: 3.9,
    createdAt: daysAgo(33),
    stageHistory: history([["SOURCING", 33], ["OUTREACH", 20]]),
    expectedCloseDate: daysAhead(140),
    nextStep: "Send wellness-weekend concept",
    contacts: [{ suggestedRole: "Head of Partnerships / Wellness", isPrimary: true, relationship: "WARM" }],
  });

  const revolut = await partner({
    name: "Revolut paid plans",
    category: "LIFESTYLE_PERKS",
    subcategory: "Fintech plan perks",
    location: "London (global)",
    stage: "OUTREACH",
    fitScore: 4.0,
    createdAt: daysAgo(28),
    stageHistory: history([["SOURCING", 28], ["BRIEFING", 22], ["OUTREACH", 15]]),
    expectedCloseDate: daysAhead(130),
    nextStep: "Position doctor-led plan vs one-off test",
    ownerNotes: "Already offers One Day Tests blood testing as a plan perk; Arc's angle is the doctor-led plan (GP, retests, coaching), not another test.",
    contacts: [{ suggestedRole: "Partnerships Manager, Plans & Perks", isPrimary: true, relationship: "WARM" }],
  });

  await partner({
    name: "Amex Centurion",
    category: "LIFESTYLE_PERKS",
    subcategory: "Premium card benefits",
    location: "UK",
    stage: "SOURCING",
    fitScore: 3.7,
    createdAt: daysAgo(10),
    contacts: [{ suggestedRole: "Card Benefits Partnerships Lead", isPrimary: true }],
  });

  const vitality = await partner({
    name: "Vitality (rewards) / health cash plan",
    category: "INSURER",
    subcategory: "Health insurer rewards",
    location: "UK",
    stage: "SOURCING",
    fitScore: 3.4,
    createdAt: daysAgo(12),
    ownerNotes: "Arc never shares member results with insurers; aggregate data only. Explore Arc as a rewards partner or cash-plan benefit.",
    contacts: [{ suggestedRole: "Rewards Partnerships Manager", isPrimary: true }],
  });

  await partner({
    name: "The Salad Project",
    category: "FOOD_DRINK_BRAND",
    subcategory: "Healthy fast-casual",
    location: "London",
    stage: "SOURCING",
    fitScore: 3.8,
    createdAt: daysAgo(5),
    ownerNotes:
      "Suggested models: co-branded product or menu item, in-store QR codes and member offers, Arc nutritionist content, sampling at gym testing days.",
    contacts: [{ suggestedRole: "Head of Brand / Partnerships", isPrimary: true }],
  });

  await partner({
    name: "Pre:nourish",
    category: "FOOD_DRINK_BRAND",
    subcategory: "Functional food",
    location: "London",
    stage: "SOURCING",
    fitScore: 3.5,
    createdAt: daysAgo(5),
    ownerNotes:
      "Suggested models: co-branded product or menu item, in-store QR codes and member offers, Arc nutritionist content, sampling at gym testing days.",
    contacts: [{ suggestedRole: "Founder / Marketing Lead", isPrimary: true }],
  });

  // ---------- Food & drink: suggested models as real, scorable models ----------
  const FOOD_MODELS: [CommercialModelType, string, object][] = [
    ["CO_MARKETING", "Co-branded product or menu item", { price: 299, discountPct: 10, length: "6 months" }],
    ["MEMBER_DISCOUNT", "In-store QR codes & member offer", { price: 299, discountPct: 15, length: "6 months" }],
    ["CO_MARKETING", "Arc nutritionist content", { price: 299, discountPct: 10, length: "3 months" }],
    ["EVENT_SPONSORSHIP", "Sampling at gym testing days", { price: 299, discountPct: 10, length: "Per event" }],
  ];
  for (const name of ["The Salad Project", "Elevate smoothies", "Pre:nourish"]) {
    const fp = await prisma.partner.findFirstOrThrow({ where: { name } });
    for (const [type, label, parameters] of FOOD_MODELS) {
      await prisma.commercialModel.create({ data: { partnerId: fp.id, type, label, parameters } });
    }
    await prisma.brief.create({
      data: {
        partnerId: fp.id,
        introBlurb: "",
        brandPillars: [],
        mutualBenefits: {
          arc: "Reach health-conscious customers at the moment they choose what to eat.",
          partner: "Credibility from Arc's doctors and nutritionist, plus content and sampling opportunities.",
          members: "An exclusive Arc offer and nutrition guidance grounded in their own markers.",
        },
        suggestedCommercialModels: ["CO_MARKETING", "MEMBER_DISCOUNT", "EVENT_SPONSORSHIP"],
        risks: ["Health claims on co-branded products must be approved by Arc's clinical team"],
      },
    });
  }

  // ---------- Briefs ----------
  await prisma.brief.create({
    data: {
      partnerId: thirdSpace.id,
      introBlurb:
        "London's luxury health club group with a performance focus. Members already pay a premium for science-led training, which makes a doctor-led health plan a natural add-on.",
      history: "Multi-site London group. The Mayfair club houses the Performance Lab (VO2 testing, body scans, sweat profiling) and a Hyrox studio.",
      currentAndPastPartners: ["Hyrox (training studio)", "Wearable and recovery brands (check current list)"],
      recentNews: [{ title: "Check latest club openings and Performance Lab news", url: "https://www.thirdspace.london" }],
      brandPillars: ["Performance", "Expertise", "Premium member experience", "Community"],
      mutualBenefits: {
        arc: "Access to a high-intent, high-income audience who already invest in measuring their health.",
        partner: "A differentiated, doctor-led perk that keeps members longer and pairs with Performance Lab results.",
        members: "Members-only Arc rate, a GP who reads their bloods alongside VO2 and body scan data, and talks from Arc doctors.",
      },
      risks: ["Overlap with Performance Lab services; position Arc as complementary", "Long approval chain via Commercial Director"],
      suggestedCommercialModels: ["PILOT", "MEMBER_DISCOUNT", "REVENUE_SHARE", "EVENT_SPONSORSHIP"],
      sources: ["https://www.thirdspace.london"],
      verified: { introBlurb: true, history: true },
    },
  });
  await prisma.brief.create({
    data: {
      partnerId: soho.id,
      introBlurb: "Global members' club group with a growing health club arm and new Longevity Studios.",
      history: "Soho Health Club sits within Soho House; Longevity Studios (HBOT, red light, cryotherapy) launching.",
      currentAndPastPartners: [],
      recentNews: [],
      brandPillars: ["Creative community", "Wellbeing", "Exclusivity"],
      mutualBenefits: {
        arc: "Brand halo and a dense archetype audience.",
        partner: "Measure the impact of Longevity Studios with real biomarkers.",
        members: "Doctor-led testing that tracks what the studio sessions improve.",
      },
      risks: ["Brand gatekeeping; must feel exclusive", "Global decision-making may be slow"],
      suggestedCommercialModels: ["BUNDLE", "MEMBER_DISCOUNT", "EVENT_SPONSORSHIP"],
      sources: [],
      verified: {},
    },
  });
  await prisma.brief.create({
    data: {
      partnerId: revolut.id,
      introBlurb: "Paid Revolut plans bundle lifestyle perks; health testing is already one of them.",
      history: "Offers One Day Tests blood testing as a plan perk.",
      currentAndPastPartners: ["One Day Tests"],
      recentNews: [],
      brandPillars: ["Value", "Convenience", "Digital-first"],
      mutualBenefits: {
        arc: "Scale distribution to a digital-native audience.",
        partner: "Upgrade a one-off test perk into an ongoing doctor-led plan.",
        members: "A GP, retests and coaching rather than a single result PDF.",
      },
      risks: ["Existing testing partner", "Price sensitivity of perk economics"],
      suggestedCommercialModels: ["MEMBER_DISCOUNT", "AFFILIATE_FEE"],
      sources: [],
      verified: {},
    },
  });
  await prisma.brief.create({
    data: {
      partnerId: vitality.id,
      introBlurb: "UK health insurer with a large rewards programme.",
      history: "",
      currentAndPastPartners: [],
      recentNews: [],
      brandPillars: ["Prevention", "Rewards for healthy behaviour"],
      mutualBenefits: {
        arc: "Large reach.",
        partner: "A preventative, doctor-led benefit.",
        members: "Discounted Arc membership as a reward.",
      },
      risks: ["Arc never shares member results with insurers; aggregate data only", "Very long sales cycle (6–12 months)"],
      suggestedCommercialModels: ["MEMBER_DISCOUNT", "BULK_SEATS"],
      sources: [],
      verified: {},
    },
  });

  // ---------- Outreach on live pipeline ----------
  const out = (partnerId: string, contactId: string | null, channel: OutreachChannel, ago: number, outcome: OutreachOutcome, text: string, followUp?: number) =>
    prisma.outreach.create({
      data: { partnerId, contactId, channel, date: daysAgo(ago), outcome, messageText: text, followUpDate: followUp !== undefined ? daysAhead(followUp) : null },
    });
  await out(soho.id, soho.contacts[0].id, "EMAIL", 18, "REPLIED", "Intro via mutual contact: Arc as the doctor-led measurement layer for Longevity Studios.");
  await out(soho.id, soho.contacts[0].id, "CALL", 10, "MEETING", "20-min call. Interested; wants to see member pricing and a launch concept.", 3);
  await out(home.id, home.contacts[0].id, "INTRO", 12, "REPLIED", "Personal intro from a friend of the founder.", 4);
  await out(ennismore.id, ennismore.contacts[0].id, "LINKEDIN", 20, "NO_REPLY", "Connection note re: wellness weekends at The Hoxton / Gleneagles.");
  await out(ennismore.id, ennismore.contacts[0].id, "EMAIL", 9, "REPLIED", "Follow-up with one-page concept.", 2);
  await out(revolut.id, revolut.contacts[0].id, "EMAIL", 15, "NO_REPLY", "Doctor-led plan vs one-off test angle.");
  await out(revolut.id, revolut.contacts[0].id, "LINKEDIN", 6, "NO_REPLY", "Short nudge with a stat on retest uptake.", -1);
  await prisma.conversation.create({
    data: { partnerId: soho.id, date: daysAgo(10), type: "Call", summary: "Caroline keen on a Longevity Studios tie-in. Needs pricing and a launch concept.", nextStep: "Send concept + members-only rate" },
  });

  // Commercial models for Third Space (used by Negotiation in Phase 2)
  const tsModels: [CommercialModelType, string, object][] = [
    ["PILOT", "1-club 90-day pilot", { length: "90 days", price: 249, minimumVolume: 25 }],
    ["MEMBER_DISCOUNT", "Members-only rate", { price: 299, discountPct: 17, length: "12 months" }],
    ["REVENUE_SHARE", "Revenue share", { price: 299, revSharePct: 15, length: "12 months" }],
    ["EVENT_SPONSORSHIP", "Dr Misa Fini talk", { price: 299, discountPct: 10, length: "1 evening" }],
  ];
  for (const [type, label, parameters] of tsModels) {
    await prisma.commercialModel.create({ data: { partnerId: thirdSpace.id, type, label, parameters } });
  }

  // ---------- Fictional history for analytics, tracking and maintaining ----------
  type Hist = {
    name: string;
    category: PartnerCategory;
    stage: Stage;
    firstContactAgo: number;
    closeAfterDays?: number;
    replies: OutreachOutcome[];
    conversations: number;
    hero?: CommercialModelType;
    accepted?: CommercialModelType;
    lostReason?: string;
    dropStage?: Stage;
  };
  const hist: Hist[] = [
    { name: "Northside Strength (sample)", category: "GYM_HEALTH_CLUB", stage: "ENDED", firstContactAgo: 340, closeAfterDays: 38, replies: ["REPLIED", "MEETING"], conversations: 3, hero: "PILOT", accepted: "PILOT" },
    { name: "Ironworks Club (sample)", category: "GYM_HEALTH_CLUB", stage: "MAINTAINING", firstContactAgo: 330, closeAfterDays: 45, replies: ["NO_REPLY", "REPLIED", "MEETING"], conversations: 4, hero: "REVENUE_SHARE", accepted: "REVENUE_SHARE" },
    { name: "Studio Nine (sample)", category: "GYM_HEALTH_CLUB", stage: "LOST", firstContactAgo: 300, replies: ["NO_REPLY", "NO_REPLY"], conversations: 0, lostReason: "No response after 3 touches", dropStage: "OUTREACH" },
    { name: "Peak Reformer (sample)", category: "GYM_HEALTH_CLUB", stage: "LOST", firstContactAgo: 250, replies: ["REPLIED", "MEETING"], conversations: 2, hero: "REVENUE_SHARE", lostReason: "Wanted exclusivity in postcode", dropStage: "NEGOTIATING" },
    { name: "Kin Reformer Studio (sample)", category: "GYM_HEALTH_CLUB", stage: "TRACKING", firstContactAgo: 130, closeAfterDays: 42, replies: ["REPLIED", "MEETING"], conversations: 3, hero: "PILOT", accepted: "PILOT" },
    { name: "Brightwell Benefits (sample)", category: "BENEFITS_PLATFORM", stage: "MAINTAINING", firstContactAgo: 320, closeAfterDays: 60, replies: ["REPLIED", "MEETING"], conversations: 4, hero: "AFFILIATE_FEE", accepted: "MEMBER_DISCOUNT" },
    { name: "Lumen Perks (sample)", category: "LIFESTYLE_PERKS", stage: "ENDED", firstContactAgo: 360, closeAfterDays: 120, replies: ["NO_REPLY", "REPLIED", "MEETING"], conversations: 5, hero: "REVENUE_SHARE", accepted: "MEMBER_DISCOUNT" },
    { name: "Gilded Card Club (sample)", category: "LIFESTYLE_PERKS", stage: "LOST", firstContactAgo: 280, replies: ["REPLIED", "MEETING"], conversations: 3, hero: "BUNDLE", lostReason: "Chose a cheaper testing partner", dropStage: "NEGOTIATING" },
    { name: "Fern & Co (sample)", category: "EMPLOYER", stage: "LOST", firstContactAgo: 270, replies: ["REPLIED", "MEETING"], conversations: 2, hero: "BULK_SEATS", lostReason: "Budget frozen until next FY", dropStage: "NEGOTIATING" },
    { name: "Atlas Studio Group (sample)", category: "EMPLOYER", stage: "ENDED", firstContactAgo: 350, closeAfterDays: 95, replies: ["NO_REPLY", "REPLIED", "MEETING"], conversations: 5, hero: "BULK_SEATS", accepted: "BULK_SEATS" },
    { name: "Ridgeway Health (sample)", category: "INSURER", stage: "LOST", firstContactAgo: 310, replies: ["REPLIED", "MEETING", "MEETING"], conversations: 2, hero: "MEMBER_DISCOUNT", lostReason: "Wanted individual member data; declined", dropStage: "NEGOTIATING" },
    { name: "Meridian Cash Plan (sample)", category: "INSURER", stage: "LOST", firstContactAgo: 230, replies: ["REPLIED", "MEETING", "MEETING"], conversations: 2, hero: "BULK_SEATS", lostReason: "Stalled after second meeting", dropStage: "NEGOTIATING" },
    { name: "Oat & Ember (sample)", category: "FOOD_DRINK_BRAND", stage: "MAINTAINING", firstContactAgo: 200, closeAfterDays: 30, replies: ["REPLIED", "MEETING"], conversations: 2, hero: "CO_MARKETING", accepted: "CO_MARKETING" },
    { name: "Green Bowl Kitchen (sample)", category: "FOOD_DRINK_BRAND", stage: "LOST", firstContactAgo: 190, replies: ["NO_REPLY", "NO_REPLY"], conversations: 0, lostReason: "No response", dropStage: "OUTREACH" },
    { name: "Coach Hannah (sample)", category: "DIGITAL_CREATOR", stage: "ENDED", firstContactAgo: 260, closeAfterDays: 21, replies: ["REPLIED"], conversations: 1, hero: "AFFILIATE_FEE", accepted: "AFFILIATE_FEE" },
    { name: "Run Social (sample)", category: "DIGITAL_CREATOR", stage: "LOST", firstContactAgo: 160, replies: ["NO_REPLY"], conversations: 0, lostReason: "Not a fit (alcohol sponsor)", dropStage: "OUTREACH" },
  ];

  const roles: Record<PartnerCategory, string> = {
    GYM_HEALTH_CLUB: "Partnerships Manager",
    EMPLOYER: "Head of Reward & Benefits",
    BENEFITS_PLATFORM: "Head of Partnerships",
    INSURER: "Rewards Partnerships Manager",
    FOOD_DRINK_BRAND: "Brand Manager",
    LIFESTYLE_PERKS: "Partnerships Lead",
    DIGITAL_CREATOR: "Talent Manager",
  };

  const deals: Record<string, string> = {};
  for (const h of hist) {
    const first = h.firstContactAgo;
    const stages: [Stage, number][] = [["SOURCING", first + 10], ["OUTREACH", first]];
    if (h.conversations > 0) stages.push(["NEGOTIATING", first - 14]);
    if (h.closeAfterDays) {
      stages.push(["SIGNED", first - h.closeAfterDays]);
      stages.push(["TRACKING", first - h.closeAfterDays + 3]);
      if (h.stage === "MAINTAINING") stages.push(["MAINTAINING", Math.max(first - h.closeAfterDays - 90, 20)]);
      if (h.stage === "ENDED") stages.push(["ENDED", Math.max(first - h.closeAfterDays - 150, 10)]);
    } else if (h.stage === "LOST") {
      stages.push(["LOST", first - (h.conversations > 0 ? 40 : 25)]);
    }
    const p = await prisma.partner.create({
      data: {
        name: h.name,
        category: h.category,
        stage: h.stage,
        fitScore: 2.5 + rand() * 2,
        location: "London",
        createdAt: daysAgo(first + 10),
        stageHistory: history(stages),
        lostReason: h.lostReason,
        ownerNotes: h.dropStage ? `Dropped at ${h.dropStage}.` : undefined,
        contacts: { create: { name: null, role: roles[h.category], suggestedRole: roles[h.category], isPrimary: true, toVerify: true } },
      },
    });
    let d = first;
    for (const r of h.replies) {
      await prisma.outreach.create({ data: { partnerId: p.id, channel: pick(["EMAIL", "LINKEDIN", "INTRO"] as OutreachChannel[]), date: daysAgo(d), outcome: r, messageText: "Sample outreach" } });
      d -= 7;
    }
    for (let i = 0; i < h.conversations; i++) {
      await prisma.conversation.create({ data: { partnerId: p.id, date: daysAgo(first - 10 - i * 9), type: i === 0 ? "Intro call" : "Meeting", summary: "Sample conversation." } });
    }
    if (h.hero) {
      const hero = await prisma.commercialModel.create({ data: { partnerId: p.id, type: h.hero, isHero: true, rank: 1, parameters: {} } });
      let acceptedId = hero.id;
      if (h.accepted && h.accepted !== h.hero) {
        const alt = await prisma.commercialModel.create({ data: { partnerId: p.id, type: h.accepted, isAlternative: true, rank: 2, parameters: {} } });
        acceptedId = alt.id;
      }
      await prisma.proposal.create({ data: { partnerId: p.id, heroModelId: hero.id, sentDate: daysAgo(first - 20), acceptedModelId: h.closeAfterDays ? acceptedId : null } });
    }
    if (h.closeAfterDays) {
      const start = daysAgo(first - h.closeAfterDays);
      const deal = await prisma.deal.create({
        data: {
          partnerId: p.id,
          heroModelType: h.accepted ?? h.hero,
          startDate: start,
          endDate: h.stage === "ENDED" ? daysAgo(Math.max(first - h.closeAfterDays - 150, 10)) : null,
          renewalDate: new Date(start.getTime() + 365 * DAY),
          finalTerms: { summary: "Sample terms" },
          successMetrics: [],
          checkInSchedule: { cadence: "monthly" },
          internalEconomics: { arcRevenuePerMember: 260, costPerMember: 120, walkAwayPoint: "Below £200 net per member" },
        },
      });
      deals[h.name] = deal.id;
    }
  }

  // Live deal: Kin Reformer Studio (fictional)
  const kinId = deals["Kin Reformer Studio (sample)"];
  await prisma.deal.update({
    where: { id: kinId },
    data: {
      finalTerms: {
        model: "90-day pilot, then members-only rate",
        memberPrice: 249,
        discountPct: 17,
        revSharePct: 10,
        exclusivity: "None",
        cancellation: "30 days' notice after pilot",
      },
      successMetrics: [
        { metric: "Members acquired", target: 40, current: 23 },
        { metric: "Code redemptions", target: 120, current: 96 },
        { metric: "In-studio events", target: 3, current: 2 },
      ],
      checkInSchedule: { cadence: "monthly", nextCheckIn: daysAgo(4).toISOString() },
      internalEconomics: { arcRevenuePerMember: 249, costPerMember: 135, walkAwayPoint: "Below £180 net per member or <15 members in 90 days" },
    },
  });
  const kinStart = daysAgo(130 - 42);
  for (let m = 0; m < 3; m++) {
    await prisma.performanceSnapshot.create({
      data: { dealId: kinId, date: new Date(kinStart.getTime() + (m + 1) * 28 * DAY), membersAcquired: [6, 8, 9][m], codeRedemptions: [30, 34, 32][m], revenue: [6, 8, 9][m] * 249, eventsHeld: [1, 0, 1][m] },
    });
  }
  // Strong maintaining deal
  const bw = deals["Brightwell Benefits (sample)"];
  await prisma.deal.update({
    where: { id: bw },
    data: {
      successMetrics: [
        { metric: "Members acquired", target: 200, current: 240 },
        { metric: "Listing click-through", target: 3, current: 4.1 },
      ],
      renewalDate: daysAhead(40),
      checkInSchedule: { cadence: "quarterly", nextCheckIn: daysAhead(12).toISOString() },
      highlights: ["Passed the 200-member target ahead of schedule", "Arc featured as an offer of the month in their January newsletter (sample)"],
    },
  });
  for (let m = 0; m < 6; m++) {
    await prisma.performanceSnapshot.create({ data: { dealId: bw, date: daysAgo(180 - m * 30), membersAcquired: 30 + m * 4, codeRedemptions: 80 + m * 10, revenue: (30 + m * 4) * 254, eventsHeld: 0 } });
  }
  // Ironworks: solid
  const iw = deals["Ironworks Club (sample)"];
  await prisma.deal.update({
    where: { id: iw },
    data: {
      successMetrics: [{ metric: "Members acquired", target: 80, current: 74 }, { metric: "Events held", target: 4, current: 4 }],
      renewalDate: daysAhead(70),
      checkInSchedule: { cadence: "monthly", nextCheckIn: daysAhead(5).toISOString() },
    },
  });
  for (let m = 0; m < 6; m++) {
    await prisma.performanceSnapshot.create({ data: { dealId: iw, date: daysAgo(180 - m * 30), membersAcquired: 10 + (m % 3), codeRedemptions: 25, revenue: (10 + (m % 3)) * 254, eventsHeld: m % 2 } });
  }
  // Weak maintaining deal with improvement history
  const oe = deals["Oat & Ember (sample)"];
  await prisma.deal.update({
    where: { id: oe },
    data: {
      successMetrics: [{ metric: "Members acquired", target: 60, current: 14 }, { metric: "QR scans", target: 1500, current: 410 }],
      renewalDate: daysAhead(25),
      checkInSchedule: { cadence: "monthly", nextCheckIn: daysAgo(10).toISOString() },
      improvementLog: [
        { date: daysAgo(110).toISOString(), action: "Moved QR codes from napkins to till point", result: "Scans +12%, sign-ups flat" },
        { date: daysAgo(60).toISOString(), action: "Added Arc nutritionist recipe cards", result: "No measurable change" },
      ],
    },
  });
  for (let m = 0; m < 5; m++) {
    await prisma.performanceSnapshot.create({ data: { dealId: oe, date: daysAgo(150 - m * 30), membersAcquired: [4, 3, 3, 2, 2][m], codeRedemptions: [100, 90, 80, 70, 70][m], revenue: [4, 3, 3, 2, 2][m] * 254, eventsHeld: 0 } });
  }

  // ---------- Membership metrics (weekly, last 52 weeks) ----------
  const launches = [
    { ago: 300, partner: "Northside Strength (sample)" },
    { ago: 260, partner: "Brightwell Benefits (sample)" },
    { ago: 240, partner: "Lumen Perks (sample)" },
    { ago: 170, partner: "Oat & Ember (sample)" },
    { ago: 88, partner: "Kin Reformer Studio (sample)" },
  ];
  for (let w = 52; w >= 0; w--) {
    const ago = w * 7;
    const date = daysAgo(ago);
    const month = date.getMonth();
    const seasonal = month === 0 ? 1.5 : month === 4 || month === 5 ? 1.2 : month === 11 ? 0.8 : 1;
    const base = Math.round((38 + (52 - w) * 0.6) * seasonal + rand() * 10);
    await prisma.membershipMetric.create({ data: { date, signups: base, revenue: base * 289, source: "CSV", channel: "Unattributed" } });
    for (const l of launches) {
      if (ago <= l.ago && ago > l.ago - 120) {
        const n = Math.round(3 + rand() * 6);
        await prisma.membershipMetric.create({ data: { date, signups: n, revenue: n * 254, source: "CSV", channel: l.partner } });
      }
    }
  }

  // ---------- Events ----------
  const events: { title: string; days: number; type: "RUN_CLUB" | "HYROX" | "TALK" | "CONFERENCE" | "NETWORKING" | "AWARDS" | "PARTNER_ACTIVATION"; location: string; partnerId?: string; notes?: string }[] = [
    { title: "Midweek social run club (sample)", days: 2, type: "RUN_CLUB", location: "Regent's Park" },
    { title: "Hyrox London (check dates)", days: 18, type: "HYROX", location: "ExCeL London", notes: "Check official dates; scout gym partners on the floor." },
    { title: "Longevity & performance evening (sample)", days: 9, type: "TALK", location: "Shoreditch" },
    { title: "Wellness business breakfast (sample)", days: 14, type: "NETWORKING", location: "Mayfair" },
    { title: "Health & fitness industry conference (sample)", days: 45, type: "CONFERENCE", location: "London" },
    { title: "Boutique fitness awards (sample)", days: 60, type: "AWARDS", location: "London" },
    { title: "Kin Reformer x Arc testing morning (sample)", days: 6, type: "PARTNER_ACTIVATION", location: "Kin Reformer Studio" },
    { title: "Dr Misa Fini talk at Third Space (proposed)", days: 40, type: "TALK", location: "Third Space Mayfair", partnerId: thirdSpace.id },
    { title: "January reset run (sample)", days: 33, type: "RUN_CLUB", location: "Victoria Park" },
  ];
  for (const e of events) {
    await prisma.event.create({ data: { title: e.title, date: daysAhead(e.days), type: e.type, location: e.location, relatedPartnerId: e.partnerId, notes: e.notes } });
  }

  // ---------- News (sample feed) ----------
  const news: [string, string, string[], number, boolean?][] = [
    ["Boutique gyms report record January sign-ups (sample)", "Fitness Business Weekly (sample)", ["gyms", "seasonality"], 2],
    ["Members' clubs add longevity studios as wellness arms race heats up (sample)", "Hospitality Insider (sample)", ["longevity", "lifestyle"], 1],
    ["UK employers expand preventative health benefits (sample)", "HR Benefits Today (sample)", ["employers", "benefits"], 3],
    ["New study links VO2 max to all-cause mortality (sample)", "Health Science Digest (sample)", ["longevity", "research", "vo2"], 4],
    ["Wearable adoption climbs among under-40s (sample)", "Tech & Health (sample)", ["wearables"], 5],
    ["Hyrox announces new London season dates (sample)", "Hyrox News (sample)", ["hyrox", "events"], 1, true],
    ["Health cash plans see rise in digital GP usage (sample)", "Insurance Times (sample)", ["insurers", "gp"], 6],
    ["Fast-casual salad chains push functional menus (sample)", "Food Business (sample)", ["food", "nutrition"], 2],
    ["Creator-led supplement brands face scrutiny over claims (sample)", "Marketing Week (sample)", ["creators", "supplements"], 7],
    ["Run clubs become the new dating scene in London (sample)", "City Life (sample)", ["run clubs", "community"], 3],
    ["Fintech perks: banks bundle health testing into paid plans (sample)", "Fintech Weekly (sample)", ["perks", "fintech"], 4],
    ["Longevity summit coming to London in spring (sample)", "Events Desk (sample)", ["longevity", "events"], 2, true],
    ["Celebrity diet trend goes viral (sample)", "Gossip Daily (sample)", ["celebrity"], 1],
    ["Pilates studios outpace big-box gyms in growth (sample)", "Fitness Business Weekly (sample)", ["gyms", "pilates"], 5],
    ["Sauna and cold plunge venues expand across London (sample)", "City Life (sample)", ["recovery", "venues"], 6],
  ];
  for (const [title, source, topics, ago, eventLike] of news) {
    await prisma.newsItem.create({
      data: {
        title,
        source,
        topics,
        url: `https://example.com/news/${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`,
        publishedAt: daysAgo(ago),
        summary: "Sample news item for the demo feed. Replace with live RSS in Phase 4.",
        isEventLike: Boolean(eventLike),
      },
    });
  }

  // ---------- Community & marketing ideas ----------
  const ideas = [
    ["Arc x run club 'bloods & brunch' morning", "Partner with a run club: retest tent after the run, GP Q&A over brunch.", "COMMUNITY"],
    ["Wearable data night", "Bring your Whoop/Oura; Arc GP explains what HRV and resting HR actually say.", "COMMUNITY"],
    ["January reset campaign", "Founding price push timed with gym January sign-ups.", "MARKETING"],
    ["Creator cook-along with Arc nutritionist", "Live cook-along using marker-driven recipes.", "MARKETING"],
  ];
  for (const [title, body, kind] of ideas) await prisma.idea.create({ data: { title, body, kind } });

  // Score and rank every commercial model so Negotiation shows numbers straight away.
  const withModels = await prisma.partner.findMany({ include: { commercialModels: true } });
  for (const p of withModels) {
    const scored = p.commercialModels
      .map((m) => ({ m, s: scoreModel(m.type, (m.parameters ?? {}) as ModelParams, p.category) }))
      .sort((a, b) => b.s.overall - a.s.overall);
    for (const [i, { m, s }] of scored.entries()) {
      await prisma.commercialModel.update({
        where: { id: m.id },
        data: { scores: s, rank: i + 1, partnerFacingSummary: m.partnerFacingSummary ?? partnerFacingSummary(m.type, (m.parameters ?? {}) as ModelParams) },
      });
    }
  }
}
