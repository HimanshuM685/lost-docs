# Lost Docs

One Next.js app (Vercel) on Neon. Identity: Neon Auth (Managed Better Auth) with Google sign-in. Content/engagement: Neon Postgres via Drizzle.

- Readers: sign in, like/dislike, comment, bookmark, submit articles (owner-approved; you contact authors by email yourself).
- Owner: the account whose verified email equals `OWNER_EMAIL`. Owner UI exists only at `/$OWNER_PATH` (404 everywhere else, including /admin and /dev). Every owner page and action re-checks the owner role server-side.

## Setup
1. Neon: enable Auth on the project's branch (AWS region required): `neon.ts` -> `export default defineConfig({ auth: true })`, then `neon deploy`. Add Google OAuth (own client id/secret for production) and trusted domains: your production URL (`SITE.url` in `src/lib/site.ts`), your Vercel preview URL, localhost.
2. Copy `.env.example` to `.env.local`, fill it (`openssl rand -hex 12` for OWNER_PATH).
3. `npm i && npm run db:migrate`
4. `npm run dev`, sign in with the OWNER_EMAIL Google account. `/account` then shows an "Open editor dashboard" link (the owner area lives at `/<OWNER_PATH>`; if you forget the path, read `OWNER_PATH` in Vercel env or sign in and use that link). If `OWNER_PATH` is missing/short or the email is unverified, `/account` tells you why.
5. Write articles in the owner area (`/<OWNER_PATH>/articles`). The app ships with no content: nothing is seeded.

Schema change: edit `src/db/schema.ts`, `npm run db:generate`, `npm run db:migrate`. `npm test` runs the checks.
Public pages are ISR (1h); owner actions revalidate immediately. Engagement (likes/comments) loads client-side so articles stay cached.
A cached `[param]` route must export `generateStaticParams` (even returning `[]`) and must not read `searchParams`, or Next renders it on every request.

## Fonts
Headlines use Bricolage Grotesque, text and UI use Hanken Grotesk, code uses JetBrains Mono (all open, loaded with `next/font/google` in `src/app/layout.tsx`). They stand in for TechCrunch's licensed Yellix (display) and NB International Pro (text). If you buy those licences, put the files in `src/app/fonts/` and replace the three imports with `next/font/local`, keeping the variable names `--font-display`, `--font-sans` and `--font-code`.

## Design system
Ink `#101615` masthead and footer, white canvas, teal `#007575` section mastheads, one highlighter `#e8f26a` (Most popular only). Imageless stories become colour-block covers (`src/lib/cover.ts`). The main site (`007575.xyz`, separate repo) uses the same tokens in its `styles.css`; keep both in step.
