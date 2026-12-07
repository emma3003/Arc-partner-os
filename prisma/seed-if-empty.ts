// Runs during the Vercel build: loads sample data only when the database is empty,
// so redeploys never overwrite your real data.
import { PrismaClient } from "@prisma/client";
import { seedDatabase } from "../src/lib/seed";

const prisma = new PrismaClient();
(async () => {
  const count = await prisma.partner.count();
  if (count === 0) {
    await seedDatabase(prisma);
    console.log("Empty database: loaded sample data.");
  } else {
    console.log(`Database has ${count} partners: skipping seed.`);
  }
})()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
