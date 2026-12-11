# Graph Report - lost-docs  (2026-12-11)

## Corpus Check
- Corpus is ~22,821 words - fits in a single context window. You may not need a graph.

## Summary
- 453 nodes · 1096 edges · 22 communities (17 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Submissions, Owner Actions & Seeding
- Homepage, Topics & Story River
- Reader Engagement & Comments
- Account, Login & Profile
- Root Layout, RSS & Static Pages
- Site Chrome, Layout & Ads
- Article Pages, Search & OG
- Hero Image Processing & Rate Limits
- Dev Dependencies & Drizzle Config
- README & Seeded Editorial Docs
- TypeScript Compiler Config
- Core Runtime Dependencies
- Markdown Rendering Pipeline
- Neon Auth & Route Proxy
- NPM Scripts
- Next.js Agent Rules
- Next.js Security & CSP Config
- Favicon Brand Identity
- Vercel Deployment Config
- Reading Time Dependency
- Rehype Stringify Dependency
- Remark Rehype Dependency

## God Nodes (most connected - your core abstractions)
1. `next` - 35 edges
2. `requireOwner()` - 23 edges
3. `drizzle-orm` - 20 edges
4. `db` - 18 edges
5. `SITE` - 17 edges
6. `ownerBase()` - 16 edges
7. `compilerOptions` - 16 edges
8. `audit()` - 15 edges
9. `articles` - 13 edges
10. `timeAgo()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `Seeded Owner Articles` --references--> `How a gasless x402 payment settles`  [INFERRED]
  README.md → scripts/seed-articles/gasless-x402-payment-settles.md
- `Seeded Owner Articles` --references--> `How Google Cloud manages infrastructure through its web interface`  [INFERRED]
  README.md → scripts/seed-articles/google-cloud-console-infrastructure.md
- `Seeded Owner Articles` --references--> `Running many prototypes on one domain`  [INFERRED]
  README.md → scripts/seed-articles/many-prototypes-one-domain.md
- `Seeded Owner Articles` --references--> `Selling an API without API keys`  [INFERRED]
  README.md → scripts/seed-articles/selling-an-api-without-api-keys.md
- `Hello, Lost Docs (placeholder)` --conceptually_related_to--> `Lost Docs`  [INFERRED]
  scripts/seed-articles/hello-lost-docs.md → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Lost Docs Seed Articles Corpus** — readme_seed_articles, scripts_seed_articles_gasless_x402_payment_settles_article, scripts_seed_articles_google_cloud_console_infrastructure_article, scripts_seed_articles_hello_lost_docs_article, scripts_seed_articles_many_prototypes_one_domain_article, scripts_seed_articles_selling_an_api_without_api_keys_article [INFERRED 0.85]

## Communities (22 total, 5 thin omitted)

### Community 0 - "Submissions, Owner Actions & Seeding"
Cohesion: 0.08
Nodes (54): drizzle-orm, next, deleteDraft(), FormState, previewMarkdown(), saveSubmission(), dynamic, GET() (+46 more)

### Community 1 - "Homepage, Topics & Story River"
Cohesion: 0.09
Nodes (36): Home(), revalidate, generateMetadata(), Props, TopicPage(), byline(), Popular(), PromiseStrip() (+28 more)

### Community 2 - "Reader Engagement & Comments"
Cohesion: 0.12
Nodes (32): addComment(), deleteOwnComment(), Engagement, guard(), loadEngagement(), ownerEmail(), published(), react() (+24 more)

### Community 3 - "Account, Login & Profile"
Cohesion: 0.10
Nodes (26): clearDisplayName(), deleteMyComment(), ProfileState, saveDisplayName(), NameForm(), Account(), dynamic, metadata (+18 more)

### Community 4 - "Root Layout, RSS & Static Pages"
Cohesion: 0.08
Nodes (17): code, display, metadata, sans, esc(), GET(), revalidate, metadata (+9 more)

### Community 5 - "Site Chrome, Layout & Ads"
Cohesion: 0.14
Nodes (22): react@^19.3.1, react, NotFound(), SiteLayout(), AdInit(), CompactFooter(), Footer(), Masthead() (+14 more)

### Community 6 - "Article Pages, Search & OG"
Cohesion: 0.15
Nodes (21): GET(), revalidate, ArticlePage(), generateMetadata(), P, revalidate, metadata, Search() (+13 more)

### Community 7 - "Hero Image Processing & Rate Limits"
Cohesion: 0.12
Nodes (16): sharp, rateEvents, ALLOWED, encodeHero(), isOurBlob(), GLOBAL_PER_DAY, HeroFields, MAX_INPUT (+8 more)

### Community 8 - "Dev Dependencies & Drizzle Config"
Cohesion: 0.13
Nodes (20): devDependencies, drizzle-kit@^0.31.11, gray-matter@^4.0.3, tsx@^4.23.15, @types/hast@^3.0.5, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0 (+12 more)

### Community 9 - "README & Seeded Editorial Docs"
Cohesion: 0.13
Nodes (17): Design System & Colour-Block Covers, Lost Docs, Neon Auth (Managed Better Auth), Neon Postgres via Drizzle, Reader Capabilities, Seeded Owner Articles, Typography System, How a gasless x402 payment settles (+9 more)

### Community 10 - "TypeScript Compiler Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 11 - "Core Runtime Dependencies"
Cohesion: 0.11
Nodes (18): dependencies, drizzle-orm@^0.45.4, @neondatabase/serverless@^1.2.2, next@^16.5.1, react-dom@^19.3.1, remark-parse@^11.0.0, sharp@^0.35.6, unified@^11.0.5 (+10 more)

### Community 12 - "Markdown Rendering Pipeline"
Cohesion: 0.16
Nodes (13): rehype-sanitize@^6.0.0, rehype-slug@^6.0.0, remark-gfm@^4.0.1, @shikijs/rehype@^4.6.1, rehype-sanitize, rehype-slug, remark-gfm, @shikijs/rehype (+5 more)

### Community 13 - "Neon Auth & Route Proxy"
Cohesion: 0.16
Nodes (12): @neon/auth@^0.8.2, @neon/auth, DELETE, GET, PATCH, POST, PUT, auth (+4 more)

### Community 14 - "NPM Scripts"
Cohesion: 0.25
Nodes (8): scripts, build, db:generate, db:migrate, db:seed, dev, start, test

### Community 15 - "Next.js Agent Rules"
Cohesion: 0.67
Nodes (3): AGENTS.md (Next.js Agent Instructions), Next.js Agent Rules, Next.js Experimental Agent Upgrade

### Community 17 - "Favicon Brand Identity"
Cohesion: 1.00
Nodes (3): Bold Serif Monogram 'L' Brand Mark, Teal (#007575) and Parchment (#f4f1ea) Icon Palette, Lost Docs Favicon SVG

## Knowledge Gaps
- **8 isolated node(s):** `Next.js Agent Rules`, `Next.js Experimental Agent Upgrade`, `Neon Postgres via Drizzle`, `Typography System`, `Design System & Colour-Block Covers` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 131 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Submissions, Owner Actions & Seeding` to `Homepage, Topics & Story River`, `Reader Engagement & Comments`, `Account, Login & Profile`, `Root Layout, RSS & Static Pages`, `Site Chrome, Layout & Ads`, `Article Pages, Search & OG`, `Dev Dependencies & Drizzle Config`, `Core Runtime Dependencies`, `Neon Auth & Route Proxy`, `Next.js Security & CSP Config`?**
  _High betweenness centrality (0.250) - this node is a cross-community bridge._
- **What connects `Next.js Agent Rules`, `Next.js Experimental Agent Upgrade`, `Neon Postgres via Drizzle` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Submissions, Owner Actions & Seeding` be split into smaller, more focused modules?**
  _Cohesion score 0.08293224731580896 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `Submissions, Owner Actions & Seeding` to `Reader Engagement & Comments`, `Account, Login & Profile`, `Article Pages, Search & OG`, `Hero Image Processing & Rate Limits`, `Dev Dependencies & Drizzle Config`, `Core Runtime Dependencies`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `Homepage, Topics & Story River` be split into smaller, more focused modules?**
  _Cohesion score 0.09071117561683599 - nodes in this community are weakly interconnected._
- **Why does `SITE` connect `Root Layout, RSS & Static Pages` to `Submissions, Owner Actions & Seeding`, `Homepage, Topics & Story River`, `Account, Login & Profile`, `Site Chrome, Layout & Ads`, `Article Pages, Search & OG`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `Reader Engagement & Comments` be split into smaller, more focused modules?**
  _Cohesion score 0.12012012012012012 - nodes in this community are weakly interconnected._