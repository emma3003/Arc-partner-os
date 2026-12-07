import { prisma } from "@/lib/db";
import { buildContractDocx, buildContractPdf, TEMPLATE_TYPES, type ContractTerms, type TemplateType } from "@/lib/contract";

export const runtime = "nodejs";

const slug = (s: string) => s.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; format: string }> }) {
  const { id, format } = await params;
  const c = await prisma.contract.findUnique({ where: { id }, include: { partner: true } });
  if (!c || !(c.templateType in TEMPLATE_TYPES)) return new Response("Contract not found", { status: 404 });
  const type = c.templateType as TemplateType;
  const terms = c.agreedTerms as unknown as ContractTerms;
  const name = `Arc-${slug(c.partner.name)}-${slug(TEMPLATE_TYPES[type])}`;
  if (format === "docx") {
    const buf = await buildContractDocx(type, terms);
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${name}.docx"`,
      },
    });
  }
  if (format === "pdf") {
    const buf = await buildContractPdf(type, terms);
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}.pdf"` } });
  }
  return new Response("Unknown format", { status: 400 });
}
