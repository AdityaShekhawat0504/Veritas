# Veritas

[![CI](https://github.com/AdityaShekhawat0504/Veritas/actions/workflows/ci.yml/badge.svg)](https://github.com/AdityaShekhawat0504/Veritas/actions/workflows/ci.yml)

**Know when the reason you invested stops being true.**

Live: <https://veritas-rose-beta.vercel.app>

Veritas turns an investment memo into a structured thesis, checks each assumption
behind it against current web sources, and tells you when the evidence turns. Every
status change is backed by a citation you can click, and everything is kept as an
audit trail.

Veritas reports on the assumptions behind a decision. It does not give buy, sell or
hold recommendations and never produces price targets.

## What it does

1. **Memo to thesis.** Paste a memo. `gpt-5.4` extracts the claim, direction,
   horizon, conviction and decision, plus the few load-bearing assumptions, each
   tagged *critical* or *supporting* and with a category (company, industry, macro,
   regulatory, valuation, other). You review and edit the extraction before saving.
2. **Evidence-backed checks.** *Check thesis now* researches every assumption in
   parallel with `gpt-5.4-mini` and the hosted web search tool. Each result has a
   status (holding, weakening, contradicted), a short reason, a confidence level and
   the sources it cited. Sources come only from the model's URL citations, never
   from generated text. **No citation, no status change:** an uncited result keeps
   the prior status and is marked *Unverified*.
3. **History and overrides.** Every check is stored, append-only. You can override
   any status with a note. Later automatic checks never overwrite your override, and
   clearing it restores the latest automatic result.
4. **Integrity score.** A weighted score of the assumption statuses, with its
   history line, and a banner when your stated conviction is out of line with it.
5. **Monitoring and alerts.** A daily job checks every thesis that is due (weekly by
   default; daily or off per thesis). It raises an alert when a critical assumption
   is contradicted, an assumption gets worse, or the score drops by at least your
   threshold (10 points by default, set in *Settings*). Alerts show in the app with
   an unread count.

Each account sees only its own theses. A new account starts empty with a one-click
*Load samples* button.

### Integrity score

A pure function in `lib/score.ts`:

```
holding = 1.0   weakening = 0.5   contradicted = 0.0
critical × 2    supporting × 1

score = round( 100 × Σ(statusValue × weight) / Σ(weight) )
```

Every computed score is stored as a `Check` row with the previous score and what
triggered it (manual, scheduled or override).

## Stack

Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 ·
Prisma · Neon Postgres · Auth.js v5 (Google OAuth) · OpenAI Responses API with web
search · zod · Vitest · GitHub Actions · Vercel (hosting and cron)

## Safeguards

- **Validated input.** Every API route validates its body with zod and caps lengths.
- **Daily quotas per user:** 20 decompositions and 50 check runs, logged with token
  usage in `UsageLog`.
- **Prompt-injection guard.** Memo text and web pages are treated as data; the
  prompts say so explicitly.
- **Security headers:** Content Security Policy, HSTS, `X-Frame-Options: DENY`,
  `nosniff`, a strict referrer policy.
- **Environment checked at boot** (`lib/env.ts`): the server refuses to start with a
  missing or malformed variable.
- **Per-user isolation** in the data layer: every query in `lib/db.ts` takes a
  `userId`.
- **Cron endpoint** accepts only a bearer `CRON_SECRET` (constant-time compare) and
  claims each thesis before checking it, so an overlapping run cannot check it twice.

## Project layout

```
/app
  /                         Landing page (signed out) or dashboard
  /signin                   Google sign-in
  /thesis/new               Memo editor and decomposition
  /thesis/[id]              Assumptions, sources, history, overrides, score
  /alerts                   Alerts, marked read on open
  /settings                 Score-drop alert threshold
  /privacy, /imprint        Legal pages (placeholders)
  /api/decompose            POST memo -> structured thesis
  /api/theses               POST a confirmed thesis
  /api/theses/[id]/override POST set or clear a status override
  /api/theses/[id]/frequency POST auto-check frequency
  /api/check                POST run a check now
  /api/cron/daily           GET scheduled checks (Vercel Cron, 05:00 UTC)
  /api/samples              POST clone the demo theses into your account
/lib
  prompts.ts                Every prompt
  decompose.ts              Memo -> thesis
  check.ts                  Assumption -> status, reason, confidence, sources
  runCheck.ts               Checks a whole thesis and records the run
  score.ts                  Integrity score (pure)
  alerts.ts, scheduler.ts   Alert rules and scheduling (pure)
  quota.ts, validation.ts   Quotas and request schemas
  env.ts                    Environment validation
  db.ts                     The only module that touches Prisma
/prisma                     Schema, migrations, local seed
middleware.ts               Gates every page behind sign-in
vercel.json                 Cron schedule
```

## Setup

```bash
npm install
cp .env.example .env.local      # fill in the values below
npx prisma migrate dev          # create the schema
npm run dev                     # http://localhost:3000
```

Environment variables (all server-side, never `NEXT_PUBLIC_`):

| Variable | What it is |
| --- | --- |
| `OPENAI_API_KEY` | OpenAI key for decomposition and checks |
| `DATABASE_URL` | Neon **pooled** connection (`…-pooler.…`), used at runtime |
| `DIRECT_URL` | Neon **direct** connection, used by `prisma migrate` |
| `AUTH_SECRET` | `npx auth secret` |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google Cloud Console → Credentials → OAuth client |
| `CRON_SECRET` | Optional locally, required for scheduled checks: `openssl rand -hex 32` |

The database URLs belong in both `.env.local` (Next runtime) and `.env` (Prisma CLI).
Google OAuth needs the redirect URI `http://localhost:3000/api/auth/callback/google`
in development and `https://YOUR-DOMAIN/api/auth/callback/google` in production.

To trigger the scheduled job locally:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/daily
```

Optional: `npm run seed` creates a local `demo@veritas.local` user with the sample
theses. Real users are never seeded automatically.

## Scripts

| Command | |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | `prisma generate && prisma migrate deploy && next build` |
| `npm test` | Vitest: score, check parsing, alerts, scheduling, quotas, validation, env (38 tests) |
| `npm run lint` | ESLint |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:reset` | Drop, re-migrate and re-seed the **local** database |
| `npm run seed` | Seed the demo user |

CI runs type checking, lint, tests and a production build on every push.

## Deploy

Deployed on Vercel; pushing to `main` deploys production. Set the variables above in
Vercel (plus `AUTH_URL` set to the production domain) and add the production callback
URL to the Google OAuth client. The build runs `prisma migrate deploy` before
`next build`, so migrations apply on deploy. Schema changes go through
`prisma migrate`, never `db push`. The daily check is defined in `vercel.json`;
Vercel sends `CRON_SECRET` with each call.

## Limitations

- **Web search quality bounds the checks.** A check is only as good as the sources
  the search finds; paywalled research and private data are out of reach.
- **In-app alerts only.** Email alerts are not built yet.
- **No market data or outcome tracking yet.** Veritas tracks whether the reasons
  still hold, not the position's return.
- **Sample theses** start with hand-written statuses until their first check.
