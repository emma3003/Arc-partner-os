# Arc Partner OS

A web app for Arc's Founding Partnerships Manager: source, research, negotiate, track and maintain partnerships, and learn from the data over time.

Next.js (App Router) · TypeScript · Tailwind · Prisma · Postgres (Neon) · deployed on Vercel.

## Deploy from an iPad (no terminal needed)

You need a free GitHub account (you have one), a free Vercel account and a free Neon database. It takes about 10 minutes, all in Safari.

1. **Create the Vercel project**
   - Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
   - Import the `arc-partner-os` repository. If you're asked which branch, pick the one with the latest work (see "Branches" below).
   - **Don't press Deploy yet** if it lets you expand settings. If it deploys straight away, that's fine: the first build will fail because there's no database yet. Carry on.

2. **Add a Postgres database (Neon, free plan)**
   - In the Vercel project, open the **Storage** tab → **Create Database** → choose **Neon** (Serverless Postgres) → Free plan → region **London (eu-west-2)** if offered → Create.
   - Connect it to the project for all environments. This sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for you.

3. **Set a password** (strongly recommended: the app holds contact details)
   - Project → **Settings → Environment Variables** → add `APP_PASSWORD` with a password of your choice.

4. **(Optional) Turn on AI features**
   - Add `ANTHROPIC_API_KEY` in the same place. Get one at [console.anthropic.com](https://console.anthropic.com) (pay-as-you-go). Without it, AI buttons show an "add your API key" message and everything else works.

5. **Deploy**
   - **Deployments** tab → the latest deployment → **⋯ → Redeploy**.
   - The build creates the tables and loads the sample data the first time. Later deploys never overwrite your data.
   - Open the URL Vercel gives you. Add it to your Home Screen from Safari's Share menu for an app-like icon.

### Using Supabase instead of Neon
Create a Supabase project, then in Vercel set:
- `DATABASE_URL` = the **Transaction pooler** connection string (port 6543) with `?pgbouncer=true` added at the end
- `DATABASE_URL_UNPOOLED` = the **Direct connection** string (port 5432)

### Costs to know about
- Neon free plan and Vercel are free to start. Note that Vercel's free **Hobby** plan is meant for personal, non-commercial use; for company use Vercel expects the **Pro** plan (about $20/month). Your call.
- Anthropic API: pay per use, only if you add a key.
- Google Places (Phase 4) is a paid Google API. I'll ask before wiring it in.

### Branches
Work is developed on a feature branch and merged to `main`. Vercel deploys `main` to your production URL and gives every other branch its own preview URL, so you can test a phase before merging.

## Environment variables

| Name | Required | What it does |
| --- | --- | --- |
| `DATABASE_URL` | yes | Pooled Postgres connection (set by the Neon integration) |
| `DATABASE_URL_UNPOOLED` | yes | Direct connection, used for migrations (set by the Neon integration) |
| `APP_PASSWORD` | recommended | Single-user password. Empty = no login |
| `ANTHROPIC_API_KEY` | no | Enables AI features |

## Local development (if you ever have a computer)

```bash
cp .env.example .env      # fill in a Postgres URL
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

## Data rules built into the app
- Internal economics never appear on partner-facing outputs.
- No LinkedIn scraping. Contacts are typed in or come from compliant sources; AI only suggests a role to look for.
- Work contact details only; every contact has a "Delete contact" action (UK GDPR).
- AI output is editable and marked unverified until checked.
- Partners named "(sample)" are fictional history so tracking and analytics have data. Reset or clear them from Settings.
