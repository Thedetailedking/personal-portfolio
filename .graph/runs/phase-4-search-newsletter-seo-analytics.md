# Graph Run — Phase 4: Search, Newsletter, SEO & Vercel Analytics

- **Blueprint:** `context/blueprints/phase-4-search-newsletter-seo-analytics.md`
- **Status:** `verified`
- **Started:** 2026-12-05
- **Completed:** 2026-12-05

## Task Board

| ID | Task | Depends On | State | Attempts | Notes |
|---|---|---|---|---:|---|
| T1 | Extend `convex/schema.ts` (`newsletterSubscribers`) & `convex/content.ts` (`searchPublicContent` + newsletter CRUD) | — | `verified` | 1 | `convex.test.ts` (6/6) & `tsc --noEmit` green |
| T2 | Install `@vercel/analytics@2.0.1`, env `NEXT_PUBLIC_SITE_URL`, `src/lib/schemas/phase4.ts`, & `src/lib/email.ts` | T1 | `verified` | 1 | 10/10 tests & `tsc --noEmit` green |
| T3 | Extend `ContentRepository`, `ContentService`, & `api-handlers.ts` for search + newsletter | T2 | `verified` | 1 | 11/11 service tests & `tsc --noEmit` green |
| T4 | Wire `/api/search`, `/api/newsletter/**`, `/api/admin/newsletter/**`, `sitemap.ts`, `robots.ts` | T3 | `verified` | 1 | 3/3 route & SEO tests + `tsc --noEmit` green |
| T5 | Build `SearchDialog`, `/search`, `NewsletterSignup`, `/newsletter/unsubscribe`, `AdminNewsletterPanel`, `<Analytics />`, & OG metadata | T4 | `verified` | 2 | Fixed `search-dialog.tsx` effect lint; 65/65 tests (`88.92%` lines), `tsc`, `lint`, `build` green |
| T6 | Sync durable docs, push Convex, `graphify update .`, live smoke, & independent `/review` | T5 | `verified` | 1 | Convex `third-capybara-505` updated, live `next start` smoke (`200`/`401`), `graphify-out/graph.json` (`1,416` nodes), independent `/review` **PASS** |
