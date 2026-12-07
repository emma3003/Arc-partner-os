import { prisma } from "@/lib/db";
import { aiEnabled } from "@/lib/ai";
import { PageHeader } from "@/components/ui";
import { ArchetypeEditor } from "./ArchetypeEditor";

export default async function ArchetypePage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const all = await prisma.archetype.findMany({ orderBy: { createdAt: "asc" }, include: { versions: { orderBy: { version: "desc" } } } });
  const current = all.find((a) => a.id === id) ?? all.find((a) => a.isActive) ?? all[0];
  return (
    <div>
      <PageHeader title="Archetype" subtitle="Who we're partnering to reach. Every brief, pitch and suggestion is written with this person in mind." />
      {current ? (
        <ArchetypeEditor
          key={`${current.id}-${current.version}`}
          archetype={{
            id: current.id,
            name: current.name,
            description: current.description,
            traits: (current.traits ?? {}) as Record<string, string[]>,
            isActive: current.isActive,
            version: current.version,
          }}
          all={all.map((a) => ({ id: a.id, name: a.name, isActive: a.isActive }))}
          versions={current.versions.map((v) => ({ id: v.id, version: v.version, createdAt: v.createdAt.toISOString(), name: v.name }))}
          aiEnabled={aiEnabled()}
        />
      ) : (
        <p>No archetype yet. Load sample data from Settings.</p>
      )}
    </div>
  );
}
