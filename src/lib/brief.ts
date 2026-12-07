export type NewsLink = { title: string; url: string };
export type Benefits = { arc?: string; partner?: string; members?: string };

export type BriefData = {
  introBlurb: string;
  history: string;
  currentAndPastPartners: string[];
  recentNews: NewsLink[];
  brandPillars: string[];
  mutualBenefits: Benefits;
  risks: string[];
  suggestedCommercialModels: string[];
  sources: string[];
  verified: Record<string, boolean>;
};

export const BRIEF_FIELDS = [
  { key: "introBlurb", label: "Intro blurb" },
  { key: "history", label: "History & background" },
  { key: "currentAndPastPartners", label: "Current & past partnerships" },
  { key: "recentNews", label: "Recent headlines" },
  { key: "brandPillars", label: "Brand pillars" },
  { key: "mutualBenefits", label: "Mutual benefits" },
  { key: "suggestedCommercialModels", label: "Suggested commercial models" },
  { key: "risks", label: "Risks" },
] as const;
export type BriefFieldKey = (typeof BRIEF_FIELDS)[number]["key"];

const arr = (v: unknown) => (Array.isArray(v) ? v : []);

export function toBriefData(b: Record<string, unknown> | null): BriefData {
  return {
    introBlurb: (b?.introBlurb as string) ?? "",
    history: (b?.history as string) ?? "",
    currentAndPastPartners: arr(b?.currentAndPastPartners) as string[],
    recentNews: arr(b?.recentNews) as NewsLink[],
    brandPillars: arr(b?.brandPillars) as string[],
    mutualBenefits: ((b?.mutualBenefits as Benefits) ?? {}) || {},
    risks: arr(b?.risks) as string[],
    suggestedCommercialModels: arr(b?.suggestedCommercialModels) as string[],
    sources: arr(b?.sources) as string[],
    verified: ((b?.verified as Record<string, boolean>) ?? {}) || {},
  };
}

export function briefProgress(b: BriefData | null) {
  if (!b) return { filled: 0, verified: 0, total: BRIEF_FIELDS.length };
  let filled = 0;
  let verified = 0;
  for (const f of BRIEF_FIELDS) {
    const v = b[f.key];
    const has = typeof v === "string" ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : Object.values(v ?? {}).some(Boolean);
    if (has) filled++;
    if (has && b.verified[f.key]) verified++;
  }
  return { filled, verified, total: BRIEF_FIELDS.length };
}
