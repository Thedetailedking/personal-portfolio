# Phase 2 — Public Pages & Data Models — Implementation Blueprint

### Goal & Observable Behavior
Build the complete public-facing **Augustine Ezekiel** portfolio website and its InsForge-backed data models + CRUD APIs, strictly following the confirmed mobile-first green Light/Dark design system (`context/ui-tokens.md`, `context/ui-rules.md`):
- **All 7 Public Pages + Dynamic Detail Routes + 404:**
  1. **Home (`/`)** — 8-section homepage flow: Hero with Augustine Ezekiel's monochrome studio portrait (`public/images/augustine-ezekiel.jpg`) & green availability indicator → Featured Projects → Skills & Capabilities → Latest Insights → Free Resources → Mentorship (`₦100,000`) & Organizational Engagements → Testimonials → Contact Invitation.
  2. **About (`/about`)** — Concise professional story, AI & product development approach, experience highlights, achievements, and grouped skills (never a raw CV dump; zero public CV downloads).
  3. **Work (`/work` & `/work/[slug]`)** — Category-filterable project gallery + full case-study pages (problem, approach, technologies, implementation, results, screenshots, optional live link).
  4. **Insights (`/insights` & `/insights/[slug]`)** — Chronological feed with **All, Articles, Short Posts, Videos** filters. Articles & short posts render on-site; external videos display thumbnails/previews and open their original platform safely (`rel="noopener noreferrer"`).
  5. **Resources (`/resources`)** — Filterable free resource library pre-populated with 3 starter resources (explanatory videos, GitHub repos/code, downloadable materials, external tools) accessible directly with zero newsletter wall.
  6. **Mentorship (`/mentorship`)** — Personal mentorship (**₦100,000 per person**, weekly live meetings, tailored guidance, private communication group after payment confirmation, clear manual onboarding workflow — no separate group class) + Organizational engagements (staff training, AI implementation, software dev with private pricing) + enquiry form.
  7. **Contact (`/contact`)** — Separate, clearly labeled enquiry forms for **General Contact**, **Personal Mentorship**, and **Organizational Engagement**, wired to `POST /api/enquiries`.
  8. **404 (`not-found.tsx`)** — Branded, helpful 404 screen for invalid slugs or unknown routes.
- **Confirmed Design-System Craft:**
  - Fast (~900ms), once-per-session, skippable **First-Visit Name Intro Reveal** for **Augustine Ezekiel** (disabled under `prefers-reduced-motion`, zero scroll-jacking afterward).
  - Persistent desktop sticky header + mobile-first fixed bottom navigation bar (`Home`, `Work`, `Insights`, `Resources`, `More` bottom sheet) with `>= 44px` tap targets and 3-way `System / Light / Dark` theme toggle.
  - Signature monospaced **Section Index Hairlines** (`01 / Work`, `02 / Insights`, etc.) and custom non-native controls (`lucide-react` icons, custom selects/sheets, layout-matched skeletons).
- **Data Models, Zod Schemas & Server APIs:**
  - Canonical TypeScript types + Zod v4 schemas for `Skill`, `Project`, `Insight`, `Resource`, `Testimonial`, and `Enquiry`.
  - Idempotent InsForge SQL schema (`insforge/schema.sql`) + repository adapter (`src/server/content/content-repository.ts`) with automatic graceful fallback to realistic starter seed data (`src/server/content/seed-data.ts`) when `.env.local` InsForge keys are not yet configured locally.
  - Public read + admin-protected write CRUD API endpoints (`/api/projects`, `/api/insights`, `/api/resources`, `/api/skills`, `/api/testimonials`, `/api/enquiries`).

**Out of Scope for Phase 2:**
- Admin login UI, Admin Dashboard CRUD UI, private CV upload/extraction, and live Resend email delivery → **Phase 3** (Phase 2 stores enquiries cleanly and leaves an explicit email-notification hook ready for Phase 3).
- Global search endpoint/UI, newsletter signup, `sitemap.xml`, and Vercel Analytics → **Phase 4**.

---

### Existing Context & Applicable Lessons
- **Verified Code State (Phase 1 Complete — Confirmed via Graphify `614 nodes`):**
  - Next.js `16.5.0`, React `19.3.1`, Tailwind CSS `4.3.5`, Zod `4.6.7`, `@insforge/sdk` `1.5.2`, Vitest `5.1.2`.
  - Existing seams: `src/lib/env.ts`, `src/lib/http-error.ts`, `src/lib/insforge.ts`, `src/server/auth/auth-service.ts` (`requireAdminSession`), `src/server/auth/cookies.ts` (`ADMIN_SESSION_COOKIE`, `extractClientIp`), `src/server/auth/rate-limiter.ts`, `src/proxy.ts`.
  - Confirmed visual tokens & rules: `context/ui-tokens.md` (`Visual Identity Status: Confirmed`), `context/ui-rules.md`, `src/app/globals.css`, and portrait asset `public/images/augustine-ezekiel.jpg`.
- **Applicable Lessons (`context/lessons.md`):**
  - `vitest.config.ts` mechanically enforces `>= 80%` coverage (`lines`, `statements`, `functions`). Every new schema, service, repository, and API route module in Phase 2 must ship with real behavioral tests.
- **New Production Dependency for Approval:**
  - `lucide-react` — single consistent line-icon set (`1.75px` stroke) mandated by `context/ui-tokens.md` and `context/ui-rules.md` (zero raw emojis as UI icons). Verified lightweight and tree-shakeable with React 19 / Next.js 16.

---

### Data, State & Server Authorization
- **Entities & Key Fields (`insforge/schema.sql` + `src/lib/schemas/content.ts`):**
  - `Skill`: `id`, `name`, `category` (`ai_engineering` | `ai_automation` | `product_development` | `workflow_automation`), `sortOrder`, `isVisible`.
  - `Project`: `id`, `slug` (unique), `title`, `summary`, `category`, `coverImage`, `problem`, `approach`, `technologies` (`string[]`), `implementation`, `results`, `screenshots` (`string[]`), `liveUrl?`, `featured`, `status` (`draft` | `published` | `archived`), `publishedAt?`, `seoTitle?`, `seoDescription?`.
  - `Insight`: `id`, `slug` (unique), `type` (`article` | `short_post` | `video`), `title`, `summary`, `body?`, `externalUrl?`, `thumbnailUrl?`, `platform?`, `tags` (`string[]`), `status` (`draft` | `published` | `scheduled` | `archived`), `publishedAt?`.
  - `Resource`: `id`, `title`, `description`, `category`, `type` (`video` | `repository` | `download` | `tool`), `previewImage?`, `accessUrl`, `instructions?`, `status` (`draft` | `published` | `hidden`).
  - `Testimonial`: `id`, `authorName`, `role`, `organization`, `quote`, `avatarUrl?`, `status` (`draft` | `published` | `hidden`).
  - `Enquiry`: `id`, `type` (`mentorship` | `organization` | `general`), `fullName`, `email`, `organizationName?`, `roleOrGoal?`, `message`, `status` (`new` | `contacted` | `completed`), `createdAt`.
- **Server-Side Authorization & Domain Risk Guards:**
  - **Draft Isolation:** Public queries (`listPublishedProjects`, `getPublishedProjectBySlug`, `listPublishedInsights`, `getPublishedInsightBySlug`, `listPublishedResources`, `listVisibleSkills`, `listPublishedTestimonials`) strictly filter `status === "published"` (and `publishedAt <= now` for scheduled insights) on the server. Draft/archived/hidden items never reach visitors or public API responses.
  - **Admin-Only Mutations:** Every `POST`, `PATCH`, `DELETE` on content endpoints (`/api/projects`, `/api/insights`, `/api/resources`, `/api/skills`, `/api/testimonials`) and `GET /api/enquiries` calls `requireAdminSession(cookieToken)` on the server before touching data — unauthenticated requests fail with `401 UNAUTHORIZED`.
  - **Enquiry Anti-Spam & Header-Injection Prevention:** `POST /api/enquiries` validates all fields with Zod, strips `\r`/`\n` control characters from email/name/subject fields (preventing future Resend header injection), rejects hidden honeypot bot submissions cleanly, and rate-limits public submissions per IP (5 per 15 min → `429 TOO_MANY_ATTEMPTS`).
  - **Safe External URLs:** All user/admin URLs (`liveUrl`, `externalUrl`, `accessUrl`) are validated with Zod to allow only `http://` or `https://` protocols (blocking `javascript:` XSS URLs).

---

### CLI-Verifiable Seams & Shared Interfaces
- `src/lib/schemas/content.ts` — Canonical Zod schemas & TypeScript interfaces for all 6 content/enquiry entities, filter params, and URL safety validators.
- `src/server/content/seed-data.ts` — Realistic, domain-accurate starter portfolio content for **Augustine Ezekiel** (AI Engineer & Product Developer), including 3 starter free resources, featured case studies, insights (article, short post, external video), skills, and testimonials.
- `src/server/content/content-repository.ts` — Clean `ContentRepository` interface with two real implementations:
  1. `InMemoryContentRepository` (seeded with `seed-data.ts`, used for deterministic CLI testing and local preview before InsForge tables are provisioned).
  2. `InsforgeContentRepository` (queries InsForge PostgREST tables via `createInsforgeClient()` / `createInsforgeAdminClient()`).
- `src/server/content/content-service.ts` — Pure/injectable domain service enforcing draft isolation, slug lookup (`404` on missing/draft), Zod validation, enquiry honeypot + IP rate limiting, and `requireAdminSession()` on all mutations.
- `src/server/content/api-handlers.ts` — Reusable HTTP handlers wired into thin Next.js App Router route files (`src/app/api/projects/route.ts`, `src/app/api/insights/route.ts`, `src/app/api/resources/route.ts`, `src/app/api/skills/route.ts`, `src/app/api/testimonials/route.ts`, `src/app/api/enquiries/route.ts`).

---

### UI Craft & States
- **Fonts:** Load `Plus Jakarta Sans`, `Inter`, and `JetBrains Mono` in `src/app/layout.tsx` (using system fallbacks if offline; attach CSS variables cleanly to `<html>`).
- **Theme Engine (`src/components/layout/theme-provider.tsx` + `theme-toggle.tsx`):** Inline pre-hydration script prevents flash-of-wrong-theme; 3-state custom control (`System`, `Light`, `Dark`).
- **Persistent App Shell (`src/components/layout/site-shell.tsx`):**
  - Desktop (`>=768px`): Single-row sticky top header with `"Augustine Ezekiel"` wordmark, 7 clean links (`Home`, `About`, `Work`, `Insights`, `Resources`, `Mentorship`, `Contact`), and `ThemeToggle`.
  - Mobile (`<768px`): Compact top bar (wordmark + `ThemeToggle`) + fixed bottom navigation bar (`Home`, `Work`, `Insights`, `Resources`, `More` button opening a smooth `100dvh` bottom sheet for `About`, `Mentorship`, `Contact`).
- **First-Visit Intro (`src/components/layout/intro-reveal.tsx`):** Fast ~900ms typographic reveal for **Augustine Ezekiel** once per session (`sessionStorage`), tap/Escape skippable, disabled under `prefers-reduced-motion`.
- **Zero-Native-Control Primitives (`src/components/ui/*`):** `Button`, `SectionHeader`, `FilterPills`, `SkeletonCard`, `EmptyState`, `StatusBadge`, `EnquiryForm` (16px inputs, inline Zod field errors, loading spinner, success confirmation, retry on error).
- **Complete States:** Every gallery/feed/page handles `loading` (`loading.tsx` persistent-shell skeletons), `empty` (reset-filter CTA), `populated` (long-title truncation & responsive image fallback), and `validation/error` states.

---

### Observable Edge & Failure Cases
1. **Unknown or draft slug (`/work/does-not-exist`, `/insights/draft-article`):** Returns HTTP `404` and renders branded `not-found.tsx`.
2. **Empty filter match (e.g., filtering Work or Insights to a category with 0 items):** Renders `EmptyState` with plain-language message and "Show all" reset button.
3. **Unauthenticated write to any content API (`POST /api/projects` without admin cookie):** Returns `401 UNAUTHORIZED` and leaves store untouched.
4. **Bot honeypot or rapid enquiry spam on `POST /api/enquiries`:** Honeypot silently rejects/blocks with `400`; >5 submissions in 15 min from same IP returns `429 TOO_MANY_ATTEMPTS` with `Retry-After`.
5. **Invalid URL protocol (`javascript:alert(1)`) or newline header injection in enquiry email/name:** Rejected by Zod schema with `400 VALIDATION_ERROR`.
6. **Missing cover/thumbnail image:** Graceful neutral surface fallback with `lucide-react` icon (never broken browser image icon).

---

### Implementation Tasks
Tasks touching shared contention hotspots (`src/lib/**`, `src/server/**`, `src/components/**`, `src/app/**`) are strictly sequenced so no two workers collide.

| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| **T1** | **Install `lucide-react`, InsForge SQL schema & Zod content schemas**<br>Install `lucide-react`, create `insforge/schema.sql`, `src/lib/schemas/content.ts`, update `context/library-docs.md`, and add `src/lib/schemas/__tests__/content.test.ts`. | — | **Owns:** `package.json`, `pnpm-lock.yaml`, `insforge/schema.sql`, `src/lib/schemas/**`, `context/library-docs.md`<br>**Leave untouched:** `src/app/**`, `src/components/**`, `src/server/**` | `pnpm test src/lib/schemas/__tests__/content.test.ts` passes (validates all 6 schemas, rejects `javascript:` URLs & newline injection); `pnpm tsc --noEmit` passes |
| **T2** | **Content repository, seed data & server-side domain service**<br>Create `src/server/content/seed-data.ts`, `src/server/content/content-repository.ts`, `src/server/content/content-service.ts`, and `src/server/content/__tests__/content-service.test.ts`. | T1 | **Owns:** `src/server/content/**`<br>**Leave untouched:** `src/app/**`, `src/components/**`, `src/lib/**` | `pnpm test src/server/content/__tests__/content-service.test.ts` passes: drafts hidden from public reads, invalid slugs throw 404, unauthenticated writes throw 401, admin writes persist, enquiry rate-limit & honeypot work |
| **T3** | **Content & Enquiry CRUD API routes**<br>Create `src/server/content/api-handlers.ts`, thin Next.js route files (`src/app/api/{projects,insights,resources,skills,testimonials,enquiries}/route.ts`), and `src/app/api/content/__tests__/content-routes.test.ts`. | T2 | **Owns:** `src/server/content/api-handlers.ts`, `src/app/api/{projects,insights,resources,skills,testimonials,enquiries}/**`, `src/app/api/content/__tests__/**`<br>**Leave untouched:** `src/components/**`, `src/app/(public)/**` | `pnpm test src/app/api/content/__tests__/content-routes.test.ts` passes: public GETs return only published data, unauthenticated POST returns 401, authenticated POST creates item, `POST /api/enquiries` validates & persists |
| **T4** | **Design-system UI primitives, Theme engine, Intro Reveal & Mobile-First App Shell**<br>Create `src/components/ui/{button,section-header,filter-pills,skeleton,empty-state,enquiry-form}.tsx`, `src/components/layout/{theme-provider,theme-toggle,intro-reveal,site-shell}.tsx`, and update `src/app/layout.tsx` & `src/app/not-found.tsx`. | T1 | **Owns:** `src/components/**`, `src/app/layout.tsx`, `src/app/not-found.tsx`<br>**Leave untouched:** `src/server/**`, `src/app/api/**` | `pnpm tsc --noEmit`, `pnpm lint`, and `pnpm build` pass with zero warnings; zero native `<select>` or raw emojis in components |
| **T5** | **Home, About & Work (Gallery + Case Study) pages**<br>Build `src/app/page.tsx`, `src/app/loading.tsx`, `src/app/about/page.tsx`, `src/app/work/page.tsx`, `src/app/work/[slug]/page.tsx`, and interactive client filter gallery `src/components/portfolio/work-gallery.tsx`. | T2, T4 | **Owns:** `src/app/page.tsx`, `src/app/loading.tsx`, `src/app/about/**`, `src/app/work/**`, `src/components/portfolio/work-gallery.tsx`<br>**Leave untouched:** `src/server/**`, `src/app/api/**` | `pnpm tsc --noEmit`, `pnpm lint`, and `pnpm build` succeed; `/`, `/about`, `/work`, and `/work/[slug]` render cleanly |
| **T6** | **Insights (Feed + Article/Post Detail), Resources, Mentorship & Contact pages**<br>Build `src/app/insights/page.tsx`, `src/app/insights/[slug]/page.tsx`, `src/app/resources/page.tsx`, `src/app/mentorship/page.tsx`, `src/app/contact/page.tsx`, and filter components `src/components/portfolio/{insights-feed,resources-library}.tsx`. | T3, T5 | **Owns:** `src/app/insights/**`, `src/app/resources/**`, `src/app/mentorship/**`, `src/app/contact/**`, `src/components/portfolio/{insights-feed,resources-library}.tsx`<br>**Leave untouched:** `src/server/**`, `src/app/api/**` | `pnpm test:coverage` passes ≥80% threshold; `pnpm lint`, `pnpm tsc --noEmit`, and `pnpm build` pass cleanly; live `pnpm dev` smoke check returns HTTP 200 on all 7 public routes + 404 on unknown slug; `graphify update .` succeeds |

---

### Verification Plan
Run all exact verification commands from `context/code-standards.md` before independent `/review`:
1. `pnpm tsc --noEmit` — zero TypeScript errors
2. `pnpm lint` — zero ESLint warnings or errors
3. `pnpm test:coverage` — all unit, service, and route tests pass with `≥80%` lines/statements/functions coverage
4. `pnpm build` — production Next.js 16 build succeeds cleanly across all static and dynamic routes
5. `pnpm dev` live smoke test — HTTP 200 on `/`, `/about`, `/work`, `/insights`, `/resources`, `/mentorship`, `/contact`, and HTTP 404 on `/work/non-existent-slug`
6. `graphify update .` — zero-credit AST graph updated and verified via `graphify query`

---

### Open Decisions
- **Portrait Background:** Kept your original studio black-and-white backdrop intact inside a crisp hairline-bordered editorial frame (it fits both Light and Dark modes much more naturally than a hard cut-out). If you'd ever prefer a transparent cut-out later, we can swap `public/images/augustine-ezekiel.jpg` anytime in 5 seconds.
- **Approval Gate:** Please reply **"Approve"** (or tell me anything you'd like adjusted) to kick off Phase 2 implementation!
