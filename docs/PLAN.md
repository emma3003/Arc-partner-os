# Arc Partner OS: build plan

## Stack decisions
- **Next.js 16 (App Router) + TypeScript + Tailwind v4**, server components for reads, server actions for writes. No separate API layer to maintain.
- **Postgres on Neon** via the Vercel Marketplace (free plan, sets env vars automatically). Prisma 6. Supabase also works (see README).
- **Vercel** hosting. The `vercel-build` script runs migrations and seeds an empty database once, so there is no terminal step.
- **Files on Vercel**: the server filesystem is read-only, so proposals (.pptx), contracts (.docx/.pdf) and partner updates are generated on demand and streamed as downloads; the database stores versions and the inputs, not file paths.
- **Auth**: a simple `APP_PASSWORD` gate from Phase 1 (moved forward from Phase 4 because the app is on the public internet from day one).
- **AI**: one server-side helper (`src/lib/ai.ts`) using the Anthropic SDK with structured JSON output and optional web search. No key = clear "add your API key" state.
- **Drag and drop**: dnd-kit with touch support (press-and-hold) so the board works on iPad.

## Phases
1. **Foundation (done)**: setup, brand theme, Prisma schema (all models), seed data, Dashboard (Kanban + timeline + key numbers), Archetype (versions, cohorts, AI suggestions), Sourcing (table, filters, add, CSV import, partner page with contacts and outreach timeline), Settings (status, reset sample data), password login, Vercel deploy.
2. **Deal making (done)**: Briefs (manual + AI with sources and per-field verification), Negotiation (model scoring for both sides, hero + 2 alternatives, internal economics panel, conversation counter), proposal .pptx, contract .docx/PDF, deal conclusion.
3. **Running partnerships (done)**: Tracking (terms, metrics vs target, renewal timeline, check-ins, snapshots + CSV), Maintaining (partner update PDF and slides, improvement log, end recommendation), Analytics with insight cards (minimum data thresholds), outreach timing, membership CSV vs launches, Calendar & News with tick/cross learning, Launch kit (template + AI).
4. **Live integrations**: AI web research, Google Places (paid, ask first), RSS news, membership CSV then API.

## Paid services (ask before adding)
- Anthropic API (requested; optional key)
- Google Places API (Phase 4)
- Vercel Pro if used commercially
