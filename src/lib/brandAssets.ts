import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type PptxGenJS from "pptxgenjs";

/** Brand images from public/brand, read once. Included in the server bundle via next.config outputFileTracingIncludes. */
const cache = new Map<string, Buffer>();
export function brandFile(name: string): Buffer {
  if (!cache.has(name)) cache.set(name, readFileSync(path.join(process.cwd(), "public", "brand", name)));
  return cache.get(name)!;
}
const mime = (n: string) => (n.endsWith(".png") ? "image/png" : "image/jpeg");
/** pptxgenjs wants "image/png;base64,...." without the "data:" prefix. */
export const pptxData = (name: string) => `${mime(name)};base64,${brandFile(name).toString("base64")}`;

/** The Arc wordmark: asterisk + lowercase "arc". */
export function pptxWordmark(s: PptxGenJS.Slide, x: number, y: number, opts: { size?: number; light?: boolean } = {}) {
  const size = opts.size ?? 16;
  const h = (size / 72) * 0.95;
  s.addImage({ data: pptxData(opts.light ? "asterisk-white.png" : "asterisk.png"), x, y: y + h * 0.12, w: h * 0.8, h: h * 0.8 });
  s.addText("arc", { x: x + h * 0.95, y: y - h * 0.15, w: 2, h: h * 1.3, fontFace: "DM Sans", fontSize: size * 1.2, color: opts.light ? "FFFFFF" : "1B1A17", margin: 0, valign: "middle" });
}
