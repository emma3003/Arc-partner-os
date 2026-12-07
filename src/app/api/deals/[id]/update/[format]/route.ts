import { prisma } from "@/lib/db";
import { buildUpdateContent, buildUpdatePdf, buildUpdatePptx } from "@/lib/partnerUpdate";
import { demoLabelsOn } from "@/lib/demo";

export const runtime = "nodejs";
const slug = (s: string) => s.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; format: string }> }) {
  const { id, format } = await params;
  const d = await prisma.deal.findUnique({ where: { id }, include: { partner: true, snapshots: true } });
  if (!d) return new Response("Deal not found", { status: 404 });
  const c = { ...buildUpdateContent(d), illustrative: await demoLabelsOn() };
  const name = `Arc-${slug(d.partner.name)}-partnership-update`;
  if (format === "pdf") return new Response(new Uint8Array(await buildUpdatePdf(c)), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}.pdf"` } });
  if (format === "pptx")
    return new Response(new Uint8Array(await buildUpdatePptx(c)), {
      headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation", "Content-Disposition": `attachment; filename="${name}.pptx"` },
    });
  return new Response("Unknown format", { status: 400 });
}
