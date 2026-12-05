# Phase 4 — Search, Newsletter, SEO & Vercel Analytics — Implementation Blueprint

### Goal & Observable Behavior
Complete the v1 **Personal Portfolio Platform** roadmap (`context/build-plan.md` Phase 4) by adding global search across all published portfolio content, optional Resend-backed newsletter subscriptions & admin broadcasts, dynamic SEO metadata + `sitemap.xml` / `robots.txt`, and **Vercel Analytics** (`@vercel/analytics`):
- **Global Search (`/api/search`, `SearchDialog`, and `/search`):**
  - Visitors can open global search from the desktop header, the mobile `More` sheet (`Cmd/Ctrl+K` shortcut supported), or `/search`.
  - Queries run server-side against Convex `searchIndex` definitions (`search_projects`, `search_insights`, `search_resources` — plus matching summaries/tags/categories) and `InMemoryContentRepository` offline fallback.
  - Results identify content type (`Project`, `Article`, `Short post`, `Video`, `Resource`) and link directly to the destination page (or external video URL with `rel="noopener noreferrer"`).
  - **Strict Privacy & Security:** Never returns `draft`, `archived`, `hidden`, future `scheduled` insights, `enquiries`, or `cvUploads`; rate-limited per IP; special/control characters stripped cleanly; empty queries return a calm empty state.
- **Newsletter Subscription, Unsubscribe & Admin Broadcasts (`/api/newsletter/*`, `/newsletter/unsubscribe`, Dashboard Newsletter Tab):**
  - Optional newsletter signup card (`NewsletterSignup`) in the site footer / Insights & Resources invitation — **never** gating access to any free resource, insight, or page.
  - `POST /api/newsletter/subscribe` validates email format (blocking CR/LF header injection), rate-limits per IP, stores/reactivates the subscriber idempotently in Convex (`newsletterSubscribers` — duplicate active emails succeed gracefully without leaking subscriber existence), and sends a welcome email via **Resend** (`src/lib/email.ts`) containing a unique one-click unsubscribe link (`/newsletter/unsubscribe?token=...`).
  - `/newsletter/unsubscribe` (`POST /api/newsletter/unsubscribe`) marks the matching subscriber `unsubscribed` with zero login required.
  - Admin **Newsletter** tab in `/dashboard` lists subscriber counts (`active` / `unsubscribed`), allows removing subscribers, and lets the admin compose & send a **Newsletter Broadcast** (`POST /api/admin/newsletter/send`) to all active subscribers via Resend (gracefully summarizing `sentCount` / `failedCount` / `skippedReason` if Resend is not yet configured locally).
- **SEO Metadata, `sitemap.xml` & `robots.txt`:**
  - Add optional `NEXT_PUBLIC_SITE_URL` env config (falling back cleanly to `VERCEL_URL` or `https://augustine-ezekiel.vercel.app`) for `metadataBase`, canonical OpenGraph/Twitter tags, `src/app/sitemap.ts`, and `src/app/robots.ts`.
  - Dynamic `sitemap.xml` lists all public pages plus every **published** project (`/work/[slug]`) and **published** on-site insight (`/insights/[slug]`)—excluding drafts, `/admin`, `/dashboard`, and `/newsletter/unsubscribe`.
  - `robots.txt` permits public indexing while disallowing `/admin`, `/dashboard`, `/api/`, and `/newsletter/unsubscribe`.
- **Vercel Analytics (`@vercel/analytics@2.0.1`):**
  - Install `@vercel/analytics` (`2.0.1`, verified latest on npm) and mount `<Analytics />` from `@vercel/analytics/next` inside `src/app/layout.tsx` (isolated behind `layout.tsx` per `context/architecture.md` §7).

---

### Existing Context & Applicable Lessons
- **Verified Code State (Phases 1–3 Complete — Confirmed via Graphify `1,287` nodes):**
  - Next.js `16.5.0`, React `19.3.1`, Tailwind CSS `4.3.5`, Zod `4.6.7`, `convex@1.51.1`, `resend@6.42.0`, `lucide-react@1.87.0`, Vitest `5.1.2`.
  - `convex/schema.ts` already defines `search_projects`, `search_insights`, and `search_resources` search indexes.
  - `src/lib/email.ts` (`stripHeaderBreaks`, `escapeHtml`, `EmailClientLike`) and `src/server/auth/rate-limiter.ts` (`LoginRateLimiter`) are verified and reusable.
- **Applicable Lessons (`context/lessons.md`):**
  - `vitest.config.ts` enforces `>= 80%` coverage (`lines`, `statements`, `functions`).
  - Never place a root `src/app/loading.tsx` above `[slug]` routes.
  - Never import `@/server/*` inside `src/components/**` (enforced by `eslint.config.mjs`).
  - Every exported `queryGeneric` / `mutationGeneric` in `convex/` **must** call `assertServerSecret(args.serverSecret)` (enforced by `src/lib/__tests__/convex.test.ts`).
  - Always verify `requireAdminToken(request, deps)` **before** parsing JSON bodies on admin endpoints.
- **New Production Dependency for Approval:**
  - `@vercel/analytics` (`2.0.1`, verified latest release on npm) — already approved in `context/library-docs.md` for Phase 4 visitor/page-performance analytics.

---

### Data, State & Server Authorization
- **Convex Schema Addition (`convex/schema.ts`):**
  - Add `newsletterSubscribers` table: `externalId: v.string()`, `email: v.string()`, `status: v.union(v.literal("active"), v.literal("unsubscribed"))`, `unsubscribeToken: v.string()`, `subscribedAt: v.string()`, `unsubscribedAt: v.optional(v.string())`, indexed by `by_external_id`, `by_email`, and `by_unsubscribe_token`.
- **Convex Functions (`convex/content.ts`):**
  - Add `assertServerSecret`-guarded `searchPublicContent` query leveraging Convex `withSearchIndex("search_projects", ...)`, `withSearchIndex("search_insights", ...)`, and `withSearchIndex("search_resources", ...)` alongside published filtering.
  - Add `assertServerSecret`-guarded `listNewsletterSubscribers`, `getNewsletterSubscriberByEmail`, `getNewsletterSubscriberByToken`, `upsertNewsletterSubscriber`, and `deleteNewsletterSubscriber`.
- **Server-Side Authorization & Domain Risk Guards:**
  - **Search Sanitization & Rate Limit:** Strip control characters and regex punctuation (`sanitizeSearchQuery`), enforce IP rate limiting (`30/min`), and filter strictly to publicly visible content (`published` / due `scheduled`).
  - **Newsletter Header-Injection & Token Security:** Validate subscriber emails and broadcast subjects/bodies with Zod (`singleLineString` rejecting `\r`/`\n`), escape HTML in broadcast/welcome templates, never expose `unsubscribeToken` in `GET /api/admin/newsletter` DTOs, and guard all `/api/admin/newsletter/**` routes with `requireAdminToken(...)` before `parseJsonBody`.

---

### CLI-Verifiable Seams & Shared Interfaces
- `src/lib/env.ts` — Add optional `NEXT_PUBLIC_SITE_URL` (and `getSiteUrl()` helper falling back cleanly to `VERCEL_URL` or `https://augustine-ezekiel.vercel.app`).
- `src/lib/schemas/phase4.ts` — Zod schemas & interfaces for `SearchResultItem`, `SearchResponse`, `newsletterSubscribeSchema`, `newsletterUnsubscribeSchema`, `newsletterBroadcastSchema`, and `NewsletterSubscriber` (omitting `unsubscribeToken` from public/admin list DTOs or isolating internal token field cleanly).
- `src/lib/email.ts` — Add `formatNewsletterWelcomeEmail()` and `formatNewsletterBroadcastEmail()`, plus `sendNewsletterWelcomeEmail()` and `sendNewsletterBroadcast()` reusing `EmailClientLike` & graceful degradation.
- `src/server/content/content-repository.ts` — Extend `ContentRepository` (`InMemoryContentRepository` + `ConvexContentRepository`) with `searchPublishedContent(query)`, `listNewsletterSubscribers()`, `getNewsletterSubscriberByEmail(email)`, `getNewsletterSubscriberByToken(token)`, `upsertNewsletterSubscriber(record)`, and `deleteNewsletterSubscriber(id)`.
- `src/server/content/content-service.ts` — Add `searchPublicContent(rawQuery, clientIp, deps)`, `subscribeNewsletter(rawInput, clientIp, deps)`, `unsubscribeNewsletter(rawInput, deps)`, `listNewsletterSubscribersAsAdmin(token, deps)`, `deleteNewsletterSubscriberAsAdmin(token, id, deps)`, and `sendNewsletterBroadcastAsAdmin(token, rawInput, deps)`.
- `src/server/content/api-handlers.ts` — Add `handleSearchPublic`, `handleNewsletterSubscribe`, `handleNewsletterUnsubscribe`, `handleAdminListNewsletter`, `handleAdminDeleteNewsletterSubscriber`, and `handleAdminSendNewsletter`.

---

### UI Craft & States
- **Global Search (`src/components/portfolio/search-dialog.tsx` + `src/app/search/page.tsx`):**
  - Custom search input (plain text input with custom `X` clear button—zero native `type="search"` browser cancel buttons; `16px` mobile font size; `min-h-11` targets).
  - Handles `loading` (shimmer rows), `empty` (`"No matching projects, insights, or resources"` + clear query button), `populated` (type badges + `line-clamp` + keyboard/click navigation), and `error` (rate-limit `429` or retry banner).
  - Accessible trigger in desktop header & mobile `More` sheet inside `SiteShell`.
- **Newsletter Signup & Unsubscribe (`src/components/portfolio/newsletter-signup.tsx` + `src/app/newsletter/unsubscribe/page.tsx`):**
  - Quiet hairline card in footer (or standalone section) with `16px` email input, solid green `--accent` Subscribe button, inline validation error, loading spinner, and confirmation state.
  - `/newsletter/unsubscribe` handles valid, already-unsubscribed, and invalid/missing token states clearly.
- **Dashboard Newsletter Tab (`src/components/admin/admin-newsletter-panel.tsx`):**
  - Shows active vs unsubscribed counts, subscriber table with `ConfirmDialog` removal, and Broadcast composer (`subject`, `previewText`, `bodyMarkdown`/paragraphs) showing exact delivery summary (`sentCount`, `failedCount`, or unconfigured warning).

---

### Observable Edge & Failure Cases
1. **Search Query With Special Characters or Short/Empty Input:** Queries like `""`, `"a"`, or `".*+?^${}()|[]\\"` never crash Convex or regex matching; short/empty returns `200 { results: [] }`; special characters are stripped safely.
2. **Draft & Private Content Isolation in Search & Sitemap:** Searching for `"internal-draft-experiment"` or inspecting `/sitemap.xml` never returns draft projects, draft/future-scheduled insights, hidden resources, enquiries, or CV uploads.
3. **Duplicate Newsletter Signups:** Submitting an already-active email returns `200/201` idempotently without creating duplicate rows or leaking subscription status; re-subscribing a previously `unsubscribed` email reactivates it cleanly.
4. **Invalid Unsubscribe Token:** Visiting `/newsletter/unsubscribe?token=bogus` or calling `POST /api/newsletter/unsubscribe` returns a clean `404` / friendly message without throwing an unhandled error.
5. **Resend Unconfigured During Broadcast or Signup:** Signup still persists in Convex (`201`); admin broadcast returns an honest summary (`sentCount: 0`, `reason: "RESEND_NOT_CONFIGURED"`) rather than faking delivery.

---

### Implementation Tasks
*(Sequenced strictly across shared contention hotspots `convex/`, `src/lib/**`, `src/server/**`, `src/app/**`, and `src/components/**`.)*

| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| T1 | Extend `convex/schema.ts` (`newsletterSubscribers` table) & `convex/content.ts` (`assertServerSecret`-guarded `searchPublicContent` using Convex `searchIndex` + newsletter queries/mutations) | — | **Owns:** `convex/schema.ts`, `convex/content.ts`<br>**Leave untouched:** `src/app/**`, `src/components/**`, `src/lib/**`, `src/server/**` | `pnpm test -- src/lib/__tests__/convex.test.ts` passes (`assertServerSecret` guard green on all new queries/mutations) + `pnpm tsc --noEmit` clean |
| T2 | Install `@vercel/analytics@2.0.1`, update `.env.example` & `src/lib/env.ts` (`NEXT_PUBLIC_SITE_URL` + `getSiteUrl()`), create `src/lib/schemas/phase4.ts`, and extend `src/lib/email.ts` (welcome + broadcast templates/senders) | T1 | **Owns:** `package.json`, `pnpm-lock.yaml`, `.env.example`, `src/lib/env.ts`, `src/lib/schemas/phase4.ts`, `src/lib/email.ts`, `src/lib/__tests__/phase4-schemas-and-email.test.ts`<br>**Leave untouched:** `convex/**`, `src/server/**`, `src/app/**`, `src/components/**` | `pnpm test -- src/lib/__tests__/phase4-schemas-and-email.test.ts src/lib/__tests__/env-and-error.test.ts` passes |
| T3 | Extend `ContentRepository`, `ContentService`, and `api-handlers.ts` with `searchPublicContent`, newsletter subscribe/unsubscribe/admin broadcast, and tests | T2 | **Owns:** `src/server/content/content-repository.ts`, `src/server/content/content-service.ts`, `src/server/content/api-handlers.ts`, `src/server/content/__tests__/phase4-service.test.ts`<br>**Leave untouched:** `src/app/**`, `src/components/**` | `pnpm test -- src/server/content/__tests__/phase4-service.test.ts src/server/content/__tests__/content-service.test.ts` passes (draft exclusion in search, IP rate limit, duplicate/reactivate subscribe, unsubscribe token, broadcast counts) |
| T4 | Wire `/api/search`, `/api/newsletter/subscribe`, `/api/newsletter/unsubscribe`, `/api/admin/newsletter/**`, `src/app/sitemap.ts`, `src/app/robots.ts`, and API route tests | T3 | **Owns:** `src/app/api/search/route.ts`, `src/app/api/newsletter/**`, `src/app/api/admin/newsletter/**`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/api/content/__tests__/phase4-routes.test.ts`<br>**Leave untouched:** `src/components/**` | `pnpm test -- src/app/api/content/__tests__/phase4-routes.test.ts` passes (`401` on unauthenticated `/api/admin/newsletter/**`, `200` search/sitemap/robots, `201` subscribe, `200`/`404` unsubscribe) |
| T5 | Build UI (`SearchDialog`, `/search`, `NewsletterSignup`, `/newsletter/unsubscribe`, `AdminNewsletterPanel` in `/dashboard`), add `SiteShell` search & newsletter UI, mount `<Analytics />` + `metadataBase`/OG tags in `src/app/layout.tsx` & `[slug]` pages, and add RTL tests | T4 | **Owns:** `src/components/portfolio/{search-dialog,newsletter-signup}.tsx`, `src/components/admin/{admin-newsletter-panel,admin-dashboard,admin-types}.tsx`, `src/components/layout/site-shell.tsx`, `src/app/{layout,search/page,newsletter/unsubscribe/page,work/[slug]/page,insights/[slug]/page}.tsx`, `src/components/portfolio/__tests__/phase4-ui.test.tsx`<br>**Leave untouched:** `convex/**`, `src/server/**`, `src/lib/**` | `pnpm test:coverage` (`>= 80%`), `pnpm lint`, `pnpm tsc --noEmit`, and `pnpm build` all green |
| T6 | Sync durable docs (`context/library-docs.md`, `context/architecture.md`, `context/progress-tracker.md`), push Convex schema/functions, run `graphify update .`, live `next start` smoke checks, and independent `/review` | T5 | **Owns:** `context/library-docs.md`, `context/architecture.md`, `context/progress-tracker.md`, `graphify-out/graph.json`, `.graph/runs/phase-4-search-newsletter-seo-analytics.md`<br>**Leave untouched:** Application logic unless fixing `/review` failure packet | Full gate: `pnpm tsc --noEmit && pnpm lint && pnpm test:coverage && pnpm build && graphify update .` + live `/sitemap.xml`, `/robots.txt`, `/api/search` smoke + `/review` **PASS** |

---

### Verification Plan
1. **Static & Structural Gates:** `pnpm tsc --noEmit`, `pnpm lint` (including `no-restricted-imports`), `pnpm test -- src/lib/__tests__/convex.test.ts`.
2. **Behavioral & Coverage Suite:** `pnpm test:coverage` verifying `>= 80%` lines/statements/functions across all new search, newsletter, SEO, API route, and UI component tests.
3. **Production Build & Live Smoke:** `pnpm build` + live `next start` probe verifying `/sitemap.xml` (`200`, contains published slugs and excludes drafts/admin), `/robots.txt` (`200`), `/api/search?q=eval` (`200`), `/search` (`200`), `/api/admin/newsletter` (`401` unauthenticated).
4. **Graphify Sync & Independent `/review`:** `graphify update .` + fresh-context `/review` **PASS**.

---

### Open Decisions
None — all search, newsletter, SEO, and Vercel Analytics choices align with `context/project-overview.md`, `context/architecture.md`, `context/library-docs.md`, and `context/source-spec.md`. Ready for explicit user approval to execute **T1–T6**.
