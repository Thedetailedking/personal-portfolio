# Personal Portfolio Platform — Confirmed Engineering Lessons

> **Living Ledger — Starts Empty on Day 0 (Managed by `/graph`, `/diagnose`, `/review` & `/remember rule`)**
>
> Captures reusable, evidence-backed lessons discovered when fixing real defects, failed verification loops, or repeated user corrections—backing the **Compounding Trust Ratchet** so **Personal Portfolio Platform** gets mechanically more reliable over time.

---

## Rules for Recording Lessons
1. **Encode in Structure First:** Whenever a mistake can be prevented mechanically (type/schema constraint, lint rule, shared wrapper primitive, or automated test), implement the structural guard **first** and cite it below. Use prose alone only when human judgment is genuinely required.
2. **Evidence Required:** Record lessons only from real defects, failed `/review` checks, environment gotchas, or explicit user corrections—keep speculative advice and chat transcripts out.
3. **Promote Global Rules to Owning Files:** Update `context/architecture.md`, `context/code-standards.md`, or `context/ui-rules.md` when a lesson changes permanent standards, and prune entries whose underlying code no longer exists.

## Entry Format

```markdown
### [Short Lesson Title]
- **Rule:** [Concrete positive rule or check to enforce]
- **Evidence:** [Exact bug, regression, or user correction that triggered this]
- **Structural Guard:** [Type, schema, lint rule, wrapper, or test file enforcing this—or "Judgment-only"]
- **Applies To:** [Specific files, routes, components, or provider integrations]
```

---

## Recorded Lessons

### Enforce 80% Behavioral Coverage Threshold Mechanically in Vitest
- **Rule:** Keep `coverage.thresholds` (`lines: 80`, `statements: 80`, `functions: 80`) enabled in `vitest.config.ts` and test both SDK adapters (`src/lib/*`) and thin route wrappers (`src/app/api/**/route.ts`) alongside domain services.
- **Evidence:** Phase 1 independent `/review` caught overall coverage at `79.72%` lines / `74.28%` functions because `src/lib/insforge.ts` and `route.ts` wrappers were untested even though domain tests passed.
- **Structural Guard:** `vitest.config.ts` (`test.coverage.thresholds`) fails `pnpm test:coverage` automatically if coverage drops below 80%.
- **Applies To:** `vitest.config.ts`, `src/lib/**`, `src/server/**`, `src/app/api/**`

### Do Not Wrap Dynamic `[slug]` Routes With a Root `loading.tsx`
- **Rule:** Avoid placing a root `src/app/loading.tsx` above dynamic `[slug]` routes that call `notFound()`; use component-level `<Suspense>` skeletons inside list views instead so missing or draft slugs return a true HTTP `404` status code rather than a streamed `200`.
- **Evidence:** Phase 2 live route smoke test revealed `/work/does-not-exist` returning HTTP `200` (streamed) while `src/app/loading.tsx` was present; removing it restored true HTTP `404` on `/work/does-not-exist`, `/insights/does-not-exist`, and `/work/internal-draft-experiment`.
- **Structural Guard:** Live route verification checks HTTP `404` on unknown and draft slugs; no `src/app/loading.tsx` ancestor above `[slug]` routes.
- **Applies To:** `src/app/work/[slug]/page.tsx`, `src/app/insights/[slug]/page.tsx`, `src/app/layout.tsx`

### Keep `src/server/**` Out of UI Components & Enforce `44px` Touch Targets
- **Rule:** Never import `@/server/*` modules inside `src/components/**` (place shared brand constants/types in `src/lib/`), and size all mobile interactive buttons/links to at least `44px` (`h-11`/`min-h-11`).
- **Evidence:** Phase 2 independent `/review` caught `SiteShell` importing `OWNER_PROFILE` from `@/server/content/seed-data` and `ThemeToggle`/`WorkGallery` controls using `h-9`/`min-h-10` instead of `44px`.
- **Structural Guard:** `eslint.config.mjs` enforces `no-restricted-imports` blocking `@/server/*` inside `src/components/**/*.{ts,tsx}`.
- **Applies To:** `eslint.config.mjs`, `src/components/**`, `src/lib/site-profile.ts`

### Guard Every Convex Query & Mutation With `assertServerSecret`
- **Rule:** Every exported `queryGeneric` and `mutationGeneric` in `convex/auth.ts` and `convex/content.ts` must verify `assertServerSecret(args.serverSecret)` so direct calls to `NEXT_PUBLIC_CONVEX_URL` cannot bypass Next.js auth or read unpublished drafts/hidden records.
- **Evidence:** Backend migration independent `/review` caught unfiltered read queries in `convex/content.ts` returning draft/hidden rows without checking `CONVEX_SERVER_SECRET`.
- **Structural Guard:** Structural test in `src/lib/__tests__/convex.test.ts` scans every exported Convex query/mutation in `convex/auth.ts` and `convex/content.ts` and fails if `assertServerSecret(args.serverSecret)` is missing.
- **Applies To:** `convex/auth.ts`, `convex/content.ts`, `src/lib/convex.ts`, `src/server/content/content-repository.ts`

### Authenticate Before Parsing JSON or Buffering Multipart Uploads
- **Rule:** Always invoke `requireAdminSession(...)` (`requireAdminToken`) before calling `request.json()`, `request.formData()`, or `file.arrayBuffer()`, and keep unauthenticated route tests strictly asserting `expect(res.status).toBe(401)` (never `[400, 401]`).
- **Evidence:** Phase 3 independent `/review` caught `handleAdminUploadCv` and JSON mutation handlers parsing bodies before checking the admin session cookie, turning unauthenticated empty/malformed requests into `400` instead of `401`.
- **Structural Guard:** `src/app/api/content/__tests__/admin-routes.test.ts` asserts `expect(res.status).toBe(401)` across all unauthenticated `/api/admin/**` route wrappers; `src/server/content/api-handlers.ts` shares `requireAdminToken(...)`.
- **Applies To:** `src/server/content/api-handlers.ts`, `src/app/api/**`, `src/app/api/content/__tests__/admin-routes.test.ts`

### Enforce UI Token, Motion & Touch-Target Hygiene With a Structural Component Scan
- **Rule:** Never ship `transition-all`, native `<select>`, `type="date"`, `type="datetime-local"`, `window.confirm()`, `type="search"`, undefined `var(--danger)` / `var(--border)` tokens, or sub-`44px` (`min-h-8`/`min-h-9`/`min-h-10`) interactive targets in `src/components/**`, and always strip `undefined` keys from partial update payloads before merging into in-memory stores.
- **Evidence:** Studio Rework and Studio v2 independent `/review` audits caught `transition-all`, undefined `var(--border)`/`var(--danger)`, and sub-44px buttons/cells inside custom pickers (`min-h-9`/`min-h-10`).
- **Structural Guard:** `src/components/admin/__tests__/studio-ui.test.tsx` automatically scans `src/components/**/*.{ts,tsx}` during `pnpm test` for forbidden native controls, undefined tokens, and sub-`44px` classes inside `src/components/{admin,ui}`.
- **Applies To:** `src/components/**`, `src/server/content/content-service.ts`, `src/app/layout.tsx`

### Guard Narrow Viewports, Scroller Rings & Right-Column Popover Alignment
- **Rule:** Pair `overflow-hidden` outer tablist frames (`w-fit max-w-full` so short switchers hug cleanly without mobile dead space) with inner padding (`p-0.5`) inside `overflow-x-auto` scrollers, add `min-w-0` + `break-words`/`break-all`/`truncate` on flex/grid cards and links, and flip wide desktop popovers horizontally (`right-0`) as well as vertically (`openAbove`) when viewport space is tight.
- **Evidence:** Live mobile (`375px`) and desktop observations caught `left-0` clipping on `CustomDateTimePicker` inside `sm:grid-cols-2`, ring clipping inside `SegmentedTabs`, `w-full` stretching short `7 Days | 30 Days` switchers on mobile, and missing `min-w-0` / `break-words` guards on secondary Admin panels and `SiteShell` brand links.
- **Structural Guard:** `src/components/admin/__tests__/studio-ui.test.tsx` verifies `SegmentedTabs` `w-fit max-w-full` + inner padding (`p-0.5`/`p-1`) and `CustomDateTimePicker` automatic `right-0` flip via `getBoundingClientRect()`.
- **Applies To:** `src/components/ui/custom-datetime-picker.tsx`, `src/components/ui/segmented-tabs.tsx`, `src/components/layout/site-shell.tsx`, `src/components/admin/**`

### Keep First-Party Analytics Metrics Honest (No Double-Counting, Tab Multiplication, or Admin Noise)
- **Rule:** Persist cookie-free visitor identity across tabs in `localStorage` (`ae_visitor_id`, with `sessionStorage` fallback), skip `/api/analytics/track` when a valid admin session cookie is present, and compute `totalViews` / `viewsLast7Days` / `dailyTrend` from `eventType === "page_view"` only so `project_view`, `insight_view`, and `resource_click` enrich `Top Projects` / `Top Insights` / `Top Resources` without inflating page-view counts.
- **Evidence:** Owner testing across ~3 browsers produced `22 views` and `12 unique visitors` because `sessionStorage` generated a new ID per tab, detail pages fired both `page_view` and `project_view`/`insight_view` into `events.length`, and signed-in admin visits were recorded alongside public traffic.
- **Structural Guard:** `src/server/content/__tests__/studio-service.test.ts` verifies engagement events do not inflate `totalViews`, and `src/app/api/content/__tests__/studio-routes.test.ts` asserts `handleTrackAnalyticsEvent` returns `{ tracked: false, ignored: "admin" }` for valid admin sessions.
- **Applies To:** `src/components/portfolio/analytics-tracker.tsx`, `src/server/content/api-handlers.ts`, `src/server/content/content-service.ts`, `src/components/admin/analytics-studio-panel.tsx`

### Pin Active AI Models With Fallback & Cap Mobile Bottom Drawers at `60dvh`
- **Rule:** Keep `DEFAULT_GROQ_MODEL` and `GROQ_MODELS` limited to active production models, retry HTTP `400`/`404`/`410` model/deprecation failures automatically via `resolveGroqModelCandidates()` (never masking `401` auth errors), include `min-w-0 w-full` inside `CustomSelect`, and cap mobile "More" sheets at `max-h-[60dvh] overflow-y-auto`.
- **Evidence:** User feedback flagged retired/risky Groq models, horizontal grid overflow around Settings keys & dropdowns on mobile, and oversized `82dvh` mobile drawers.
- **Structural Guard:** `src/lib/__tests__/studio-ai-and-secrets.test.ts` asserts model fallback recovery and retired-model mapping; `src/components/admin/__tests__/studio-ui.test.tsx` verifies `Remove Groq Key` visibility and `max-h-[60dvh]` on mobile drawers.
- **Applies To:** `src/lib/ai-cv.ts`, `src/lib/schemas/studio.ts`, `src/components/ui/custom-select.tsx`, `src/components/admin/site-settings-panel.tsx`, `src/components/admin/admin-dashboard.tsx`, `src/components/layout/site-shell.tsx`

### Normalize Automated CV Sync Entries to Satisfy Target Schema Rules
- **Rule:** Whenever an automated workflow (`approveCvUploadAsAdmin`) writes extracted strings into another validated schema (`siteProfileInputSchema.experienceEntries` / `educationEntries`), filter and normalize minimum field lengths (`>= 4` char summary, `>= 2` char role title) so re-saving the target entity later never rejects auto-imported entries.
- **Evidence:** Portfolio Evolution v3 independent `/review` spotted that `cvApproveInputSchema` allows `3`-character highlights or 1-character dash prefixes (`"A — ..."`), which `profileExperienceSchema` rejects (`min 2` role / `min 4` summary) if written unmodified into `SiteProfile`.
- **Structural Guard:** `src/server/content/__tests__/studio-v2-service.test.ts` approves a CV with short/single-char-prefix highlights and immediately re-saves the resulting profile through `updateSiteProfileAsAdmin()`.
- **Applies To:** `src/server/content/content-service.ts`, `src/lib/schemas/admin.ts`, `src/server/content/content-repository.ts`

### Exempt Studio & Admin Routes From Pre-Hydration Scroll Locks
- **Rule:** Any pre-hydration inline script setting `document.documentElement.dataset.introPending = "1"` (which locks `body { overflow: hidden }`) must skip studio/admin paths (`/dashboard`, `/admin/*`) matching `SiteShell`, and `SiteShell` must clear stale `data-intro-pending` whenever it suppresses `<IntroReveal />`.
- **Evidence:** Full App Review caught `INIT_SCRIPT` in `src/app/layout.tsx` setting `data-intro-pending="1"` on fresh-tab visits to `/dashboard` and `/admin/login` while `SiteShell` omitted `<IntroReveal />`, permanently trapping vertical scroll.
- **Structural Guard:** `src/components/admin/__tests__/admin-ui.test.tsx` executes `LAYOUT_INIT_SCRIPT` across `/dashboard`, `/admin/login`, and `/` with empty `sessionStorage` and verifies `SiteShell` cleanup on admin routes.
- **Applies To:** `src/lib/intro-gate.ts`, `src/app/layout.tsx`, `src/components/layout/site-shell.tsx`

### Guard Outbound Webhooks Against SSRF, Redirects, and Fallback Dev Secrets
- **Rule:** Enforce public `https://` validation (blocking `localhost`, `.local`, `.internal`, RFC1918, loopback, CGNAT, link-local/metadata, and private/mapped IPv6) at both Zod schema input and server-side decrypt-before-fetch (`redirect: "error"`, `AbortSignal.timeout(8000)`), and fail closed (`503 SERVER_CONFIG_ERROR`) in `resolveEncryptionSecret` whenever `NODE_ENV === "production"` and `CONVEX_SERVER_SECRET` is unset.
- **Evidence:** Full App Review Phase 2 (`P2-T3`, `P2-T4`) identified that stored/decrypted webhook URLs bypassed input-only checks if legacy/tampered and `resolveEncryptionSecret` previously fell back to a static dev string in production.
- **Structural Guard:** `src/lib/__tests__/studio-ai-and-secrets.test.ts` (SSRF corpus) and `src/server/content/__tests__/studio-v2-service.test.ts` (blocked runtime dispatch, `redirect: "error"`, `AbortSignal`, production `503`).
- **Applies To:** `src/lib/schemas/content.ts`, `src/lib/schemas/studio.ts`, `src/server/content/content-service.ts`

### Persist Brute-Force Login Lockouts Across Serverless Restarts & IP Rotation
- **Rule:** Track failed login attempts on both per-`ip:email` and per-`email:` keys, reset stale unlocked failure counts once `lockoutMs` elapses (in both Convex and in-memory limiters), keep in-memory limiters bounded via FIFO eviction when full, and persist production lockouts in Convex `loginRateLimits` guarded by `assertServerSecret(args.serverSecret)`.
- **Evidence:** Full App Review Phase 2 (`P2-T5` Option A) found in-memory-only lockouts reset across serverless cold starts and allowed attackers to rotate `X-Forwarded-For` IPs per email; end-to-end blueprint `/review` caught `LoginRateLimiter.recordFailure` retaining stale unlocked counts after `lockoutMs`.
- **Structural Guard:** `src/server/auth/__tests__/auth-service.test.ts` (stale window reset, FIFO eviction, IP rotation lockout, persistent provider flow) and `src/lib/__tests__/convex.test.ts` (`assertServerSecret` structural scan + provider wrapper tests).
- **Applies To:** `convex/schema.ts`, `convex/auth.ts`, `src/lib/convex.ts`, `src/server/auth/rate-limiter.ts`, `src/server/auth/auth-service.ts`

### Validate Relative/HTTP Media URLs & Rate-Limit Public Endpoints Before Cookie Checks
- **Rule:** Validate all media/avatar/cover URL fields through `safeMediaUrlSchema` (allowing relative `/path` except `//`, or `http(s)://`, blocking `javascript:`/`data:`) and enforce IP rate limiting (`enforceAnalyticsRateLimit`, `unsubscribeNewsletter`) before inspecting session cookies or querying the DB.
- **Evidence:** Full App Review Phase 3 (`P3-T1`) identified unvalidated string media fields, unthrottled `/api/newsletter/unsubscribe`, and `/api/analytics/track` calling `requireAdminSession` before checking IP rate limits.
- **Structural Guard:** `src/lib/schemas/__tests__/content.test.ts`, `src/app/api/content/__tests__/phase4-routes.test.ts`, and `src/app/api/content/__tests__/studio-routes.test.ts`.
- **Applies To:** `src/lib/schemas/content.ts`, `src/lib/schemas/admin.ts`, `src/server/content/content-service.ts`, `src/server/content/api-handlers.ts`, `next.config.ts`

### Never Wrap Next.js `redirect()` Inside `try/catch` & Ban `transition-[width]`
- **Rule:** In Next.js Server Components, call `redirect()` outside any `try/catch` block (because `redirect()` throws `NEXT_REDIRECT` internally), and animate progress indicators with GPU-composited `transform: scaleX(...)` rather than layout-reflowing `transition-[width]`.
- **Evidence:** Phase 3 SSR auth tests (`src/app/dashboard/__tests__/auth-guard.test.ts`) caught `AdminLoginPage` swallowing its own `redirect("/dashboard")` inside `try/catch`, and UI audit caught `CareerJourneyShowcase` animating `width`.
- **Structural Guard:** `src/app/dashboard/__tests__/auth-guard.test.ts` (`NEXT_REDIRECT` assertions) and `src/components/admin/__tests__/studio-ui.test.tsx` (banned `transition-[width]` regex across `src/components`).
- **Applies To:** `src/app/admin/login/page.tsx`, `src/app/dashboard/auth-guard.ts`, `src/components/portfolio/career-journey.tsx`

### Constant-Time Server Secret Checks, Pre-Buffered Size Guards & Storage Safety
- **Rule:** Validate server secrets in Convex isolates using pure-JS constant-time UTF-8 XOR comparison (`constantTimeEqualStrings`), pre-check multipart `file.size` before buffering `arrayBuffer()`, fail fast if `NEXT_PUBLIC_CONVEX_URL` is missing in production, and guard browser storage + `matchMedia` accesses in `try/catch` + feature checks.
- **Evidence:** Full App Review Phase 4 (`P4-T1`, `P4-T2`) eliminated timing comparison in `convex/{auth,content}.ts`, eliminated 12x duplicate session checks in `/api/admin/overview`, bounded multipart uploads before memory allocation, and prevented private-browsing `SecurityError` crashes.

### Normalize Bare-Domain HTTP URLs Without Weakening Scheme Guards
- **Rule:** Preprocess external link inputs through `normalizeHttpUrlInput` inside `safeHttpUrlSchema` (auto-prefixing valid bare domains like `linkedin.com/in/...` with `https://` while leaving non-HTTP schemes, protocol-relative paths, and invalid strings untouched) and emit a single clear validation issue via `superRefine`.
- **Evidence:** Admin profile social-link updates failed with duplicate validation messages (`Must be a valid URL; URL must start with http:// or https://`) when pasting domain URLs without `https://`.
- **Structural Guard:** `src/lib/schemas/__tests__/content.test.ts` asserts bare-domain `https://` normalization and single-issue rejection across `javascript:`, `data:`, `mailto:`, `ftp:`, `//`, `/`, handles, and whitespace strings.
- **Applies To:** `src/lib/schemas/content.ts`, `src/components/admin/admin-operations-panels.tsx`
- **Structural Guard:** `src/lib/__tests__/convex.test.ts`, `src/app/api/content/__tests__/admin-routes.test.ts`, and `src/components/admin/__tests__/admin-ui.test.tsx`.
- **Applies To:** `convex/auth.ts`, `convex/content.ts`, `src/lib/convex.ts`, `src/server/content/{api-handlers,content-repository,content-service,seed-runner}.ts`, `src/components/layout/{theme-provider,intro-reveal}.tsx`
