import "server-only";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } from "docx";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";

export const TEMPLATE_TYPES = {
  PILOT: "Pilot agreement",
  PARTNERSHIP: "Partnership agreement",
  AFFILIATE: "Affiliate agreement",
} as const;
export type TemplateType = keyof typeof TEMPLATE_TYPES;

export type ContractTerms = {
  partnerLegalName: string;
  partnerAddress: string;
  arcLegalName: string;
  arcAddress: string;
  startDate: string;
  term: string;
  memberPrice?: number;
  discountPct?: number;
  revSharePct?: number;
  feePerMember?: number;
  seatPrice?: number;
  minimumVolume?: number;
  offerDescription: string;
  successMeasures: string;
  paymentTerms: string;
  noticePeriod: string;
  exclusivity: string;
  partnerSignatory: string;
  arcSignatory: string;
};

export const LAWYER_NOTE =
  "TEMPLATE ONLY. This document was generated from a template and must be reviewed by a qualified lawyer before it is sent or signed. It is not legal advice.";

type Section = { heading: string; paras: string[] };

const fmtDate = (s: string) => (s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "[date]");
const or = (v: string | undefined, fallback: string) => (v && v.trim() ? v : fallback);

function commercialParas(t: ContractTerms): string[] {
  const p: string[] = [];
  p.push(`Offer to Partner's members: ${or(t.offerDescription, "[describe the offer]").replace(/\.\s*$/, "")}.`);
  if (t.memberPrice) p.push(`Member price: £${t.memberPrice} per year (including VAT where applicable).`);
  if (t.discountPct) p.push(`Member discount: ${t.discountPct}% off Arc's published price, available only through the Partner's unique code or link.`);
  if (t.seatPrice) p.push(`Seat price: £${t.seatPrice} per membership seat${t.minimumVolume ? `, minimum ${t.minimumVolume} seats` : ""}.`);
  if (t.revSharePct) p.push(`Revenue share: Arc will pay the Partner ${t.revSharePct}% of net membership fees received from members who join using the Partner's code or link.`);
  if (t.feePerMember) p.push(`Referral fee: Arc will pay the Partner £${t.feePerMember} for each new paying member who joins using the Partner's code or link and remains a member after any cooling-off period.`);
  if (t.minimumVolume && !t.seatPrice) p.push(`Target volume: ${t.minimumVolume} members during the Term. This is a shared target, not a guarantee by either party.`);
  p.push(`Payment terms: ${or(t.paymentTerms, "30 days from the end of each calendar month, against a statement from Arc")}.`);
  return p;
}

export function contractSections(type: TemplateType, t: ContractTerms): { title: string; parties: string; sections: Section[] } {
  const title = TEMPLATE_TYPES[type];
  const parties = `This ${title.toLowerCase()} is made on ${fmtDate(t.startDate)} between ${or(t.arcLegalName, "[Arc legal entity]")} of ${or(t.arcAddress, "[address]")} ("Arc") and ${or(t.partnerLegalName, "[Partner legal name]")} of ${or(t.partnerAddress, "[address]")} ("the Partner").`;
  const common: Section[] = [
    {
      heading: "Data protection",
      paras: [
        "Each party will comply with the UK GDPR and the Data Protection Act 2018.",
        "Arc will never share any individual member's health data or test results with the Partner. Any reporting to the Partner will be aggregated and anonymised, and limited to sign-up and redemption counts unless both parties agree otherwise in writing.",
        "Any transfer of data from the Partner to Arc (for example fitness test results) will happen only with the member's explicit, informed consent, under a separate data sharing agreement.",
      ],
    },
    {
      heading: "Brand and marketing",
      paras: [
        "Each party grants the other a non-exclusive, revocable licence to use its name and logo solely to promote this arrangement, in a form approved in advance by the owner of the brand.",
        "No health claims will be made about Arc's services other than those approved by Arc's clinical team.",
      ],
    },
    { heading: "Exclusivity", paras: [or(t.exclusivity, "This agreement is non-exclusive.")] },
    {
      heading: "Term and termination",
      paras: [
        `This agreement starts on ${fmtDate(t.startDate)} and continues for ${or(t.term, "[term]")} unless ended earlier.`,
        `Either party may end this agreement by giving ${or(t.noticePeriod, "30 days'")} written notice. Either party may end it immediately if the other materially breaches it and does not fix the breach within 14 days of notice.`,
        "Members who joined during the Term keep their Arc membership on the terms they signed up to.",
      ],
    },
    {
      heading: "Liability",
      paras: [
        "Arc is solely responsible for the clinical services it provides to its members. Nothing in this agreement makes the Partner responsible for medical advice.",
        "Neither party is liable for indirect or consequential loss. Each party's total liability under this agreement is limited to the fees paid or payable under it in the 12 months before the claim.",
      ],
    },
    { heading: "General", paras: ["This agreement is governed by the law of England and Wales, and the courts of England and Wales have exclusive jurisdiction.", "This agreement is the entire agreement between the parties on its subject and may only be changed in writing signed by both parties."] },
  ];

  const byType: Record<TemplateType, Section[]> = {
    PILOT: [
      { heading: "Purpose", paras: ["The parties will run a time-limited pilot to test whether a longer partnership would benefit both parties and the Partner's members."] },
      { heading: "Pilot offer and commercial terms", paras: commercialParas(t) },
      { heading: "Success measures", paras: [or(t.successMeasures, "[agreed success measures]"), "The parties will review results together at the end of the pilot and decide in good faith whether to continue."] },
      { heading: "Responsibilities", paras: ["Arc will provide launch content, unique codes or links, a monthly results summary, and agreed events.", "The Partner will promote the offer to its members through agreed channels and nominate a contact for the pilot."] },
    ],
    PARTNERSHIP: [
      { heading: "Scope", paras: ["The parties will work together to offer Arc membership to the Partner's members, customers or employees on the terms below."] },
      { heading: "Commercial terms", paras: commercialParas(t) },
      { heading: "Success measures and reviews", paras: [or(t.successMeasures, "[agreed success measures]"), "The parties will hold check-ins at an agreed cadence and a formal review before any renewal."] },
      { heading: "Responsibilities", paras: ["Arc will provide onboarding, unique codes or links, marketing assets, regular reporting, and agreed events.", "The Partner will promote Arc through agreed channels, give reasonable access for events, and nominate a partnership contact."] },
    ],
    AFFILIATE: [
      { heading: "Appointment", paras: ["Arc appoints the Partner as a non-exclusive affiliate to refer new members to Arc using a unique tracked code or link."] },
      { heading: "Fees and payment", paras: commercialParas(t) },
      { heading: "Affiliate obligations", paras: ["The Partner will clearly disclose the commercial relationship in any promotion (for example #ad), in line with ASA and CMA guidance.", "The Partner will not bid on Arc brand terms in paid search or make claims about Arc not approved in writing."] },
      { heading: "Tracking", paras: ["Referrals are tracked by Arc's systems. Arc will provide a monthly statement of qualifying members and fees due."] },
    ],
  };

  return { title, parties, sections: [...byType[type], ...common] };
}

export async function buildContractDocx(type: TemplateType, t: ContractTerms): Promise<Buffer> {
  const { title, parties, sections } = contractSections(type, t);
  const font = "DM Sans";
  const children: Paragraph[] = [
    new Paragraph({
      children: [new TextRun({ text: LAWYER_NOTE, bold: true, color: "A24E2E", font, size: 20 })],
      border: { top: { style: BorderStyle.SINGLE, size: 6, color: "A24E2E" }, bottom: { style: BorderStyle.SINGLE, size: 6, color: "A24E2E" } },
      spacing: { after: 300 },
    }),
    new Paragraph({ children: [new TextRun({ text: "Arc", bold: true, font, size: 28 })], spacing: { after: 200 } }),
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: title, bold: true, font, size: 44, color: "1B1A17" })], spacing: { after: 300 } }),
    new Paragraph({ children: [new TextRun({ text: parties, font, size: 22 })], spacing: { after: 300 } }),
  ];
  sections.forEach((s, i) => {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: `${i + 1}. ${s.heading}`, bold: true, font, size: 26, color: "1B1A17" })], spacing: { before: 240, after: 120 } }));
    s.paras.forEach((p, j) =>
      children.push(new Paragraph({ children: [new TextRun({ text: `${i + 1}.${j + 1}  ${p}`, font, size: 22, color: "4A4740" })], spacing: { after: 120 } })),
    );
  });
  children.push(new Paragraph({ children: [new TextRun({ text: "Signed", bold: true, font, size: 26 })], spacing: { before: 400, after: 200 } }));
  for (const [who, name] of [
    [`For and on behalf of ${or(t.arcLegalName, "Arc")}`, t.arcSignatory],
    [`For and on behalf of ${or(t.partnerLegalName, "the Partner")}`, t.partnerSignatory],
  ]) {
    children.push(new Paragraph({ children: [new TextRun({ text: who, font, size: 22, bold: true })], spacing: { before: 200 } }));
    children.push(new Paragraph({ children: [new TextRun({ text: `Name: ${or(name, "____________________")}`, font, size: 22 })] }));
    children.push(new Paragraph({ children: [new TextRun({ text: "Signature: ____________________     Date: ____________", font, size: 22 })], spacing: { after: 200 } }));
  }
  const doc = new Document({ creator: "Arc", title, sections: [{ properties: {}, children }] });
  return Packer.toBuffer(doc);
}

/** Standard PDF fonts only cover WinAnsi; swap characters they can't draw. */
export const safe = (s: string) =>
  s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[^\x00-\xFF\u2022]/g, "");

export function wrap(text: string, font: PDFFont, size: number, width: number) {
  const words = safe(text).split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function buildContractPdf(type: TemplateType, t: ContractTerms): Promise<Buffer> {
  const { title, parties, sections } = contractSections(type, t);
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  pdf.setAuthor("Arc");
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0x1b / 255, 0x1a / 255, 0x17 / 255);
  const body = rgb(0x4a / 255, 0x47 / 255, 0x40 / 255);
  const accent = rgb(0xa2 / 255, 0x4e / 255, 0x2e / 255);
  const [PW, PH, M] = [595.28, 841.89, 56];
  const width = PW - M * 2;
  let page = pdf.addPage([PW, PH]);
  let y = PH - M;

  const write = (text: string, opts: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; gap?: number; indent?: number } = {}) => {
    const font = opts.font ?? regular;
    const size = opts.size ?? 10.5;
    const lh = size * 1.4;
    for (const line of wrap(text, font, size, width - (opts.indent ?? 0))) {
      if (y - lh < M) {
        page = pdf.addPage([PW, PH]);
        y = PH - M;
      }
      page.drawText(line, { x: M + (opts.indent ?? 0), y: y - size, size, font, color: opts.color ?? body });
      y -= lh;
    }
    y -= opts.gap ?? 6;
  };

  page.drawRectangle({ x: M - 8, y: y - 44, width: width + 16, height: 50, borderColor: accent, borderWidth: 1 });
  y -= 4;
  write(LAWYER_NOTE, { font: bold, size: 9.5, color: accent, gap: 24, indent: 0 });
  write("Arc", { font: bold, size: 14, color: ink, gap: 10 });
  write(title, { font: bold, size: 22, color: ink, gap: 14 });
  write(parties, { gap: 14 });
  sections.forEach((s, i) => {
    write(`${i + 1}. ${s.heading}`, { font: bold, size: 12.5, color: ink, gap: 4 });
    s.paras.forEach((p, j) => write(`${i + 1}.${j + 1}  ${p}`, { gap: 5 }));
    y -= 6;
  });
  y -= 10;
  write("Signed", { font: bold, size: 12.5, color: ink, gap: 10 });
  for (const [who, name] of [
    [`For and on behalf of ${or(t.arcLegalName, "Arc")}`, t.arcSignatory],
    [`For and on behalf of ${or(t.partnerLegalName, "the Partner")}`, t.partnerSignatory],
  ]) {
    write(who, { font: bold, gap: 4 });
    write(`Name: ${or(name, "____________________")}`, { gap: 4 });
    write("Signature: ____________________     Date: ____________", { gap: 16 });
  }
  return Buffer.from(await pdf.save());
}
