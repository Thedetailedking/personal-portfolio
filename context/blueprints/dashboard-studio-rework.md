# Dashboard Studio Rework, Groq AI CV Import, Socials & First-Party Analytics — Implementation Blueprint

### Goal & Observable Behavior
Rework `/dashboard` into a cohesive **Content & Portfolio Studio** where every front-page detail is directly editable and immediately reflected on the public site, **CV Import** reliably parses compressed PDFs with a user-configurable **Groq API key**, **Social Distribution** lets the admin plan and share content across platforms, and **Analytics** delivers real visitor/content telemetry plus manual video performance tracking:
1. **Immediate Front-Page Sync & Complete Site Control:**
   - Ensure `/work`, `/insights`, and `/resources` always reflect newly published/edited Convex items immediately (`force-dynamic` + `revalidatePath`).
   - Expose **all** entity fields in `/dashboard` and render them on public pages: Project `coverImage` & `screenshots`, Insight `thumbnailUrl` (with automatic YouTube thumbnail derivation) & reading time, Resource `previewImage`, Testimonial `avatarUrl`, About `highlights` & uploaded portrait, Mentorship deliverables & 4 onboarding steps, plus a one-click **"Load Starter Portfolio Content"** action when live Convex tables are empty.
   - Add **Public Media Upload** (`POST /api/admin/media`) using Convex File Storage for portfolio images (strictly separate from private `cvUploads`, which never expose URLs).
2. **Studio Content Planner & Live Preview:**
   - Quick **Capture Idea** input (5-second draft creation), unified editorial board across `Drafts` → `Scheduled` → `Published` → `Archived`, auto-slug generation, reading-time calculation, and an in-dashboard **Live Preview** drawer/pane before publishing.
3. **Social Accounts & Distribution:**
   - Manage social platform accounts (`LinkedIn`, `X`, `Facebook`, `Instagram`, `YouTube`, `TikTok`), configure optional webhook/API tokens (stored encrypted at rest on server, masked in UI), draft/repurpose posts from any Project or Insight (with optional **Groq AI** post-drafting), schedule or publish/copy-share, and honestly surface official API limitations per platform (`context/source-spec.md` §5.2).
4. **Intelligent CV Import (Real PDF Parsing + Groq AI Key in Settings):**
   - Replace raw literal-only PDF text scanning with **`unpdf@2.2.3`** (pure JS serverless PDF extraction, zero native binaries) so modern compressed PDFs extract cleanly.
   - Add **Settings & AI Keys** inside `/dashboard` so the admin can save/rotate/clear a free **Groq API key** (`GROQ_API_KEY` env fallback supported; encrypted with AES-256-GCM before storage in Convex `integrationSettings` and never sent back to the browser in plaintext).
   - Add `src/lib/ai-cv.ts` using Groq (`llama-3.3-70b-versatile`) with strict Zod JSON validation (`cvExtractionDraftSchema`) to extract structured skills, work experience, education, project drafts, and a suggested About highlight—plus a **"Re-extract with Groq AI"** action on existing CV uploads and deterministic offline fallback when no Groq key is configured.
5. **First-Party Analytics + Manual Video Metrics:**
   - Record lightweight, cookie-free page views, project views, insight reads, and resource clicks into Convex (`analyticsEvents` via `POST /api/analytics/track` + `AnalyticsTracker` in `SiteShell`/detail pages).
   - Build a real **Analytics** workspace in `/dashboard` displaying 7-day/30-day traffic bars, top pages, top Projects/Insights/Resources, Enquiry funnel counts, and a **Manual Video Metrics** CRUD + platform aggregation panel (`videoMetrics` table per `context/source-spec.md` §7).

---

### Existing Context & Applicable Lessons
- **Verified Code State (Phases 1–4 Complete — Graphify `1,416` nodes):**
  - `Next.js 16.5.0`, `React 19.3.1`, `Convex 1.51.1`, `Resend 6.42.0`, `@vercel/analytics 2.0.1`, `lucide-react 1.87.0`, `Vitest 5.1.2`.
- **Applicable Lessons (`context/lessons.md`):**
  - Every exported Convex query/mutation must verify `assertServerSecret(args.serverSecret)` (`convex.test.ts`).
  - Authenticate (`requireAdminToken`) **before** parsing JSON or buffering multipart uploads (`api-handlers.ts`).
  - Zero `@/server/*` imports inside `src/components/**` (`eslint.config.mjs`).
  - Zero native `<select>`, `window.alert()`, `window.confirm()`, or `type="search"` (`context/ui-rules.md`).
  - Keep `>= 80%` test coverage across `vitest.config.ts`.
- **New Production Dependency for Approval:**
  - `unpdf` (`2.2.3`, verified latest on npm — pure JS serverless PDF text extraction with zero `@napi-rs/canvas` native binary dependencies).

---

### Data, State & Server Authorization
- **Convex Schema Additions (`convex/schema.ts`):**
  - Extend `siteProfile` with optional `portraitUrl`, `mentorshipIncludes: v.optional(v.array(v.string()))`, `mentorshipSteps: v.optional(v.array(v.object({ step: v.string(), title: v.string(), text: v.string() })))`, and `defaultSeoDescription: v.optional(v.string())`.
  - Add `integrationSettings`: `externalId` (`"primary"`), `groqApiKeyEncrypted: v.optional(v.string())`, `groqKeyHint: v.optional(v.string())`, `groqModel: v.string()`, `updatedAt: v.string()`.
  - Add `socialAccounts`: `externalId`, `platform` (`linkedin` | `x` | `facebook` | `instagram` | `youtube` | `tiktok`), `handle`, `profileUrl`, `connected: v.boolean()`, `automationMode` (`manual_handoff` | `webhook_bridge`), `webhookUrlEncrypted: v.optional(v.string())`, `notes: v.optional(v.string())`, `updatedAt`.
  - Add `socialPosts`: `externalId`, `platform`, `sourceType` (`project` | `insight` | `custom`), `sourceId: v.optional(v.string())`, `content`, `mediaUrl: v.optional(v.string())`, `status` (`draft` | `scheduled` | `published` | `manual_ready` | `failed`), `scheduledFor: v.optional(v.string())`, `publishedAt: v.optional(v.string())`, `externalPostUrl: v.optional(v.string())`, `statusNote: v.optional(v.string())`, `createdAt`.
  - Add `analyticsEvents`: `externalId`, `eventType` (`page_view` | `project_view` | `insight_view` | `resource_click`), `path`, `entitySlug: v.optional(v.string())`, `entityTitle: v.optional(v.string())`, `sessionKey`, `createdAt` (indexed by `by_created_at`, `by_event_type`).
  - Add `videoMetrics`: `externalId`, `title`, `platform`, `url`, `views: v.number()`, `likes: v.number()`, `comments: v.number()`, `recordedAt`, `notes: v.optional(v.string())`, `createdAt`.
- **Security & Privacy Invariants:**
  - `integrationSettings.groqApiKeyEncrypted` and `socialAccounts.webhookUrlEncrypted` are encrypted with AES-256-GCM using a key derived from `CONVEX_SERVER_SECRET` (`src/lib/secret-box.ts`) and **never** returned in plaintext to any client or API response (only masked hints + boolean status).
  - Public media uploads (`POST /api/admin/media`) validate image MIME (`image/png`, `image/jpeg`, `image/webp`) + magic bytes + `<= 4 MB` and require valid admin session; private CV uploads (`cvUploads`) remain strictly isolated with **zero** `getUrl` calls.
  - `POST /api/analytics/track` validates strict event schemas, rate-limits per IP (`60/min`), and stores zero cookies, IP addresses, or PII.

---

### CLI-Verifiable Seams & Shared Interfaces
- `src/lib/secret-box.ts` — Pure AES-256-GCM `encryptSecret()` / `decryptSecret()` / `maskSecret()` using Node `crypto` + `CONVEX_SERVER_SECRET`.
- `src/lib/ai-cv.ts` — Groq Chat Completions adapter (`extractCvWithGroq`, `draftSocialPostsWithGroq`, injectable `fetchImpl`) + `deriveYouTubeThumbnail(url)` + `estimateReadingTimeMinutes(text)`.
- `src/lib/schemas/studio.ts` — Zod schemas & DTOs for `IntegrationSettingsStatus`, `SocialAccount`, `SocialPost`, `AnalyticsEventInput`, `AnalyticsSummary`, `VideoMetric`, and extended `SiteProfile`.
- `src/server/cv/cv-extractor.ts` — Upgraded to extract real PDF text via `unpdf` (`extractText`), store `rawText` preview cleanly, and enrich with Groq AI when configured (falling back cleanly to deterministic extraction offline/without key).
- `src/server/content/content-repository.ts` & `content-service.ts` — Extended with media upload, starter content seeding (`seedStarterContentAsAdmin`), integration settings, Groq CV re-extraction (`reextractCvUploadAsAdmin`), social accounts/posts CRUD + dispatch, first-party analytics recording/aggregation, and video metrics CRUD.

---

### UI Craft & States
- **Studio Shell (`src/components/admin/admin-dashboard.tsx`):**
  - Desktop left sidebar (`240px`) + mobile custom section selector (`CustomSelect`), keeping all 7 workspaces tidy without tab crowding:
    1. `Analytics` (7-day traffic bar chart, top pages/projects/insights/resources, enquiry funnel, Manual Video Metrics manager)
    2. `Content Planner` (Quick Idea Capture, Draft/Scheduled/Published/Archived filter + **Live Preview** modal/drawer + View Live link)
    3. `Projects & Media` (full case study fields + `coverImage` & `screenshots` image uploaders + "Draft Socials")
    4. `Insights & Resources` (full fields + `thumbnailUrl`/`previewImage` upload + YouTube auto-thumbnail + reading time)
    5. `Social Studio` (Platform connection cards with honest API mode badges + Composer/Scheduler + Groq AI repurpose)
    6. `Audience & Leads` (Enquiries CRM + Newsletter subscribers & broadcasts)
    7. `Site, CV & Settings` (Skills, Testimonials with avatars, Homepage/About/Mentorship/SEO builder + portrait upload + **Load Starter Content**, **Groq AI CV Import** with Re-extract button, **Groq API Key & Integrations**).
- **Public Page Enhancements:**
  - Render `coverImage` on `WorkGallery` & `HomePage`, `screenshots` on `/work/[slug]`, `thumbnailUrl` + reading time on `InsightsFeed` & `/insights/[slug]`, `previewImage` on `ResourcesLibrary`, `avatarUrl` on Testimonials, and editable `mentorshipIncludes` / `mentorshipSteps` on `/mentorship`.
  - Mount `AnalyticsTracker` in `SiteShell` and track project/insight/resource interactions cleanly.

---

### Implementation Tasks
*(Sequenced cleanly across contention hotspots `convex/`, `src/lib/**`, `src/server/**`, `src/app/**`, and `src/components/**`.)*

| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| T1 | Extend `convex/schema.ts` & `convex/content.ts` (`siteProfile` fields, `integrationSettings`, `socialAccounts`, `socialPosts`, `analyticsEvents`, `videoMetrics`, `generateMediaUploadUrl` + `resolveMediaUrl`) | — | **Owns:** `convex/schema.ts`, `convex/content.ts`<br>**Leave untouched:** `src/app/**`, `src/components/**`, `src/lib/**`, `src/server/**` | `pnpm test -- src/lib/__tests__/convex.test.ts` (`assertServerSecret` on every new function + zero `getUrl` in `cvUploads`) + `pnpm tsc --noEmit` |
| T2 | Install `unpdf@2.2.3`, build `src/lib/secret-box.ts`, `src/lib/ai-cv.ts`, `src/lib/schemas/studio.ts`, & update `src/lib/schemas/admin.ts` + `src/lib/env.ts` (`GROQ_API_KEY` optional fallback) | T1 | **Owns:** `package.json`, `pnpm-lock.yaml`, `.env.example`, `src/lib/env.ts`, `src/lib/secret-box.ts`, `src/lib/ai-cv.ts`, `src/lib/schemas/{admin,studio}.ts`, `src/lib/__tests__/studio-ai-and-secrets.test.ts`<br>**Leave untouched:** `convex/**`, `src/server/**`, `src/app/**`, `src/components/**` | `pnpm test -- src/lib/__tests__/studio-ai-and-secrets.test.ts` passes (AES-GCM roundtrip, key masking, Groq JSON extraction + fallback, YouTube thumbnail, schema validation) |
| T3 | Upgrade `src/server/cv/cv-extractor.ts` (`unpdf` real PDF + async Groq enrichment) and extend `ContentRepository`, `ContentService`, & `api-handlers.ts` (media upload, starter seed, settings, CV re-extract, socials, analytics, video metrics, `revalidatePath` helper) | T2 | **Owns:** `src/server/cv/cv-extractor.ts`, `src/server/content/{content-repository,content-service,api-handlers}.ts`, `src/server/cv/__tests__/cv-extractor.test.ts`, `src/server/content/__tests__/studio-service.test.ts`<br>**Leave untouched:** `src/app/**`, `src/components/**` | `pnpm test -- src/server/cv/__tests__/cv-extractor.test.ts src/server/content/__tests__/studio-service.test.ts` passes (compressed PDF extraction, Groq key isolation, analytics aggregation, social dispatch, starter seed) |
| T4 | Wire `/api/analytics/track`, `/api/admin/{media,seed,settings,social-accounts,social-posts,analytics,video-metrics,cv-uploads/[id]/reextract}` & add route tests | T3 | **Owns:** `src/app/api/analytics/track/route.ts`, `src/app/api/admin/**`, `src/app/api/content/__tests__/studio-routes.test.ts`<br>**Leave untouched:** `src/components/**` | `pnpm test -- src/app/api/content/__tests__/studio-routes.test.ts` passes (strict `401` on every new `/api/admin/**` route, `200`/`201` flows, image validation) |
| T5 | Rework `/dashboard` Studio UI (`AdminDashboard`, `ContentPlannerPanel`, `AnalyticsStudioPanel`, `SocialStudioPanel`, `MediaUploadField`, `SiteSettingsPanel`, updated entity forms) & sync all public pages (`force-dynamic`, `coverImage`/`thumbnailUrl`/`previewImage`/`avatarUrl`, editable Mentorship, `AnalyticsTracker`) + RTL tests | T4 | **Owns:** `src/components/admin/**`, `src/components/portfolio/**`, `src/components/layout/site-shell.tsx`, `src/app/{page,about/page,work/page,work/[slug]/page,insights/page,insights/[slug]/page,resources/page,mentorship/page}.tsx`<br>**Leave untouched:** `convex/**`, `src/server/**`, `src/lib/**` | `pnpm test:coverage` (`>= 80%`), `pnpm lint`, `pnpm tsc --noEmit`, `pnpm build` all green |
| T6 | Sync durable docs (`context/architecture.md`, `context/library-docs.md`, `context/progress-tracker.md`), push Convex schema/functions, run `graphify update .`, live `next start` smoke checks, & independent `/review` (**PASS**) | T5 | **Owns:** `context/{architecture,library-docs,progress-tracker}.md`, `graphify-out/graph.json`, `.graph/runs/dashboard-studio-rework.md`, `memory.md` | Full gate + Convex deploy + live smoke + `/review` **PASS** |

---

### Verification Plan
1. `pnpm tsc --noEmit`, `pnpm lint`, `pnpm test:coverage` (`>= 80%` across all modules), `pnpm build`.
2. Verify real compressed PDF buffer extraction in `cv-extractor.test.ts` (building a real zlib-compressed PDF fixture in test so compressed PDF streams are proven!).
3. Live `next start` smoke testing `/work`, `/insights`, `/resources`, `/api/analytics/track`, and strict `401` on all new `/api/admin/**` routes.
4. `pnpm exec convex dev --once`, `graphify update .`, and independent `/review` **PASS**.

---

### Open Decisions
None — ready for explicit confirmation to execute **T1–T6**.
