import { prisma } from "@/lib/db";
import { buildProposalPptx } from "@/lib/pptx";
import type { ProposalContent } from "@/lib/proposal";

export const runtime = "nodejs";

const slug = (s: string) => s.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pr = await prisma.proposal.findUnique({ where: { id } });
  const content = (pr?.files as { content?: ProposalContent } | null)?.content;
  if (!pr || !content) return new Response("Proposal not found", { status: 404 });
  const buf = await buildProposalPptx(content);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "Content-Disposition": `attachment; filename="Arc-x-${slug(content.partnerName)}-proposal-v${content.version}.pptx"`,
    },
  });
}
