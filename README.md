# Lost Docs

Next.js (App Router) + Neon Postgres + Drizzle, deployed on Vercel. Articles live in the `articles` table and are written in `/admin` (password + TOTP 2FA).

## Setup
1. Vercel: add the Neon integration (Marketplace) and Vercel Blob. Copy env to `.env.local` (see `.env.example`). Generate `TOTP_ENC_KEY` with `openssl rand -hex 32`.
2. `npm i && npm run db:migrate` (tables from `drizzle/`)
3. `npm run admin` (creates/resets the admin; rerun = password + 2FA recovery)
4. `npm run db:seed` (topics + imports `scripts/seed-articles/*.md`; delete that folder after)
5. `npm run dev`, log in at `/admin/login`, set up 2FA.

Schema change: edit `src/db/schema.ts`, `npm run db:generate`, `npm run db:migrate`.
Public pages are ISR (1h); saving in admin revalidates immediately. `npm test` runs the small checks.

## Before launch
Delete `hello-lost-docs` placeholder, write real articles, fill Analytics in `/privacy`, set `NEXT_PUBLIC_ADSENSE_*`, turn on Google's EEA consent message in AdSense, link from 007575.xyz, reach 15 articles then request AdSense review.
