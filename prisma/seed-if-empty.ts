// Runs during the Vercel build: loads sample data only when the database is empty,
// so redeploys never overwrite your real data.
import { PrismaClient } from "@prisma/client";
import { seedDatabase, OLD_ARCHETYPE_DESCRIPTION, ARCHETYPE_DESCRIPTION, ARCHETYPE_TRAITS } from "../src/lib/seed";

const prisma = new PrismaClient();
(async () => {
  const count = await prisma.partner.count();
  if (count === 0) {
    await seedDatabase(prisma);
    console.log("Empty database: loaded sample data.");
  } else {
    console.log(`Database has ${count} partners: skipping seed.`);
    // One-off upgrade: replace the original seeded archetype text if it was never edited.
    const old = await prisma.archetype.findFirst({ where: { description: OLD_ARCHETYPE_DESCRIPTION } });
    if (old) {
      const version = old.version + 1;
      await prisma.archetype.update({
        where: { id: old.id },
        data: {
          description: ARCHETYPE_DESCRIPTION,
          traits: ARCHETYPE_TRAITS,
          version,
          versions: { create: { version, name: old.name, description: ARCHETYPE_DESCRIPTION, traits: ARCHETYPE_TRAITS } },
        },
      });
      console.log("Updated the seeded archetype to the new text (saved as a new version).");
    }
  }
})()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
