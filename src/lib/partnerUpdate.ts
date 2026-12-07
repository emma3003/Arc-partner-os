import "server-only";
import PptxGenJS from "pptxgenjs";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import type { Deal, Partner, PerformanceSnapshot } from "@prisma/client";
import { CATEGORIES } from "./constants";
import { MODEL_TYPES } from "./models";
import type { Metric } from "./deals";
import { fmtDate } from "./format";
import { wrap } from "./contract";
import { brandFile, pptxData, pptxWordmark } from "./brandAssets";

/**
 * Partner-facing update. Built only from fields that are safe to share:
 * no revenue, no internal economics, no Arc net figures.
 */
export type UpdateContent = {
  partnerName: string;
  categoryLabel: string;
  categoryColor: string;
  period: string;
  date: string;
  modelLabel: string | null;
  headline: { label: string; value: string }[];
  metrics: { metric: string; target: number; current: number; pct: number }[];
  wins: string[];
  monthly: { month: string; members: number }[];
  nextSteps: string[];
  renewal: string | null;
  /** Prototype label while demo data is in use. */
  illustrative?: boolean;
};

export function buildUpdateContent(d: Deal & { partner: Partner; snapshots: PerformanceSnapshot[] }): UpdateContent {
  const cat = CATEGORIES[d.partner.category];
  const sum = (k: "membersAcquired" | "codeRedemptions" | "eventsHeld") => d.snapshots.reduce((s, x) => s + x[k], 0);
  const metrics = ((d.successMetrics ?? []) as Metric[]).map((m) => ({ ...m, pct: m.target > 0 ? Math.round((m.current / m.target) * 100) : 0 }));
  const byMonth = new Map<string, number>();
  for (const s of [...d.snapshots].sort((a, b) => +a.date - +b.date)) {
    const k = s.date.toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
    byMonth.set(k, (byMonth.get(k) ?? 0) + s.membersAcquired);
  }
  const headline = [
    { label: "Members joined Arc", value: String(sum("membersAcquired")) },
    { label: "Offer redemptions", value: String(sum("codeRedemptions")) },
    { label: "Events together", value: String(sum("eventsHeld")) },
  ].filter((h) => h.value !== "0");
  const wins = ((d.highlights ?? []) as string[]).filter(Boolean);
  const nextSteps = [
    d.partner.nextStep,
    d.renewalDate ? `Agree renewal terms ahead of ${fmtDate(d.renewalDate)}` : null,
    "Plan the next co-hosted moment (testing day, doctor talk or member offer)",
  ].filter(Boolean) as string[];
  return {
    partnerName: d.partner.name,
    categoryLabel: cat.label,
    categoryColor: cat.color,
    period: `${fmtDate(d.startDate)} – ${fmtDate(new Date())}`,
    date: fmtDate(new Date()),
    modelLabel: d.heroModelType ? MODEL_TYPES[d.heroModelType].label : null,
    headline,
    metrics,
    wins,
    monthly: [...byMonth].map(([month, members]) => ({ month, members })),
    nextSteps,
    renewal: d.renewalDate ? fmtDate(d.renewalDate) : null,
  };
}

const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

export async function buildUpdatePdf(c: UpdateContent): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Arc × ${c.partnerName} — partnership update`);
  pdf.setAuthor("Arc");
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const [ink, body, muted, accent, panel, card, bg] = ["#1B1A17", "#4A4740", "#7A756A", "#A24E2E", "#E6E1D6", "#FBFAF7", "#F2F0EC"].map(hex);
  const [PW, PH, M] = [595.28, 841.89, 48];
  const W = PW - M * 2;
  let page = pdf.addPage([PW, PH]);
  const paint = () => page.drawRectangle({ x: 0, y: 0, width: PW, height: PH, color: bg });
  paint();
  let y = PH - M;
  const newPageIfNeeded = (h: number) => {
    if (y - h < M) {
      page = pdf.addPage([PW, PH]);
      paint();
      y = PH - M;
    }
  };
  const text = (t: string, o: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; x?: number; w?: number; gap?: number } = {}) => {
    const font = o.font ?? regular;
    const size = o.size ?? 10.5;
    for (const line of wrap(t, font, size, o.w ?? W)) {
      newPageIfNeeded(size * 1.45);
      page.drawText(line, { x: o.x ?? M, y: y - size, size, font, color: o.color ?? body });
      y -= size * 1.45;
    }
    y -= o.gap ?? 4;
  };
  const heading = (t: string) => {
    y -= 10;
    newPageIfNeeded(60);
    text(t, { font: bold, size: 14, color: ink, gap: 8 });
  };

  const olive = await pdf.embedJpg(brandFile("olive.jpg"));
  const star = await pdf.embedPng(brandFile("asterisk.png"));
  const bandH = 232;
  const bandW = PW - 32;
  // cover the band with the texture (crop by scaling to width)
  const sc = Math.max(bandW / olive.width, bandH / olive.height);
  page.drawImage(olive, { x: 16 + (bandW - olive.width * sc) / 2, y: PH - 16 - bandH + (bandH - olive.height * sc) / 2, width: olive.width * sc, height: olive.height * sc });
  page.drawRectangle({ x: 0, y: PH - 16 - bandH - 400, width: PW, height: 400, color: bg }); // trim overflow below band
  page.drawRectangle({ x: 0, y: PH - 16, width: PW, height: 16, color: bg });
  page.drawImage(star, { x: M, y: y - 16, width: 13, height: 13 });
  page.drawText("arc", { x: M + 18, y: y - 15, size: 17, font: regular, color: ink });
  y -= 52;
  text("PARTNERSHIP UPDATE", { font: regular, size: 8.5, color: hex("#4A5A2A"), gap: 6 });
  text(`Arc × ${c.partnerName}`, { font: regular, size: 28, color: ink, gap: 30 });
  page.drawCircle({ x: M + 4, y: y - 5, size: 4, color: hex(c.categoryColor) });
  text(c.categoryLabel, { font: bold, size: 10, color: ink, x: M + 14, gap: 2 });
  text(`${c.period}${c.modelLabel ? ` · ${c.modelLabel}` : ""}`, { size: 10, color: hex("#3D4724"), gap: 40 });

  if (c.headline.length) {
    const cw = (W - 12 * (c.headline.length - 1)) / c.headline.length;
    c.headline.forEach((h, i) => {
      const x = M + i * (cw + 12);
      page.drawRectangle({ x, y: y - 70, width: cw, height: 70, color: card, borderColor: panel, borderWidth: 0.75 });
      page.drawText(h.value, { x: x + 14, y: y - 38, size: 24, font: bold, color: ink });
      page.drawText(h.label, { x: x + 14, y: y - 58, size: 9.5, font: regular, color: muted });
    });
    y -= 86;
  }

  if (c.metrics.length) {
    heading("Progress against what we agreed");
    for (const m of c.metrics) {
      newPageIfNeeded(34);
      page.drawText(m.metric, { x: M, y: y - 10, size: 10.5, font: bold, color: ink });
      const v = `${m.current} of ${m.target}`;
      page.drawText(v, { x: M + W - regular.widthOfTextAtSize(v, 10), y: y - 10, size: 10, font: regular, color: body });
      page.drawRectangle({ x: M, y: y - 22, width: W, height: 6, color: panel });
      page.drawRectangle({ x: M, y: y - 22, width: Math.max(2, Math.min(1, m.pct / 100) * W), height: 6, color: accent });
      y -= 34;
    }
  }

  if (c.monthly.length) {
    heading("Members joining each month");
    const max = Math.max(...c.monthly.map((m) => m.members), 1);
    const H = 90;
    const bw = Math.min(40, (W - 6 * c.monthly.length) / c.monthly.length);
    newPageIfNeeded(H + 30);
    c.monthly.forEach((m, i) => {
      const x = M + i * (bw + 6);
      const h = Math.max(1, (m.members / max) * H);
      page.drawRectangle({ x, y: y - H, width: bw, height: h, color: accent });
      page.drawText(String(m.members), { x: x + 2, y: y - H + h + 3, size: 8, font: regular, color: body });
      page.drawText(m.month, { x, y: y - H - 12, size: 7.5, font: regular, color: muted });
    });
    y -= H + 24;
  }

  if (c.wins.length) {
    heading("Highlights");
    c.wins.forEach((w) => text(`•  ${w}`, { gap: 3 }));
  }
  heading("What's next");
  c.nextSteps.forEach((s) => text(`•  ${s}`, { gap: 3 }));
  y -= 16;
  text(`Prepared by Arc on ${c.date}. Thank you for being a founding partner.`, { size: 9, color: muted });
  if (c.illustrative) {
    for (const pg of pdf.getPages()) {
      pg.drawRectangle({ x: 0, y: 0, width: PW, height: 22, color: ink });
      pg.drawText("PROTOTYPE - illustrative figures only. No real partnership results are shown.", { x: M, y: 8, size: 8, font: bold, color: bg });
    }
  }
  return Buffer.from(await pdf.save());
}

export async function buildUpdatePptx(c: UpdateContent): Promise<Buffer> {
  const C = { bg: "F2F0EC", panel: "E6E1D6", card: "FBFAF7", ink: "1B1A17", body: "4A4740", muted: "7A756A", accent: "A24E2E" };
  const F = "DM Sans";
  const cat = c.categoryColor.replace("#", "");
  const p = new PptxGenJS();
  p.layout = "LAYOUT_WIDE";
  p.author = "Arc";
  p.title = `Arc × ${c.partnerName} — partnership update`;
  const slides: PptxGenJS.Slide[] = [];
  const add = () => {
    const sl = p.addSlide();
    slides.push(sl);
    return sl;
  };
  const frame = (title: string, kicker: string) => {
    const s = add();
    s.background = { color: C.bg };
    pptxWordmark(s, 0.6, 0.38, { size: 14 });
    s.addText(`Arc × ${c.partnerName}`, { x: 7.7, y: 0.35, w: 5, h: 0.4, fontFace: F, fontSize: 10, color: C.muted, align: "right" });
    s.addText(kicker.toUpperCase(), { x: 0.6, y: 1.0, w: 10, h: 0.3, fontFace: "DM Mono", fontSize: 10, color: "9A917F", charSpacing: 3 });
    s.addText(title, { x: 0.6, y: 1.3, w: 12, h: 0.9, fontFace: F, fontSize: 34, color: C.ink, charSpacing: -0.5 });
    return s;
  };
  const card = (s: PptxGenJS.Slide, x: number, y: number, w: number, h: number) =>
    s.addShape(p.ShapeType.roundRect, { x, y, w, h, fill: { color: C.card }, line: { color: C.panel, width: 0.75 }, rectRadius: 0.18 });
  const bullets = (items: string[]) => items.map((t) => ({ text: t, options: { bullet: { indent: 18 }, breakLine: true, paraSpaceAfter: 10 } })) as PptxGenJS.TextProps[];

  {
    const s = add();
    s.background = { data: pptxData("olive.jpg") };
    pptxWordmark(s, 0.6, 0.55, { size: 20 });
    s.addText(`Arc × ${c.partnerName}`, { x: 0.6, y: 2.3, w: 12, h: 1.2, fontFace: F, fontSize: 52, color: C.ink, charSpacing: -1 });
    s.addText("Partnership update", { x: 0.6, y: 3.5, w: 12, h: 0.6, fontFace: F, fontSize: 22, color: "3D4724" });
    s.addShape(p.ShapeType.ellipse, { x: 0.6, y: 4.4, w: 0.25, h: 0.25, fill: { color: cat }, line: { color: cat } });
    s.addText(c.categoryLabel, { x: 0.95, y: 4.32, w: 6, h: 0.4, fontFace: F, fontSize: 14, color: C.ink, bold: true });
    s.addText(c.period.toUpperCase(), { x: 0.6, y: 6.6, w: 8, h: 0.4, fontFace: "DM Mono", fontSize: 10, color: "F2F0EC", charSpacing: 2 });
  }
  {
    const s = frame("Results so far", "Together");
    const n = Math.max(c.headline.length, 1);
    const w = (12.1 - 0.3 * (n - 1)) / n;
    c.headline.forEach((h, i) => {
      const x = 0.6 + i * (w + 0.3);
      card(s, x, 2.4, w, 1.9);
      s.addText(h.value, { x: x + 0.3, y: 2.6, w: w - 0.6, h: 0.9, fontFace: F, fontSize: 44, bold: true, color: C.ink });
      s.addText(h.label, { x: x + 0.3, y: 3.55, w: w - 0.6, h: 0.5, fontFace: F, fontSize: 14, color: C.muted });
    });
    c.metrics.slice(0, 4).forEach((m, i) => {
      const y = 4.75 + i * 0.6;
      s.addText(m.metric, { x: 0.6, y, w: 5, h: 0.3, fontFace: F, fontSize: 13, bold: true, color: C.ink });
      s.addText(`${m.current} of ${m.target}`, { x: 10.7, y, w: 2, h: 0.3, fontFace: F, fontSize: 12, color: C.body, align: "right" });
      s.addShape(p.ShapeType.rect, { x: 0.6, y: y + 0.34, w: 12.1, h: 0.1, fill: { color: C.panel }, line: { color: C.panel } });
      s.addShape(p.ShapeType.rect, { x: 0.6, y: y + 0.34, w: Math.max(0.05, Math.min(1, m.pct / 100) * 12.1), h: 0.1, fill: { color: C.accent }, line: { color: C.accent } });
    });
  }
  if (c.monthly.length) {
    const s = frame("Members joining each month", "Momentum");
    s.addChart(p.ChartType.bar, [{ name: "Members", labels: c.monthly.map((m) => m.month), values: c.monthly.map((m) => m.members) }], {
      x: 0.6, y: 2.3, w: 12.1, h: 4.6, barDir: "col", chartColors: [C.accent], showValue: true, dataLabelFontSize: 11, dataLabelColor: C.body,
      catAxisLabelColor: C.muted, valAxisLabelColor: C.muted, valGridLine: { color: C.panel, size: 0.5 }, catAxisLabelFontFace: F, valAxisLabelFontFace: F, showLegend: false,
    });
  }
  {
    const s = frame("Highlights and what's next", "Wins");
    card(s, 0.6, 2.3, 5.9, 4.6);
    card(s, 6.85, 2.3, 5.9, 4.6);
    s.addText("Highlights", { x: 0.9, y: 2.5, w: 5, h: 0.4, fontFace: F, fontSize: 18, bold: true, color: C.ink });
    s.addText(bullets(c.wins.length ? c.wins : ["A strong start together"]), { x: 0.9, y: 3.0, w: 5.4, h: 3.7, fontFace: F, fontSize: 14, color: C.body, valign: "top" });
    s.addText("What's next", { x: 7.15, y: 2.5, w: 5, h: 0.4, fontFace: F, fontSize: 18, bold: true, color: C.ink });
    s.addText(bullets(c.nextSteps), { x: 7.15, y: 3.0, w: 5.4, h: 3.7, fontFace: F, fontSize: 14, color: C.body, valign: "top" });
  }
  if (c.illustrative) {
    for (const sl of slides) {
      sl.addText("PROTOTYPE · illustrative figures only. No real partnership results are shown.", { x: 0, y: 7.12, w: 13.333, h: 0.38, fontFace: "DM Mono", fontSize: 9, color: "F2F0EC", fill: { color: "1B1A17" }, align: "center", margin: 0 });
    }
  }
  return (await p.write({ outputType: "nodebuffer" })) as Buffer;
}
