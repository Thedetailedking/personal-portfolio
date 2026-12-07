# Personal Portfolio Platform — Progress Tracker

> **Living Ledger — Populated as Work Is Verified (Starts Empty on Day 0)**
>
> 1. This file records **only actual, verified implementation**—never planned work (which lives in `context/build-plan.md`).
> 2. A tracker entry or agent summary is a lead, not proof of current code state. Once `graphify-out/graph.json` exists, always confirm code-state claims via `graphify query` before relying on or updating this ledger.
> 3. Only append or mark work complete here **after** implementation passes `/review` with concrete command output and zero Anti-Falsification findings.

---

## Current Status

- **Admin Edit Modals, Mobile Responsiveness, Home Sliders & Updated Insights (Complete & Verified 2026-12-07):**
  - **Implemented Scope (`src/components/admin/{admin-editor-modal,admin-content-panels,admin-operations-panels,admin-newsletter-panel,analytics-studio-panel,social-studio-panel}.tsx`, `src/components/portfolio/home-showcases.tsx`, `src/app/page.tsx`, `src/server/content/seed-data.ts`, `src/components/admin/__tests__/admin-ui.test.tsx`, `src/components/portfolio/__tests__/phase4-ui.test.tsx`):**
    - Built `AdminEditorModal` (in-viewport modal/sheet that ignores backdrop clicks to protect unsaved edits and closes only via Save, Cancel, or Close) and wired it into Projects, Insights, Resources, and Testimonials in `/dashboard`.
    - Fixed mobile CSS Grid overflow (`min-w-0`, `overflow-hidden`, `break-words`) across Projects, Insights, Resources, Skills, Testimonials, Newsletter, Enquiries, CV Import, Analytics, and Social Studio panels.
    - Added `FeaturedProjectsShowcase` and `ResourcesShowcase` manual 3-card sliders (`←`/`→` arrows + page dots when `> 3` items) on `/`.
    - Updated all 3 Insights in `seed-data.ts` and live Convex (YouTube n8n-to-Custom-AI-App video with thumbnail, self-healing agent loops short post, and personal deterministic-checks article referencing Regi Church, GraphFlow, and Trajectory).
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0 (0 warnings); `pnpm test`: 22 test files, 114/114 passed; `pnpm build`: Next.js 16.5.0 compiled cleanly (35/35 routes); `graphify update .`: `1,942` nodes, `4,873` edges, `127` communities.
    - Run record: `.graph/runs/admin-modal-mobile-and-home-sliders.md`.

- **Portfolio Visual Polish, Uniform Media Cards & Admin Ordering (`T1`–`T5`) (Complete & Verified 2026-12-07):**
  - **Implemented Scope (`convex/{schema,content}.ts`, `src/lib/schemas/{content,admin}.ts`, `src/server/content/{content-service,seed-data}.ts`, `public/images/covers/**`, `src/components/layout/theme-toggle.tsx`, `src/components/portfolio/{newsletter-signup,project-visual-stage,resource-visual-stage,work-gallery,resources-library,insights-feed}.tsx`, `src/app/page.tsx`, `src/components/admin/{admin-content-panels,admin-operations-panels,admin-dashboard}.tsx`, `src/server/content/__tests__/content-service.test.ts`):**
    - Added optional `sortOrder` to `projects`, `insights`, and `resources` plus `showTestimonialsOnHome` to `siteProfile` across Convex schema/functions, Zod schemas, and `sortByDisplayOrder()` in `content-service.ts` (deployed via `convex dev --once`).
    - Captured live GraphFlow landing-page screenshot (`public/images/covers/graphflow.png`) and generated 14 bespoke `16:9` covers (including n8n node-graph artwork, Icebreaker AI pipeline cover, workflow download cards, and GitHub repo cards) synced to live Convex.
    - Added uniform `ResourceVisualStage` (with play-badge overlay for videos and branded `16:9` fallback), compact `WorkGallery` & `ProjectVisualStage`, side-by-side square/video `InsightsFeed` thumbnails, compact 2-category Home Skills preview (`4` skills each) linking to `/skills`, conditional Home Testimonials section with sequential Contact numbering, removed `(Optional)` from `NewsletterSignup`, and aligned `ThemeToggle` to `44px` outer height while preserving `44×44px` radio touch targets.
    - Added `↑`/`↓` reorder buttons to Projects, Insights, and Resources panels and a 1-click `Homepage Visibility` toggle inside Testimonials in `/dashboard`.
  - **Verification Evidence (Confirmed):**
    - Convex push (`pnpm exec convex dev --once`): deployed cleanly to `third-capybara-505`.
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0 (0 warnings); `pnpm test`: 22 test files, 112/112 passed; `pnpm build`: Next.js 16.5.0 compiled cleanly (35/35 routes); `graphify update .`: `1,925` nodes, `4,824` edges, `121` communities.
    - Run record: `.graph/runs/portfolio-visual-polish-and-ordering.md`.

- **Full App Review Remediation — Phase 4: Minor Polish, Resilience & Code Hygiene (`P4-T1`–`P4-T3`) (Complete & Verified 2026-12-07):**
  - **Implemented Scope (`convex/{auth,content}.ts`, `src/lib/convex.ts`, `src/server/content/{api-handlers,content-repository,content-service,seed-runner}.ts`, `src/components/{layout/{theme-provider,intro-reveal,site-shell},ui/{confirm-dialog,enquiry-form,category-picker,empty-state},portfolio/{search-dialog,testimonials-showcase},admin/{admin-dashboard,admin-content-panels,admin-operations-panels,admin-newsletter-panel}}.tsx`, `src/app/about/page.tsx`, `src/server/auth/__tests__/test-auth-stub.ts`, `package.json`, `pnpm-lock.yaml`, `context/{lessons,progress-tracker}.md`):**
    - Pre-checked multipart `file.size` via `readBoundedUploadBytes` before `arrayBuffer()`, consolidated `/api/admin/overview` to a single `requireAdminSession` call (`getAdminOverviewAsAdmin`), switched `assertServerSecret` in Convex to constant-time UTF-8 `constantTimeEqualStrings` (deployed via `convex dev --once`), failed fast when `NEXT_PUBLIC_CONVEX_URL` is missing in production, and centralized `upsertAdminUserInConvex` inside `src/lib/convex.ts`.
    - Added storage `try/catch` & `matchMedia` guards (`ThemeProvider`, `IntroReveal`), `<label htmlFor>` links across admin panels, `focus-visible:ring-2` on `EnquiryForm`, `.sheet-enter`/`.popover-enter` overlays, `AdminDashboard` error `Retry` flow, semantic `var(--status-danger)` token in `ConfirmDialog`, `/about` `+N more` link, and fine-pointer hover gating.
    - Removed unused `@testing-library/jest-dom` and `@vitejs/plugin-react`, removed dead `SkeletonCard`, and extracted shared `createAdminAuthStub()` into `src/server/auth/__tests__/test-auth-stub.ts` across 7 test suites.
  - **Verification Evidence (Confirmed):**
    - `pnpm install --frozen-lockfile`: exit 0; Convex push (`pnpm exec convex dev --once`): deployed cleanly to `third-capybara-505`.
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0 (0 warnings); `pnpm test:coverage`: 22 test files, 110/110 passed (`>= 80%` threshold met across stmts/funcs/lines); `pnpm build`: Next.js 16.5.0 compiled cleanly; `graphify update .` & final `/review` re-check verified.
    - Run record: `.graph/runs/full-app-review-remediation.md`.

- **Full App Review Remediation — Phase 3: Moderate Security, UI Craft & Doc Sync (`P3-T1`–`P3-T3`) (Complete & Verified 2026-12-07):**
  - **Implemented Scope (`next.config.ts`, `src/lib/schemas/{content,admin}.ts`, `src/server/content/{api-handlers,content-service}.ts`, `src/app/{page,contact/page,training/page,admin/login/page}.tsx`, `src/components/{layout/theme-toggle,portfolio/{contact-tabs,career-journey},ui/custom-select,admin/{admin-content-panels,content-planner-panel}}.tsx`, `src/app/dashboard/__tests__/auth-guard.test.ts`, `src/lib/schemas/__tests__/content.test.ts`, `src/app/api/content/__tests__/{phase4-routes,studio-routes}.test.ts`, `src/components/admin/__tests__/studio-ui.test.tsx`, `.agents/skills/{architect,review,verify}/**`, `.claude/skills/{architect,review,verify}/**`, `context/{architecture,library-docs,project-overview,ui-registry,lessons}.md`):**
    - Added `isSafeMediaUrl` / `safeMediaUrlSchema` (blocking `javascript:`, `data:`, and `//`), rate-limited `/api/newsletter/unsubscribe`, moved `/api/analytics/track` IP throttling ahead of cookie session lookups, and added baseline HTTP security headers in `next.config.ts`.
    - Wired dynamic `mentorshipFeeNgn` into `/contact` (`ContactTabs`) and `/training`, switched `CareerJourneyShowcase` progress bar to GPU `scaleX(...)`, enlarged `ThemeToggle` and Home `+N more` targets to `>= 44px`, added `EmptyState` across Home & 3 Admin panels, and updated `CustomSelect` (`ariaLabel`/`aria-label`, `.popover-enter`, mobile containment).
    - Added SSR auth guard & redirect tests (catching and fixing a swallowed `redirect("/dashboard")` inside `try/catch` in `AdminLoginPage`), scrubbed stale InsForge references across synced `.agents/skills/` and `.claude/skills/`, and populated `context/ui-registry.md`.
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test`: 22 test files, 108/108 passed; `pnpm build`: Next.js 16.5.0 compiled cleanly (`35/35` static pages); `graphify update .`: `1,900` nodes, `4,728` edges, `114` communities; independent Phase 3 `/review`: **PASS**.
    - Run record: `.graph/runs/full-app-review-remediation.md`.

- **Full App Review Remediation — Phase 2: Major Security & Studio UX Fixes (`P2-T1`–`P2-T5`, Option A) (Complete & Verified 2026-12-07):**
  - **Implemented Scope (`convex/{schema,auth}.ts`, `src/lib/{convex,schemas/{content,studio}}.ts`, `src/server/{auth/{auth-service,rate-limiter},content/content-service}.ts`, `src/components/admin/{admin-operations-panels,admin-newsletter-panel,admin-dashboard}.tsx`, `src/lib/__tests__/{convex,studio-ai-and-secrets}.test.ts`, `src/server/{auth/__tests__/auth-service,content/__tests__/studio-v2-service}.test.ts`, `src/components/{admin/__tests__/studio-ui,portfolio/__tests__/phase4-ui}.test.tsx`, `context/lessons.md`):**
    - Fixed `ProfileAdminPanel` Career Journey `Tools (comma-separated)` input (`toolsText` raw editing state + save-time split/trim) and synced `AdminNewsletterPanel` subscriber removal via `refreshVersion` from `AdminDashboard`.
    - Enforced public `https://` SSRF protections (`isSafePublicWebhookUrl`, `optionalSafePublicWebhookUrlSchema`) on webhook input and before outbound webhook dispatch (`redirect: "error"`, `AbortSignal.timeout(8000)`), and hardened `resolveEncryptionSecret` to fail closed (`503 SERVER_CONFIG_ERROR`) in `NODE_ENV === "production"` when `CONVEX_SERVER_SECRET` is unset.
    - Hardened `LoginRateLimiter` with FIFO eviction under capacity + dual `ip:email` and `email:` tracking in `loginAdmin`, and deployed `loginRateLimits` table (`by_key` index) + `assertServerSecret`-guarded persistence in `convex/auth.ts` wired through `createConvexAuthProvider()`.
  - **Verification Evidence (Confirmed):**
    - Convex push (`pnpm exec convex dev --once`): deployed `loginRateLimits.by_key` and updated `convex/auth.ts` functions to `third-capybara-505` cleanly.
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test`: 21 test files, 101/101 passed; `pnpm build`: Next.js 16.5.0 compiled cleanly across 36/36 routes; `graphify update .`: `1,875` nodes, `4,645` edges, `118` communities; independent Phase 2 `/review`: **PASS**.
    - Run record: `.graph/runs/full-app-review-remediation.md`.

- **Full App Review Remediation — Phase 1: Critical Scroll-Lock Fix (`P1-T1`) (Complete & Verified 2026-12-07):**
  - **Implemented Scope (`src/lib/intro-gate.ts`, `src/app/layout.tsx`, `src/components/layout/site-shell.tsx`, `src/components/admin/__tests__/admin-ui.test.tsx`, `context/lessons.md`):**
    - Extracted shared `isStudioOrAdminPath()` and `LAYOUT_INIT_SCRIPT` (`/^(dashboard|admin)(\/|$)/`) so direct fresh-tab visits to `/dashboard` or `/admin/login` never set `data-intro-pending="1"` (`overflow: hidden`) when `<IntroReveal />` is omitted, while keeping theme restoration synchronous and keeping public first-visit intro reveal active.
    - Added defensive `SiteShell` effect cleanup clearing any stale `data-intro-pending` attribute whenever studio/admin routes mount.
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test`: 21 test files, 96/96 passed (including 4/4 in `admin-ui.test.tsx`); `pnpm build`: Next.js 16.5.0 compiled cleanly across 36/36 routes; `graphify update .`: `1,851` nodes, `4,588` edges, `124` communities; independent Phase 1 `/review`: **PASS**.
    - Run record: `.graph/runs/full-app-review-remediation.md` (with Open Decision #1 Option A selected for Phase 2).

- **Portfolio & Studio Evolution v3 — Content Planner Overhaul, /skills, Testimonial Slider, Experience & Education, Animated Journey, Project Code Visuals, 1-on-1 Training & AE Favicon (Complete & Verified 2026-12-06):**
  - **Implemented Scope (`convex/{schema,content}.ts`, `src/lib/{site-profile,skill-groups,email,schemas/{content,admin}}.ts`, `src/server/content/{content-repository,content-service,seed-data}.ts`, `src/components/portfolio/{testimonials-showcase,career-journey,project-visual-stage,skills-directory,work-gallery,contact-tabs}.tsx`, `src/components/admin/{content-planner-panel,admin-content-panels,admin-operations-panels,admin-dashboard,analytics-studio-panel}.tsx`, `src/components/layout/site-shell.tsx`, `src/components/ui/enquiry-form.tsx`, `src/app/{icon.svg,apple-icon.tsx,page.tsx,about/page.tsx,skills/page.tsx,training/page.tsx,mentorship/page.tsx,contact/page.tsx,admin/login/page.tsx,sitemap.ts}`):**
    - Overhauled `ContentPlannerPanel` with uniform mobile (`grid-cols-2`) and desktop action bars (`Edit`, `Preview`, `Publish Live`/`View Live`, `Schedule`, `Draft Socials`, `Delete`), direct `initialEditId` handoff into Project/Insight editors, `ConfirmDialog` deletion, and an in-viewport Preview modal (Escape/backdrop dismissible, zero scroll-to-top hunting).
    - Capped Home Page (`02 / Capabilities`) category boxes at `6` preview skills with `+N more` pills and an `All Skills` link to a new dedicated `/skills` page (`SkillsDirectory` with `SegmentedTabs` category filters).
    - Upgraded public testimonials to `TestimonialsShowcase`: crisp 3-col grid when `<= 3` and accessible prev/next + page dots slider when `> 3`.
    - Added structured `experienceEntries`, `educationEntries`, and `careerJourney` to `SiteProfile` (optional Convex/Zod schemas, defaulted safely for legacy rows, synced automatically during `approveCvUploadAsAdmin`, fully editable in `ProfileAdminPanel`, and displayed across `/` and `/about`).
    - Built lightweight interactive CSS-animated `CareerJourneyShowcase` on `/about` (`2020 · Web Foundations (HTML & CSS)` -> `UI/UX Design` -> `Digital Marketing` -> `Workflow Automation` -> `AI Engineering` -> `Full-Stack AI Products & Training`) and added per-project `visualMode` (`auto` | `image` | `code_preview` | `none`) + `visualPreset` (`ProjectVisualStage`) across `/` and `/work`.
    - Updated all visible UI/email/seed copy from "Mentorship" to **"1-on-1 Personal Training"** / **"Training"** with new `/training` route and `/mentorship` redirect while keeping DB enquiry/field keys backwards-compatible, and added crisp emerald `AE` favicons (`src/app/icon.svg`, `src/app/apple-icon.tsx`).
  - **Verification Evidence (Confirmed):**
    - Convex schema & functions deployed (`pnpm exec convex dev --once` -> `Convex functions ready! (3.13s)` on `third-capybara-505`).
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 21 test files, 95/95 passed (`86.32%` stmts, `85.09%` funcs, `88.25%` lines); `pnpm build`: Next.js 16.5.0 compiled cleanly across 36/36 routes; `graphify update .`: `1,825` nodes, `4,531` edges, `113` communities; independent `/review` findings repaired and re-verified (`PASS`).
    - Run record: `.graph/runs/portfolio-evolution-v3.md`.

- **Dark Mode Surface Contrast Step-Up (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`src/app/globals.css`, `context/ui-tokens.md`):**
    - Deepened `.dark` `--bg-canvas` to `#090b0a` and lifted `--bg-surface` (`#161b18`), `--bg-subtle` (`#1f2622`), and `--bg-popover` (`#1d2420`) while keeping the crisp hairline borders intact so cards separate clearly above the dark background without washing out.
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 21 test files, 93/93 passed (`86.08%` stmts, `84.46%` funcs, `87.97%` lines); `pnpm build`: Next.js 16.5.0 compiled cleanly across 33/33 pages; `graphify update .`: `1,779` nodes, `4,406` edges, `120` communities.

- **Settings Responsive Key Cards, Verified Groq Models & 60% Mobile More Drawer (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`src/lib/{ai-cv,schemas/studio}.ts`, `src/components/ui/custom-select.tsx`, `src/components/admin/{site-settings-panel,admin-dashboard}.tsx`, `src/components/layout/site-shell.tsx`):**
    - Verified Groq's active production models (`openai/gpt-oss-120b` default and `openai/gpt-oss-20b` ultra-fast alongside `llama-3.3-70b-versatile` / `llama-3.1-8b-instant`), removed retired `mixtral-8x7b-32768` & `gemma2-9b-it`, and added `resolveGroqModelCandidates()` automatic fallback retry in `callGroqJson()` on HTTP `400`/`404`/`410` model/availability errors.
    - Reorganized `SiteSettingsPanel` keys form into mobile-first provider cards (`Groq AI` and `Deepgram Speech`) showing each masked saved key hint alongside an inline **Remove Key** button right inside its own card, and added `min-w-0 w-full` in `CustomSelect` so inputs and dropdowns never overflow `375px` mobile screens.
    - Adjusted both Studio and public mobile **"More"** bottom sheets to `max-h-[60dvh] overflow-y-auto` so scrolling navigation stays roomy without covering 80% of the screen.
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 21 test files, 93/93 passed (`86.08%` stmts, `84.46%` funcs, `87.97%` lines); `pnpm build`: Next.js 16.5.0 compiled cleanly across 33/33 pages; `graphify update .`: `1,779` nodes, `4,403` edges, `120` communities.

- **Analytics Accuracy & Chart Polish (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`src/components/ui/segmented-tabs.tsx`, `src/components/admin/analytics-studio-panel.tsx`, `src/components/portfolio/analytics-tracker.tsx`, `src/server/content/{api-handlers,content-service}.ts`):**
    - Made `SegmentedTabs` huggable (`w-fit max-w-full`) across mobile and desktop so compact 2-tab switchers (`7 Days | 30 Days`) never leave empty horizontal dead space while longer tab lists cap at container width and scroll inside.
    - Upgraded the `AnalyticsStudioPanel` green bar chart to auto-scroll and auto-highlight Today whenever loading or switching between `7 Days` and `30 Days`, display readable calendar dates (`Dec 5`) and an interactive selected-day summary banner, and flatten `0`-view days onto a quiet baseline instead of showing an `8%` green bar.
    - Made first-party analytics honest: persisted visitor keys in `localStorage` (`ae_visitor_id`, falling back to `sessionStorage`) instead of per-tab `sessionStorage`, skipped `/api/analytics/track` when a valid admin session cookie is present, and restricted `totalViews`, `viewsLast7Days`, `viewsLast30Days`, and `dailyTrend` to `eventType === "page_view"` so `project_view`, `insight_view`, and `resource_click` enrich `Top Projects` / `Top Insights` / `Top Resources` without double-counting page views.
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 21 test files, 93/93 passed (`85.7%` stmts, `84.44%` funcs, `87.58%` lines); `pnpm build`: Next.js 16.5.0 compiled cleanly across 33/33 pages; `graphify update .`: `1,775` nodes, `4,392` edges, `114` communities.

- **UI Polish & Responsive Observation Review Fixes (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`src/components/ui/{segmented-tabs,custom-datetime-picker}.tsx`, `src/components/layout/site-shell.tsx`, `src/components/admin/{admin-dashboard,analytics-studio-panel,social-studio-panel,content-planner-panel,admin-operations-panels,admin-content-panels}.tsx`, `src/components/portfolio/{work-gallery,insights-feed,resources-library,contact-tabs}.tsx`, `src/app/{page,about/page}.tsx`):**
    - Streamlined Studio Top Bar height (`h-16 md:h-[72px]`) and replaced verbose text buttons with icon-led `h-11` action buttons (`View Live Site`, `Menu` / `Close`, `ThemeToggle`, `Sign Out`), removing redundant `md:lg:` sidebar breakpoints.
    - Standardized flat `SegmentedTabs` across both Studio and all public filter views (`WorkGallery`, `InsightsFeed`, `ResourcesLibrary`, `ContactTabs`), removed unused `filter-pills.tsx`, and split `p-0.5` padding between outer frame and inner `overflow-x-auto` scroller so active rings and shadows never clip on narrow screens while keeping the rounded border complete.
    - Updated `CustomDateTimePicker` to render a compact 2-column side-by-side popover (`w-[500px]`) on desktop with both vertical (`openAbove`) and horizontal (`right-0` when `spaceRight < popoverWidth + 16`) viewport collision flipping, while preserving the bottom drawer on mobile.
    - Hardened `375px` mobile responsiveness across `SiteShell`, `HomePage`, `AboutPage`, `Overview`, and secondary Admin panels (`AnalyticsStudioPanel`, `SocialStudioPanel`, `ContentPlannerPanel`, `EnquiriesAdminPanel`, `CvImportAdminPanel`, `TestimonialsAdminPanel`) using `overflow-x-clip`, `min-w-0`, `truncate`, `break-words`, and `break-all`.
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 21 test files, 93/93 passed (`85.66%` stmts, `84.44%` funcs, `87.54%` lines); `pnpm build`: Next.js 16.5.0 compiled cleanly across 33/33 pages.
    - `graphify update .`: `1,771` nodes, `4,384` edges, `114` communities; regression guards locked into `src/components/admin/__tests__/studio-ui.test.tsx` and `context/lessons.md`.

- **Dashboard Studio v2 — Dedicated Admin AppShell, Overview Cockpit, Custom Pickers, Dynamic Categories & Deepgram Voice Dictation (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`convex/{schema,content}.ts`, `src/lib/{env,deepgram,skill-groups,schemas/content,schemas/studio}.ts`, `src/server/content/{content-repository,content-service,api-handlers}.ts`, `src/app/api/admin/transcribe/route.ts`, `src/components/layout/site-shell.tsx`, `src/components/ui/{segmented-tabs,custom-datetime-picker,category-picker}.tsx`, `src/components/admin/{admin-dashboard,content-planner-panel,analytics-studio-panel,social-studio-panel,site-settings-panel,admin-content-panels,admin-operations-panels,admin-types,voice-dictation-button,use-draft-autosave}.tsx`, `src/app/{page,about/page}.tsx`):**
    - Isolated `/dashboard` and `/admin/*` from public `SiteShell` navigation/footer/mobile dock and reworked `AdminDashboard` into a dedicated Studio AppShell with a slim sticky top bar, independently scrollable pinned desktop sidebar (`Switch to Portfolio` + `Sign Out` footer), 5-slot mobile Studio bottom dock + `More` drawer, and removed the redundant header card.
    - Upgraded Overview into an actionable cockpit backed by enriched `/api/admin/overview` (`analytics`, `socialPosts`, `newsletterSubscribers`, `integrationStatus`): 4 pulse KPIs (`7-Day Visits` delta, `Visitors & Conversion %`, `Pending Actions`, `Studio AI & Cloud`), `Needs Your Attention` inbox (unread enquiries, pending CVs, drafts, scheduled social posts, AI key alerts), 7-day sparkline + labeled top routes, and 6-tile Portfolio Inventory matrix.
    - Upgraded Content Planner Quick Idea Capture to a `4`-row scrollable `<textarea>` with `localStorage` draft auto-recovery (`use-draft-autosave.ts`), replaced admin pill buttons with crisp flat `SegmentedTabs`, and replaced all native `<input type="date">` / `<input type="datetime-local">` pickers across Social Studio, Insights, and Video Metrics with `CustomDateTimePicker`.
    - Fixed normalized route aggregation (`normalizeAnalyticsPath` + `formatRouteDisplay`, labeling `/` as `Home Page` and removing undefined `var(--border)` tokens) and surfaced 7d/30d trend switching, enquiry conversion rate %, breakdown by type, and video likes/comments/engagement %.
    - Unlocked `skills.category` (`v.string()` in Convex + Zod) and wired `CategoryPicker` (preset + discovered + custom categories) into Skills, Resources, and Projects alongside dynamic `groupSkillsByCategory()` rendering on `/` and `/about`.
    - Integrated encrypted Deepgram API key storage (`deepgramApiKeyEncrypted` / `deepgramKeyHint`), admin-authenticated `POST /api/admin/transcribe` (`src/lib/deepgram.ts` Nova-3 `smart_format=true`), and `VoiceDictationButton` (`Tap to Record -> Tap to Stop -> Insert Punctuated Text` without auto-submitting) across all Studio writing fields.
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 21 test files, 93/93 passed (`85.66%` stmts, `84.44%` funcs, `87.54%` lines); `pnpm build`: Next.js 16.5.0 compiled all routes cleanly.
    - Convex push (`pnpm exec convex dev --once`): deployed updated `skills` and `integrationSettings` schema & functions cleanly to `third-capybara-505`.
    - Live `next start` smoke check: `/`, `/about` -> `200`; `/work/does-not-exist` -> `404`; `/admin/login` isolated from public nav & mobile dock (`200`); unauthenticated `/api/admin/transcribe` -> `401`; `POST /api/analytics/track` -> `201 {"tracked":true}`.
    - `graphify update .`: `1,774` nodes, `4,379` edges, `119` communities; independent final `/review`: **PASS**.
    - Run record: `.graph/runs/dashboard-studio-v2.md`.

- **Dashboard Studio Rework — Content Planner, Groq AI CV Import, Socials, Analytics & Full Front-Page Sync (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`convex/{schema,content}.ts`, `src/lib/{env,secret-box,ai-cv,schemas/studio,schemas/admin}.ts`, `src/server/{cv/cv-extractor,content/*}.ts`, `src/app/api/{analytics/track,admin/{media,seed,settings,social-accounts,social-posts,analytics,video-metrics,cv-uploads/[id]/reextract}}/**`, `src/components/admin/{admin-dashboard,admin-content-panels,admin-operations-panels,analytics-studio-panel,content-planner-panel,social-studio-panel,site-settings-panel,media-upload-field}.tsx`, `src/components/portfolio/{analytics-tracker,work-gallery,insights-feed,resources-library}.tsx`, `src/app/{layout,page,work/page,work/[slug]/page,insights/page,insights/[slug]/page,resources/page,mentorship/page,about/page}.tsx`):**
    - Extended Convex schema (`integrationSettings`, `socialAccounts`, `socialPosts`, `analyticsEvents`, `videoMetrics`, extended `siteProfile` & `cvUploads.rawText`) and deployed live tables/indexes guarded by `assertServerSecret` + isolated public media upload/resolution functions.
    - Installed pure-JS `unpdf@2.2.3` for compressed FlateDecode PDF extraction and built AES-256-GCM secret encryption (`src/lib/secret-box.ts`) + Groq AI structured CV extraction & social drafting (`src/lib/ai-cv.ts`, model `llama-3.3-70b-versatile`) with masked key hints (`groqKeyHint`) and **"Re-extract with Groq AI"** workflow while keeping raw CV files strictly private.
    - Reworked `/dashboard` into a grouped **Creator & Portfolio Studio** sidebar layout with **Content Planner** (Quick Idea Capture, stage pipeline, reading-time hints, live preview, "View Live", "Draft Socials"), **Analytics & Video Studio** (7/30-day trends, top pages/projects/insights/resources, enquiry funnel, manual video metrics ledger), **Social Studio** (connected accounts, copy-ready manual handoff, encrypted webhook bridge dispatch, AI/template post drafter), and **Settings & AI Keys** (encrypted Groq API key, integration health checks, idempotent **"Load Starter Content"** button).
    - Exposed image/gallery uploads (`coverImage`, `screenshots`, `thumbnailUrl` + auto-YouTube thumbnails, `previewImage`, `avatarUrl`, `portraitUrl`), editable `highlights`, `mentorshipIncludes`, `mentorshipSteps`, and `defaultSeoDescription` in Studio panels, wired all public routes with `export const dynamic = "force-dynamic"` + `tryRevalidateSite()`, and mounted cookie-free first-party analytics telemetry (`AnalyticsTracker`, `/api/analytics/track`).
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 19 test files, 83/83 passed (`85.5%` stmts, `84.14%` funcs, `87.42%` lines); `pnpm build`: Next.js 16.5.0 compiled cleanly across all routes.
    - Convex push (`pnpm exec convex dev --once`): deployed all Studio tables & indexes to `third-capybara-505` cleanly.
    - Live `next start` smoke check: `/`, `/work`, `/insights`, `/resources`, `/mentorship`, `/about` → `200`; `/dashboard` → `307`; unauthenticated `/api/admin/**` → `401`; `POST /api/analytics/track` → `201 {"tracked":true}`.
    - Independent `/review` (after final fixes): **PASS**.
    - Run record: `.graph/runs/dashboard-studio-rework.md`.

- **Phase 4 — Search, Newsletter, SEO & Vercel Analytics (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`convex/{schema,content}.ts`, `src/lib/{env,email,schemas/phase4}.ts`, `src/server/content/{content-repository,content-service,api-handlers}.ts`, `src/app/{layout,search/page,newsletter/unsubscribe/page,sitemap,robots,work/[slug]/page,insights/[slug]/page,api/search,api/newsletter/**,api/admin/newsletter/**}`, `src/components/{layout/site-shell,portfolio/search-dialog,portfolio/newsletter-signup,portfolio/newsletter-unsubscribe-card,admin/admin-newsletter-panel,admin/admin-dashboard}.tsx`):**
    - Extended Convex schema (`newsletterSubscribers` table with `by_external_id`, `by_email`, `by_unsubscribe_token`) and added `assertServerSecret`-guarded `searchPublicContent` (using Convex `search_projects`, `search_insights`, `search_resources` search indexes + strict `published` / due `scheduled` isolation) and newsletter queries/mutations.
    - Installed `@vercel/analytics@2.0.1` (`<Analytics />` mounted in `src/app/layout.tsx`) and added `getSiteUrl()` + `NEXT_PUBLIC_SITE_URL` config, `metadataBase`, OpenGraph/Twitter tags, dynamic `src/app/sitemap.ts`, and `src/app/robots.ts` disallowing `/admin`, `/dashboard`, `/api/`, and `/newsletter/unsubscribe`.
    - Built rate-limited global search (`/api/search`, `SearchDialog` with `Ctrl/Cmd+K`, `/search` page) and optional Resend-backed newsletter subscribe/unsubscribe + admin subscriber management & broadcast sending (`toPublicSubscriber` strips `unsubscribeToken` from admin DTOs).
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 15 test files, 65/65 passed (`87.26%` stmts, `86.9%` funcs, `88.92%` lines); `pnpm build`: Next.js 16.5.0 compiled all 43 routes cleanly (26 static pages).
    - Convex push (`pnpm exec convex dev --once`): deployed `newsletterSubscribers` indexes & functions to `third-capybara-505` cleanly.
    - Live `next start` smoke check: `/search` → `200`, `/sitemap.xml` → `200`, `/robots.txt` → `200`, `/api/search?q=ai` → `200`, `/api/admin/newsletter` → `401`.
    - `graphify update .`: `1,416` nodes, `3,103` edges, `96` communities; independent `/review` passed (`PASS`).
    - Run record: `.graph/runs/phase-4-search-newsletter-seo-analytics.md`.

- **Phase 3 — Admin Dashboard, Private CV Import & Resend Notifications (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`convex/{schema,auth,content}.ts`, `src/lib/{env,email,schemas/admin}.ts`, `src/server/{cv/cv-extractor,content/*}.ts`, `src/proxy.ts`, `src/app/{admin/login,dashboard,api/admin/**}`, `src/components/{ui/custom-select,ui/confirm-dialog,admin/*}`, `scripts/seed-convex.mjs`):**
    - Extended Convex schema (`siteProfile` singleton + `cvUploads` extraction/review fields + `by_external_id` indexes) and added `assertServerSecret`-guarded update/delete/profile/private-CV functions plus `auth:upsertAdminUser`.
    - Installed `resend@6.42.0` behind `src/lib/email.ts` (`stripHeaderBreaks`, `escapeHtml`, non-blocking `sendEnquiryNotification`) wired into `submitPublicEnquiry()`, gracefully degrading when Resend keys are absent.
    - Built server-side CV upload validation (`.pdf`/`%PDF-`, `.txt`, `.md`, `<= 5 MB`) and deterministic extractor (`src/server/cv/cv-extractor.ts`), private Convex File Storage persistence (zero public URLs or leaked `storageId`), and review/approve/reject workflows.
    - Built `/api/admin/**` routes enforcing `requireAdminToken` before JSON/multipart body parsing, updated `src/proxy.ts` to route unauthenticated `/dashboard` requests to `/admin/login`, and added idempotent seed helpers (`src/server/content/seed-runner.ts`, `scripts/seed-convex.mjs`).
    - Built custom non-native `CustomSelect` and `ConfirmDialog` controls, `/admin/login` form (with `429 Retry-After` lockout feedback), full `/dashboard` management workspace (Projects, Insights, Resources, Skills inline edit/reorder, Testimonials, Enquiries type+status filters, CV Import, Profile & Socials), and wired public pages (`SiteShell`, `/`, `/about`, `/mentorship`) to `getPublicSiteProfile()`.
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 11 test files, 52/52 passed (`86.13%` stmts, `86.06%` funcs, `88.02%` lines); `pnpm build`: Next.js 16.5.0 compiled all 33 routes cleanly (18 static pages).
    - Live `next start` smoke check: `/admin/login` → `200`, `/dashboard` → `307 /admin/login?next=%2Fdashboard`, `/api/admin/overview` → `401`, `/work/does-not-exist` → `404`.
    - `graphify update .`: `1,287` nodes, `2,649` edges, `95` communities; independent `/review` passed (`PASS`).
    - Run record: `.graph/runs/phase-3-admin-dashboard-and-workflows.md`.

- **UI Refinement Pass 1 — Fluidity, Light Mode Contrast, Intro Reveal & Header (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`src/app/globals.css`, `src/app/layout.tsx`, `src/components/layout/{intro-reveal,theme-provider,theme-toggle,site-shell}.tsx`, `src/app/{page,about,mentorship}/page.tsx`, `src/components/portfolio/{work-gallery,insights-feed,resources-library,contact-tabs}.tsx`, `context/ui-{tokens,rules}.md`):**
    - Added pre-hydration `data-intro-pending` guard + ~1.35s choreographed intro reveal (staggered title + animated green hairline progress bar + smooth upward dissolve) eliminating the 1-frame flash.
    - Stepped Light Mode canvas to `#f1f3f1` with grounded `--shadow-card` and `--shadow-card-hover` elevation so pure white cards pop unmistakably off the background.
    - Simplified `ThemeToggle` to a fluid 2-state Light/Dark pill with sliding active thumb (`44px × 44px` tap targets, OS default on first visit, removed Laptop/System icon).
    - Upgraded top bar with green `AE` monogram badge + centered quiet floating pill nav rail on desktop + fluid `page-enter` route transitions.
    - Added desktop-only (`@media (hover: hover) and (pointer: fine)`) `.card-interactive` lift (`-2px`), shadow elevation, border shift, and arrow nudge micro-interactions across all portfolio cards.
  - **Verification Evidence (Confirmed):**
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm test:coverage`: 35/35 passed (`90.99%` lines); `pnpm build`: Next.js 16.5.0 compiled all 18 routes against live `.env.local` Convex; `graphify update .` synced.

- **Backend Migration — InsForge to Convex (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`convex/schema.ts`, `convex/auth.ts`, `convex/content.ts`, `src/lib/env.ts`, `src/lib/convex.ts`, `src/server/content/content-repository.ts`, `.env.example`, `context/*.md`):**
    - Removed `@insforge/sdk`, deleted `insforge/` and `src/lib/insforge.ts`, and installed `convex@1.51.1`.
    - Defined Convex tables (`adminUsers`, `adminSessions`, `skills`, `projects`, `insights`, `resources`, `testimonials`, `enquiries`, private `cvUploads` via `v.id("_storage")`) with indexes and native Convex `searchIndex` definitions.
    - Guarded every Convex query and mutation with `CONVEX_SERVER_SECRET` (`assertServerSecret`) and added a permanent structural test enforcing it across `convex/auth.ts` and `convex/content.ts`.
    - Implemented `scrypt` + `timingSafeEqual` password hashing, SHA-256 session token hashing, per-request `ConvexHttpClient` creation, and `ConvexContentRepository` (with offline `InMemoryContentRepository` fallback and clean DTO stripping).
    - Synced all durable `context/` files (`architecture.md`, `library-docs.md`, `project-overview.md`, `build-plan.md`, `source-spec.md`) to reflect Convex.
  - **Verification Evidence (Confirmed):**
    - `pnpm test:coverage`: 7 test files, 35/35 passed (`89.05%` stmts, `83.54%` branches, `84.9%` funcs, `90.99%` lines).
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0; `pnpm build`: Next.js 16.5.0 compiled all 18 routes cleanly; `INSFORGE_ACTIVE_DOC_HITS=0`.
    - `graphify update .`: rebuilt `graphify-out/graph.json` (931 nodes, 1,577 edges, 59 communities).
    - Run record: `.graph/runs/backend-migration-insforge-to-convex.md`.

- **Phase 2 — Public Pages & Data Models (Complete & Verified 2026-12-05):**
  - **Implemented Scope (`insforge/schema.sql`, `src/lib/schemas/content.ts`, `src/lib/site-profile.ts`, `src/server/content/*`, `src/app/api/{projects,insights,resources,skills,testimonials,enquiries}/*`, `src/components/*`, `src/app/{page,about,work,insights,resources,mentorship,contact,not-found}*`):**
    - Built idempotent InsForge SQL schema (`insforge/schema.sql`), Zod v4 validators for all 6 entities (blocking `javascript:` URLs and CR/LF email header injection), and dual-mode `ContentRepository` (`InsforgeContentRepository` when `.env.local` keys are configured + `InMemoryContentRepository` seeded offline fallback).
    - Built server-side `content-service.ts` and all 6 CRUD/enquiry API routes enforcing strict draft isolation, `requireAdminSession()` on every write & `GET /api/enquiries`, honeypot bot rejection, and IP rate-limiting on public enquiries.
    - Built confirmed mobile-first green Light/Dark design system shell (`ThemeProvider`, 3-state `ThemeToggle`, once-per-session skippable `Augustine Ezekiel` `IntroReveal`, persistent desktop header + mobile fixed bottom navigation bar & `More` sheet, `>= 44px` touch targets, `16px` mobile inputs, `lucide-react` icons).
    - Delivered all 7 public pages + dynamic case-study/insight detail routes + branded `404` page featuring Augustine Ezekiel's studio portrait (`public/images/augustine-ezekiel.jpg`), 3 starter free resources, and personal mentorship (`₦100,000`) + organizational engagement workflows.
  - **Verification Evidence (Confirmed):**
    - `pnpm test:coverage`: 7 test files, 33/33 passed (`81.03%` stmts, `82.23%` funcs, `83.87%` lines — passes ≥80% mechanical threshold).
    - `pnpm tsc --noEmit`: exit 0; `pnpm lint`: exit 0 (including new `no-restricted-imports` guard); `pnpm build`: Next.js 16.5.0 compiled all 18 static/dynamic routes cleanly.
    - Live server smoke test: HTTP `200` on `/`, `/about`, `/work`, `/work/ai-operations-triage-engine`, `/insights`, `/insights/why-practical-ai-starts-with-evals`, `/resources`, `/mentorship`, `/contact`; true HTTP `404` on `/work/does-not-exist`, `/insights/does-not-exist`, and `/work/internal-draft-experiment`.
    - `graphify update .`: rebuilt `graphify-out/graph.json` (876 nodes, 1,480 edges, 60 communities).
    - Run record: `.graph/runs/phase-2-public-pages-and-data-models.md`.

- **Phase 1 — Project Scaffolding & Core Config (Complete & Verified 2026-12-04):**
  - **Implemented Scope (`package.json`, `next.config.ts`, `vitest.config.ts`, `src/lib/*`, `src/server/auth/*`, `src/app/*`, `src/proxy.ts`):**
    - Initialized Git repository and Next.js `16.5.0` + React `19.3.1` + Tailwind CSS `4.3.5` + Zod `4.6.7` + Vitest `5.1.2` + `@insforge/sdk` `1.5.2` workspace with `.env.example` template.
    - Built validated environment config (`src/lib/env.ts`), structured JSON `HttpError` boundary (`src/lib/http-error.ts`), and project-owned InsForge SDK adapter (`src/lib/insforge.ts`).
    - Built server-side admin authentication foundation (`src/server/auth/auth-service.ts`, `rate-limiter.ts`, `cookies.ts`, `http-handlers.ts`) with 5-failure brute-force lockout (`429` + `Retry-After`), generic `401` on invalid credentials, `httpOnly` session cookies, and `requireAdminSession()` guard.
    - Wired Next.js 16 auth API routes (`src/app/api/auth/{login,logout,session}/route.ts`), network-boundary `src/proxy.ts`, and minimal App Router shell (`src/app/layout.tsx`, `src/app/page.tsx`).
    - Synced `context/architecture.md` and `context/library-docs.md` with verified Next.js 16 (`src/proxy.ts`) and installed package versions, and locked an 80% coverage threshold into `vitest.config.ts` + `context/lessons.md`.
  - **Verification Evidence (Confirmed):**
    - `pnpm test:coverage`: 4 test files, 22/22 passed (`90.66%` stmts, `82.52%` branches, `91.42%` funcs, `90.54%` lines).
    - `pnpm tsc --noEmit`: exit 0 (0 errors); `pnpm lint`: exit 0 (0 warnings/errors); `pnpm build`: Next.js 16.5.0 Turbopack build succeeded cleanly.
    - `pnpm dev`: live smoke check returned HTTP 200 on `/` and `/api/auth/session` (`{"authenticated":false,"user":null}`).
    - `graphify update .`: generated `graphify-out/graph.json` (605 nodes, 703 edges, 64 communities); verified via `graphify query "admin authentication"`.
    - Run record: `.graph/runs/phase-1-scaffolding-and-core-config.md`.

- **Day 0 — Workflow Initialized (Pre-Implementation):**
  - Project context, architecture invariants, and Graph Engineering skills are configured for **Personal Portfolio Platform** (`personal-portfolio`).
  - Zero application source code has been written yet.
  - **Next step:** Run the bootstrap prompt in `START-HERE.md` to kick off **Phase 1** through `/graph`.

---

## Verified Entry Format (Use When Recording Completed Work)

Append newest verified milestones at the top of `## Current Status` using concise, factual evidence:

```markdown
- **[Feature or Phase Title] (Complete & Verified YYYY-MM-DD):**
  - **Implemented Scope (`path/to/files`):**
    - Concise summary of real behavior, boundaries, and schema/routes delivered.
  - **Verification Evidence (Confirmed):**
    - Tests / Typecheck / Build commands executed and observed results.
    - `graphify update .` status and `.graph/runs/<task-slug>.md` reference (when graph-coordinated).
```
