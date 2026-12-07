# Full App Review Remediation — Phased Implementation Blueprint

### Goal & Observable Behavior
Resolve all **31 findings** identified in the Full App Review across **4 sequential severity phases** (Critical → Major → Moderate → Minor), verifying each phase independently with CLI checks (`pnpm tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`) and fresh `/review` before moving to the next phase:

1. **Phase 1 — Critical (1 item):** Eliminate the fresh-session vertical scroll lock when visiting `/dashboard` or `/admin/login` directly.
2. **Phase 2 — Major (5 items):** Fix Career Journey comma-separated tool editing, Newsletter subscriber immediate UI removal after delete, social webhook SSRF/HTTPS/timeout protections, fail-closed production secret encryption, and login rate-limiter hardening.
3. **Phase 3 — Moderate (12 items):** Harden media URL schemas, public unsubscribe/analytics rate limits, and HTTP security headers; remove hardcoded training fee copy, fix `CareerJourneyShowcase` transform physics, restore `>= 44px` tap targets, add missing empty states, and upgrade `CustomSelect`; add SSR auth/redirect tests and sync stale InsForge skill docs + drifted `context/` docs.
4. **Phase 4 — Minor (13 items):** Polish backend upload/auth/secret edge cases, harden client storage/focus/label/animation accessibility, and clean up unused devDependencies, dead exports, and duplicated test stubs.

---

### Existing Context & Applicable Lessons
- **Architecture & Boundaries:** [context/architecture.md](file:///C:/Users/USER/Documents/personal-portfolio/context/architecture.md) — strict `Convex → src/lib/ → src/server/ → src/components/ → src/app/` layering; zero `@/server/*` imports in UI components; all Convex queries/mutations guarded by `assertServerSecret(args.serverSecret)`.
- **Code Standards:** [context/code-standards.md](file:///C:/Users/USER/Documents/personal-portfolio/context/code-standards.md) — Zod validation at every boundary, `HttpError` for API errors, ≥80% Vitest coverage (`lines`, `statements`, `functions`), zero narration comments / `TODO` stubs.
- **UI Craft:** [context/ui-tokens.md](file:///C:/Users/USER/Documents/personal-portfolio/context/ui-tokens.md), [context/ui-rules.md](file:///C:/Users/USER/Documents/personal-portfolio/context/ui-rules.md) — zero native controls, `>= 44px` touch targets, GPU-composited motion (`transform`/`opacity` only, `< 300ms`, zero `transition-all`), dual-theme contrast, and calm empty/error states.
- **Applicable Lessons ([context/lessons.md](file:///C:/Users/USER/Documents/personal-portfolio/context/lessons.md)):**
  - Never add a root `src/app/loading.tsx` above `[slug]` routes.
  - Authenticate before parsing JSON/multipart bodies; unauthenticated `/api/admin/**` tests assert strict `401`.
  - Keep `src/components/admin/__tests__/studio-ui.test.tsx` structural scans green (and expand them to catch newly fixed defects permanently).

---

### Data, State & Server Authorization
- **Auth & Rate Limiting (Phase 2 — `T2.5`):**
  - Enforce both per-`IP:email` and per-`email` failure tracking (5 failures / 15 min window) with bounded FIFO eviction in `src/server/auth/rate-limiter.ts`.
  - **Recommended (Pending Open Decision #1):** Add a lightweight `loginRateLimits` table in `convex/schema.ts` + `convex/auth.ts` (guarded by `assertServerSecret`) so lockouts persist reliably across Vercel serverless cold starts and multiple instances.
- **Server-Side Security Invariants (Phases 2–4):**
  - `resolveEncryptionSecret` fails closed (`HttpError(503)`) when `NODE_ENV === "production"` and `CONVEX_SERVER_SECRET` is unset (`T2.4`).
  - `safePublicWebhookUrlSchema` + runtime host/IP guard blocks `http://`, loopback, RFC1918, link-local (`169.254.0.0/16`), and metadata IPs, disables redirects (`redirect: "error"`), and caps outbound webhook calls at `8000ms` (`T2.3`).
  - `optionalSafeMediaUrlSchema` restricts `coverImage`, `screenshots`, `thumbnailUrl`, `previewImage`, `avatarUrl`, and `portraitUrl` to `http(s)://` URLs or safe relative `/...` paths (`T3.1`).
  - `handleTrackAnalyticsEvent` applies `analyticsRateLimiter` before querying Convex for an admin session cookie (`T3.1`).
  - `handleAdminListOverview` verifies `requireAdminSession` once per request instead of 12 times in parallel (`T4.1`).

---

### CLI-Verifiable Seams & Shared Interfaces
- **Phase 1:** Pure route check in `INIT_SCRIPT` (`src/app/layout.tsx`) + defensive cleanup in `SiteShell` (`src/components/layout/site-shell.tsx`), verified via Vitest DOM/script assertions.
- **Phase 2:**
  - `assertSafePublicWebhookUrl(url)` pure validator + `dispatchSocialPostAsAdmin` tests (blocked private IP, blocked `http://`, timeout handling).
  - `resolveEncryptionSecret` production fail-closed test.
  - `RateLimiter` FIFO eviction + per-email lockout tests (`src/server/auth/__tests__/auth-service.test.ts`).
  - `SiteSettingsPanel` Career Journey tools input typing test + `AdminNewsletterPanel` post-delete state refresh test (`src/components/admin/__tests__/studio-ui.test.tsx`).
- **Phase 3:**
  - `optionalSafeMediaUrlSchema` rejection tests (`javascript:`, `data:`, `//evil.com`), `/api/newsletter/unsubscribe` rate-limit test, `/api/analytics/track` forged-cookie rate-limit ordering test.
  - `requireDashboardAdminOrRedirect` + `/mentorship` & `/admin` redirect unit tests (`src/app/dashboard/__tests__/auth-guard.test.ts`).
  - Structural scan asserting zero `insforge` references in `.agents/skills/**` and `.claude/skills/**`.
- **Phase 4:**
  - `file.size` pre-check before `arrayBuffer()`, single session check in `handleAdminListOverview`, constant-time `assertServerSecret` helper, and production missing-Convex fail-fast test.

---

### UI Craft & States
- **Scroll Unlock (`T1.1`):** Fresh visits to `/admin/login` and `/dashboard` never set `data-intro-pending="1"`, keeping vertical scroll unlocked immediately.
- **Admin Editing & Refresh (`T2.1`, `T2.2`):** Career Journey tools input preserves raw user keystrokes (`HTML5, CSS3`) until Save; Newsletter delete immediately removes the row without manual refresh.
- **Public & Admin Polish (`T3.2`, `T4.2`):**
  - `/contact?tab=training` and `/training` format `profile.mentorshipFeeNgn` dynamically.
  - `CareerJourneyShowcase` progress bar uses `origin-left transition-transform duration-200` + `transform: scaleX(...)`.
  - `ThemeToggle` (`h-11 w-11`) and `HomePage` inline links (`min-h-11`) meet the `>= 44px` touch-target floor.
  - `HomePage` omits orphaned headers / renders calm empty states when collections are empty; `ResourcesAdminPanel`, `SkillsAdminPanel`, and `TestimonialsAdminPanel` render `<EmptyState>`.
  - `CustomSelect` forwards `aria-label`, uses `.popover-enter`, and adapts cleanly on narrow mobile viewports.
  - `ThemeProvider` and `IntroReveal` guard storage calls in `try/catch`; admin form `<label>`s associate via `htmlFor`/`id`; `EnquiryForm` keeps `focus-visible:ring-2`; `AdminDashboard` shows an inline Retry button if overview loading fails; `ConfirmDialog` uses semantic destructive tokens; mobile sheets/dialogs use `.sheet-enter` / `.popover-enter`.

---

### Observable Edge & Failure Cases
- Direct navigation to `/dashboard` or `/admin/login` in an incognito browser with `sessionStorage` empty → page scrolls freely.
- Typing `"React, TypeScript, "` in Career Journey tools → commas and trailing spaces remain editable until Save.
- Submitting `http://127.0.0.1:8080/hook` or `http://169.254.169.254/latest/meta-data/` as a webhook URL → rejected with `400`.
- Saving API keys in `NODE_ENV=production` with `CONVEX_SERVER_SECRET` unset → fails closed with `503` instead of using a dev fallback key.
- Forging `portfolio_admin_session=invalid` 65 times against `POST /api/analytics/track` → throttled by rate limiter before hitting Convex.
- Opening the site in a sandboxed webview where `localStorage` throws `SecurityError` → no uncaught client exception.

---

### Implementation Tasks (Phased by Severity)

> **Contention Sequencing Rule:** Tasks touching `src/app/**`, `src/components/**`, or `src/lib/**` run sequentially within each phase so no two workers edit shared files concurrently.

#### Phase 1 — Critical Fix (1 item)
| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| **P1-T1** | Fix fresh-session scroll lock on `/admin/*` and `/dashboard/*` | — | Owns: `src/app/layout.tsx`, `src/components/layout/site-shell.tsx`, regression test in `src/components/admin/__tests__/admin-ui.test.tsx` / Leave untouched: `convex/**`, `src/server/**` | Unit test verifies `INIT_SCRIPT` skips `introPending` on `/admin/login` & `/dashboard` and sets it on `/`; `SiteShell` clears `introPending` on studio/admin routes; `pnpm tsc --noEmit && pnpm lint && pnpm test && pnpm build` |

#### Phase 2 — Major Fixes (5 items)
| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| **P2-T1** | Fix Career Journey `Tools (comma-separated)` input state | P1-T1 | Owns: `src/components/admin/admin-operations-panels.tsx`, test in `src/components/admin/__tests__/studio-ui.test.tsx` / Leave untouched: `src/server/**`, `convex/**` | RTL test types `"HTML5, CSS3, Next.js"` character-by-character and verifies the full string stays intact and saves as `["HTML5", "CSS3", "Next.js"]` |
| **P2-T2** | Sync `AdminNewsletterPanel` subscriber list immediately after delete | P2-T1 | Owns: `src/components/admin/admin-newsletter-panel.tsx`, `src/components/admin/admin-dashboard.tsx`, test in `src/components/portfolio/__tests__/phase4-ui.test.tsx` / Leave untouched: `src/server/**` | RTL test confirms deleting a subscriber removes the row immediately without clicking Refresh |
| **P2-T3** | Add SSRF, HTTPS-only, redirect-block & timeout guards to social webhook dispatch | P1-T1 | Owns: `src/lib/schemas/content.ts`, `src/lib/schemas/studio.ts`, `src/server/content/content-service.ts`, test in `src/server/content/__tests__/studio-v2-service.test.ts` / Leave untouched: `src/components/**` | Tests confirm `http://`, `127.0.0.1`, `169.254.169.254`, and private RFC1918 URLs are rejected (`400`) and fetch uses `redirect: "error"` + timeout |
| **P2-T4** | Fail closed in `resolveEncryptionSecret` when `NODE_ENV === "production"` and secret is missing | P2-T3 | Owns: `src/server/content/content-service.ts`, test in `src/lib/__tests__/studio-ai-and-secrets.test.ts` / Leave untouched: `src/components/**` | Test confirms production mode without `CONVEX_SERVER_SECRET` throws `HttpError(503)` instead of encrypting with dev fallback |
| **P2-T5** | Harden login rate limiter (FIFO eviction, per-email + per-IP limits, and optional Convex persistence per Open Decision #1) | P1-T1 | Owns: `src/server/auth/rate-limiter.ts`, `src/server/auth/auth-service.ts`, (optional `convex/schema.ts`, `convex/auth.ts`, `src/server/auth/auth-repository.ts`), `src/server/auth/__tests__/auth-service.test.ts` / Leave untouched: `src/components/**` | Tests verify 5 failures across rotating IPs lock out the target email (`429`), and `maxTrackedKeys` evicts oldest entries cleanly |

#### Phase 3 — Moderate Fixes (12 items)
| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| **P3-T1** | Security & API hardening: safe media URL schemas, rate-limit `/api/newsletter/unsubscribe`, rate-limit `/api/analytics/track` before session lookup, and add HTTP security headers in `next.config.ts` | P2-T5 | Owns: `src/lib/schemas/content.ts`, `src/lib/schemas/admin.ts`, `src/server/content/api-handlers.ts`, `src/server/content/content-service.ts`, `next.config.ts`, route/schema tests / Leave untouched: `src/components/**` | Tests reject `javascript:`/`data:`/`//` media URLs, return `429` on unsubscribe flood, throttle forged-cookie analytics requests before auth lookup, and verify `next.config.ts` headers |
| **P3-T2** | UI craft fixes: dynamic training fee (`mentorshipFeeNgn`), `scaleX` progress bar in `CareerJourneyShowcase`, `>= 44px` tap targets in `ThemeToggle` & `HomePage`, empty states on `HomePage` & 3 admin panels, and `CustomSelect` `aria-label` + `.popover-enter` + mobile positioning | P2-T2 | Owns: `src/app/contact/page.tsx`, `src/components/portfolio/contact-tabs.tsx`, `src/app/training/page.tsx`, `src/components/portfolio/career-journey.tsx`, `src/components/layout/theme-toggle.tsx`, `src/app/page.tsx`, `src/components/admin/admin-content-panels.tsx`, `src/components/ui/custom-select.tsx`, `src/components/admin/content-planner-panel.tsx`, UI tests / Leave untouched: `src/server/**` | RTL tests verify dynamic training fee rendering, `CustomSelect` accessible name, empty states on `Resources`/`Skills`/`Testimonials`, and updated structural scan passes |
| **P3-T3** | Add SSR auth guard & redirect tests; sync stale InsForge skill docs & drifted `context/` docs (including populating `context/ui-registry.md`) | P3-T1, P3-T2 | Owns: `src/app/dashboard/__tests__/auth-guard.test.ts`, `.agents/skills/{architect,review,verify}/**`, `.claude/skills/{architect,review,verify}/**`, `context/architecture.md`, `context/library-docs.md`, `context/project-overview.md`, `context/ui-registry.md` / Leave untouched: runtime `src/` code | New auth-guard & redirect tests pass; zero `insforge` hits in `.agents/skills/**` & `.claude/skills/**`; `pnpm test` passes |

#### Phase 4 — Minor Polish & Code Hygiene (13 items)
| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| **P4-T1** | Backend & perf polish: pre-check `file.size` before `arrayBuffer()`, single session check in `handleAdminListOverview`, constant-time `assertServerSecret`, fail-fast missing `NEXT_PUBLIC_CONVEX_URL` in prod, move `makeFunctionReference` out of `seed-runner.ts` | P3-T1 | Owns: `src/server/content/api-handlers.ts`, `src/server/content/content-service.ts`, `src/server/content/content-repository.ts`, `src/server/content/seed-runner.ts`, `src/lib/convex.ts`, `convex/auth.ts`, `convex/content.ts`, backend tests / Leave untouched: `src/components/**` | Tests confirm oversized upload rejected before buffering, overview validates session once, constant-time compare passes `convex.test.ts`, prod missing-Convex throws `503` |
| **P4-T2** | UI resilience & a11y polish: `try/catch` storage guards (`ThemeProvider`, `IntroReveal`), `<label htmlFor>` links in admin forms, `focus-visible:ring-2` on `EnquiryForm`, `.sheet-enter`/`.popover-enter` animations, `AdminDashboard` error retry button, semantic destructive tokens in `ConfirmDialog`, `/about` `+N more` link, stable keys, fine-pointer hover gating | P3-T2 | Owns: `src/app/globals.css`, `src/components/layout/{theme-provider,intro-reveal,site-shell}.tsx`, `src/components/ui/{confirm-dialog,enquiry-form,search-dialog,custom-datetime-picker,category-picker}.tsx`, `src/components/admin/{admin-dashboard,admin-newsletter-panel,admin-content-panels,admin-operations-panels,analytics-studio-panel}.tsx`, `src/app/{about,training,insights/[slug]}/page.tsx` / Leave untouched: `src/server/**` | RTL tests verify `AdminDashboard` retry button on load error, `ThemeProvider` survives `SecurityError` on storage, and `pnpm lint && pnpm test && pnpm build` pass |
| **P4-T3** | Dead code & dependency cleanup: remove unused `@testing-library/jest-dom` & `@vitejs/plugin-react`, remove dead `SkeletonCard` export, extract shared `createAdminAuthStub()` test helper | P4-T1, P4-T2 | Owns: `package.json`, `pnpm-lock.yaml`, `src/components/ui/empty-state.tsx`, `src/server/auth/__tests__/test-auth-stub.ts`, 7 test files using `createAdminAuthStub` / Leave untouched: production business logic | `pnpm install --frozen-lockfile` (updated lockfile), `pnpm tsc --noEmit && pnpm lint && pnpm test:coverage && pnpm build`, `graphify update .` |

---

### Verification Plan
After **each phase** (Phases 1, 2, 3, and 4):
1. `pnpm tsc --noEmit`
2. `pnpm lint`
3. `pnpm test` (and `pnpm test:coverage` at the end of Phase 4 to confirm ≥80% across lines/statements/functions)
4. `pnpm build`
5. `graphify update .` (zero-credit AST sync)
6. Independent read-only `/review` of the phase diff + Compounding Trust Ratchet entry in `context/lessons.md` for each real bug class fixed.
7. If Phase 2 (`P2-T5`) or Phase 4 (`P4-T1`) updates `convex/`, deploy with `pnpm exec convex dev --once`.

---

### Open Decisions
1. **Phase 2 (`P2-T5`) — Login Rate Limiter Persistence:**
   - **Option A (Recommended):** Persist login failure lockouts in a small `loginRateLimits` Convex table (in addition to FIFO eviction and per-email + per-IP keying) so the 5-attempt lockout holds reliably across Vercel serverless cold starts and multiple instances. *(Requires deploying one backwards-compatible Convex table via `pnpm exec convex dev --once`.)*
   - **Option B:** Keep the rate limiter in-memory only (still adding FIFO eviction + per-email keying, with zero Convex schema changes, accepting that cold starts reset counters).
