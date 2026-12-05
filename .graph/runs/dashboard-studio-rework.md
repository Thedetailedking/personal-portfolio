# Graph Run — Dashboard Studio Rework, Groq AI CV Import, Socials & First-Party Analytics

- **Blueprint:** `context/blueprints/dashboard-studio-rework.md`
- **Status:** `verified`
- **Started:** 2026-12-05

## Task Board

| ID | Task | Depends On | State | Attempts | Notes |
|---|---|---|---|---:|---|
| T1 | Extend `convex/schema.ts` & `convex/content.ts` (`siteProfile`, `integrationSettings`, `socialAccounts`, `socialPosts`, `analyticsEvents`, `videoMetrics`, `media`) | — | `verified` | 1 | `convex.test.ts` (6/6) & `tsc --noEmit` green |
| T2 | Install `unpdf@2.2.3`, build `src/lib/secret-box.ts`, `src/lib/ai-cv.ts`, `src/lib/schemas/studio.ts`, & update `env.ts` / `admin.ts` | T1 | `verified` | 1 | 4/4 tests & `tsc --noEmit` green |
| T3 | Upgrade `cv-extractor.ts` (`unpdf` + Groq), `ContentRepository`, `ContentService`, & `api-handlers.ts` | T2 | `verified` | 2 | 16/16 service/CV tests & `tsc --noEmit` green |
| T4 | Wire `/api/analytics/track`, `/api/admin/{media,seed,settings,social-accounts,social-posts,analytics,video-metrics,cv-uploads/[id]/reextract}` & tests | T3 | `verified` | 1 | `studio-routes.test.ts` (2/2) & `tsc --noEmit` green; `tryRevalidateSite` wired |
| T5 | Rework `/dashboard` Studio UI & sync all public pages + RTL tests | T4 | `verified` | 1 | `tsc`, `eslint`, `vitest --coverage` (19 files, 81 tests), `next build` green |
| T6 | Sync durable docs, push Convex, `graphify update .`, live smoke, & independent `/review` | T5 | `verified` | 1 | Independent `/review` **PASS**; `tsc`, `lint`, `vitest --coverage` (83/83), `next build`, & live smoke green |
