# Lost Docs

Astro static site for articles.007575.xyz. Articles are Markdown in `src/content/articles/` (`draft: true` hides them).

    npm run dev      # local
    npm run build    # astro build + pagefind index -> dist/

## Env (optional, `.env`)
- `PUBLIC_ADSENSE_CLIENT` e.g. `ca-pub-123`, `PUBLIC_ADSENSE_SLOT`: ads stay hidden until both are set.
- Turn on Google's EEA consent message in the AdSense console (Privacy & messaging); no code needed.

## Before launch
- Delete `hello-lost-docs.md`; publish 5 articles (flip `draft`).
- Fill the Analytics section in `src/pages/privacy.astro`; set up Search Console.
- Link Lost Docs from the 007575.xyz home page.
- Reach 15 articles, then request AdSense review.
- Add real engraving-style hero images (`heroImage` in frontmatter).
