import "server-only";
import PptxGenJS from "pptxgenjs";
import type { ProposalContent, ProposalOption } from "./proposal";

const C = { bg: "F2F0EC", panel: "E6E1D6", card: "FBFAF7", ink: "1B1A17", body: "4A4740", muted: "7A756A", accent: "A24E2E", accentDark: "E39A72" };
const FONT = "DM Sans";
const W = 13.333;

export async function buildProposalPptx(c: ProposalContent): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "Arc";
  pptx.company = "Arc";
  pptx.title = `Arc × ${c.partnerName}`;
  const cat = c.categoryColor.replace("#", "");

  const frame = (title: string, kicker?: string) => {
    const s = pptx.addSlide();
    s.background = { color: C.bg };
    s.addText("Arc", { x: 0.6, y: 0.35, w: 2, h: 0.4, fontFace: FONT, fontSize: 16, bold: true, color: C.ink });
    s.addText(`Arc × ${c.partnerName}`, { x: W - 5.6, y: 0.35, w: 5, h: 0.4, fontFace: FONT, fontSize: 10, color: C.muted, align: "right" });
    if (kicker) s.addText(kicker.toUpperCase(), { x: 0.6, y: 1.0, w: 10, h: 0.3, fontFace: FONT, fontSize: 11, color: C.accent, bold: true, charSpacing: 2 });
    s.addText(title, { x: 0.6, y: 1.3, w: 12, h: 0.9, fontFace: FONT, fontSize: 32, bold: true, color: C.ink });
    return s;
  };
  const bullets = (items: string[], size = 18) => items.map((t) => ({ text: t, options: { bullet: { indent: 18 }, breakLine: true, paraSpaceAfter: 10 } })) as PptxGenJS.TextProps[];
  const card = (s: PptxGenJS.Slide, x: number, y: number, w: number, h: number, fill = C.card) =>
    s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, fill: { color: fill }, line: { color: C.panel, width: 0.75 }, rectRadius: 0.18 });

  // 1. Cover
  {
    const s = pptx.addSlide();
    s.background = { color: C.bg };
    s.addText("Arc", { x: 0.6, y: 0.5, w: 3, h: 0.6, fontFace: FONT, fontSize: 24, bold: true, color: C.ink });
    s.addText(`Arc × ${c.partnerName}`, { x: 0.6, y: 2.3, w: 12, h: 1.2, fontFace: FONT, fontSize: 48, bold: true, color: C.ink });
    s.addText("A partnership proposal", { x: 0.6, y: 3.5, w: 12, h: 0.6, fontFace: FONT, fontSize: 22, color: C.body });
    s.addShape(pptx.ShapeType.rect, { x: 0.6, y: 4.4, w: 0.25, h: 0.25, fill: { color: cat }, line: { color: cat } });
    s.addText(c.categoryLabel, { x: 0.95, y: 4.32, w: 6, h: 0.4, fontFace: FONT, fontSize: 14, color: cat, bold: true });
    s.addText(`${c.date} · v${c.version}`, { x: 0.6, y: 6.6, w: 6, h: 0.4, fontFace: FONT, fontSize: 12, color: C.muted });
    s.addText("Doctor-led preventative health", { x: W - 6.6, y: 6.6, w: 6, h: 0.4, fontFace: FONT, fontSize: 12, color: C.muted, align: "right" });
  }

  // 2. Why us / why you
  {
    const s = frame("Why Arc, why you", "The fit");
    s.addText(c.intro, { x: 0.6, y: 2.2, w: 12, h: 0.8, fontFace: FONT, fontSize: 16, color: C.body });
    card(s, 0.6, 3.15, 5.9, 3.7);
    card(s, 6.85, 3.15, 5.9, 3.7);
    s.addText("Why Arc", { x: 0.9, y: 3.35, w: 5, h: 0.4, fontFace: FONT, fontSize: 18, bold: true, color: C.ink });
    s.addText(bullets(c.whyUs), { x: 0.9, y: 3.85, w: 5.4, h: 2.9, fontFace: FONT, fontSize: 14, color: C.body, valign: "top" });
    s.addText(`Why ${c.partnerName}`, { x: 7.15, y: 3.35, w: 5, h: 0.4, fontFace: FONT, fontSize: 18, bold: true, color: C.ink });
    s.addText(bullets(c.whyYou), { x: 7.15, y: 3.85, w: 5.4, h: 2.9, fontFace: FONT, fontSize: 14, color: C.body, valign: "top" });
  }

  // 3–5. What each side gets
  const gets: [string, string, string[]][] = [
    ["What you get", `For ${c.partnerName}`, c.partnerGets],
    ["What your members get", "For your community", c.membersGet],
    ["What Arc gets", "A fair exchange", c.arcGets],
  ];
  for (const [title, kicker, items] of gets) {
    const s = frame(title, kicker);
    card(s, 0.6, 2.4, 12.1, 4.5);
    s.addText(bullets(items), { x: 1.0, y: 2.7, w: 11.3, h: 4.0, fontFace: FONT, fontSize: 20, color: C.body, valign: "top" });
  }

  // 6. Hero option
  {
    const s = frame(c.hero.label, "Our recommendation");
    card(s, 0.6, 2.4, 12.1, 4.5, C.card);
    s.addShape(pptx.ShapeType.rect, { x: 0.6, y: 2.4, w: 0.12, h: 4.5, fill: { color: C.accent }, line: { color: C.accent } });
    s.addText(c.hero.summary, { x: 1.0, y: 2.7, w: 11.3, h: 1.3, fontFace: FONT, fontSize: 22, color: C.ink, bold: true, valign: "top" });
    s.addText(bullets(c.hero.bullets), { x: 1.0, y: 4.1, w: 11.3, h: 2.6, fontFace: FONT, fontSize: 16, color: C.body, valign: "top" });
  }

  // 7. Alternatives
  {
    const s = frame("Two alternatives", "Other ways to work together");
    const opts: ProposalOption[] = c.alternatives.length ? c.alternatives : [];
    opts.forEach((o, i) => {
      const x = 0.6 + i * 6.25;
      card(s, x, 2.4, 5.85, 4.5);
      s.addText(`Option ${String.fromCharCode(66 + i)}: ${o.label}`, { x: x + 0.3, y: 2.6, w: 5.3, h: 0.5, fontFace: FONT, fontSize: 18, bold: true, color: C.ink });
      s.addText(o.summary, { x: x + 0.3, y: 3.15, w: 5.3, h: 1.3, fontFace: FONT, fontSize: 14, color: C.body, valign: "top" });
      s.addText(bullets(o.bullets), { x: x + 0.3, y: 4.5, w: 5.3, h: 2.2, fontFace: FONT, fontSize: 12, color: C.body, valign: "top" });
    });
    if (!opts.length) s.addText("Alternatives available on request.", { x: 0.6, y: 2.6, w: 12, h: 0.5, fontFace: FONT, fontSize: 16, color: C.muted });
  }

  // 8. Pilot plan
  {
    const s = frame("90-day pilot plan", "How we'd start");
    c.pilot.phases.forEach((ph, i) => {
      const x = 0.6 + i * 4.1;
      card(s, x, 2.4, 3.9, 2.0);
      s.addText(ph.name, { x: x + 0.25, y: 2.55, w: 3.4, h: 0.45, fontFace: FONT, fontSize: 15, bold: true, color: C.accent });
      s.addText(ph.detail, { x: x + 0.25, y: 3.0, w: 3.4, h: 1.3, fontFace: FONT, fontSize: 13, color: C.body, valign: "top" });
    });
    s.addText("90-day success measures", { x: 0.6, y: 4.7, w: 12, h: 0.4, fontFace: FONT, fontSize: 16, bold: true, color: C.ink });
    s.addText(bullets(c.pilot.measures), { x: 0.6, y: 5.15, w: 12, h: 1.8, fontFace: FONT, fontSize: 14, color: C.body, valign: "top" });
  }

  // 9. Next steps
  {
    const s = pptx.addSlide();
    s.background = { color: C.ink };
    s.addText("Arc", { x: 0.6, y: 0.35, w: 2, h: 0.4, fontFace: FONT, fontSize: 16, bold: true, color: C.bg });
    s.addText("NEXT STEPS", { x: 0.6, y: 1.0, w: 10, h: 0.3, fontFace: FONT, fontSize: 11, color: C.accentDark, bold: true, charSpacing: 2 });
    s.addText("Let's build this together", { x: 0.6, y: 1.3, w: 12, h: 0.9, fontFace: FONT, fontSize: 32, bold: true, color: C.bg });
    s.addText(
      c.nextSteps.map((t, i) => ({ text: `${i + 1}.  ${t}`, options: { breakLine: true, paraSpaceAfter: 14 } })),
      { x: 0.6, y: 2.6, w: 12, h: 3.5, fontFace: FONT, fontSize: 22, color: C.bg, valign: "top" },
    );
    s.addText("myarc.com", { x: 0.6, y: 6.6, w: 6, h: 0.4, fontFace: FONT, fontSize: 12, color: C.accentDark });
  }

  return (await pptx.write({ outputType: "nodebuffer" })) as Buffer;
}
