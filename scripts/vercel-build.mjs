// Vercel build: set up the database, load sample data if it's empty, then build the app.
// Accepts the variable names set by the Vercel Neon integration (DATABASE_URL, DATABASE_URL_UNPOOLED)
// and the Vercel Supabase / Postgres integrations (POSTGRES_PRISMA_URL, POSTGRES_URL, POSTGRES_URL_NON_POOLING).
import { execSync } from "node:child_process";

const env = { ...process.env };
env.DATABASE_URL ||= env.POSTGRES_PRISMA_URL || env.POSTGRES_URL || "";
env.DATABASE_URL_UNPOOLED ||= env.POSTGRES_URL_NON_POOLING || env.DATABASE_URL;

if (!env.DATABASE_URL) {
  console.error(`
==================================================================
 No database found.
 In Vercel: open your project → Storage → Create Database → Neon
 (free plan), connect it to this project for all environments,
 then Deployments → ⋯ → Redeploy.
==================================================================
`);
  process.exit(1);
}

const run = (cmd) => {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: "inherit", env });
};

run("npx prisma generate");
try {
  run("npx prisma migrate deploy");
} catch {
  console.error(`
==================================================================
 Couldn't set up the database tables.
 Check that the database is connected to this project in Vercel
 (Storage tab) and that it isn't paused, then redeploy.
==================================================================
`);
  process.exit(1);
}
run("npx tsx prisma/seed-if-empty.ts");
run("npx next build");
