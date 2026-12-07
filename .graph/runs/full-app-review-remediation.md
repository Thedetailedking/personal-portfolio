# Run State — Full App Review Remediation

**Blueprint:** `context/blueprints/full-app-review-remediation.md`
**Branch:** `main`
**Rate Limiter Choice (Open Decision #1):** Option A — Persist login lockouts in Convex `loginRateLimits` table (Phase 2 `P2-T5`)
**Started:** 2026-12-07T01:24:00+01:00

## Task Status

### Phase 1 — Critical Fix
| ID | Description | Status | Notes |
|---|---|---|---|
| P1-T1 | Fix fresh-session scroll lock on `/admin/*` and `/dashboard/*` (`src/app/layout.tsx`, `src/components/layout/site-shell.tsx`, `src/lib/intro-gate.ts`, regression test in `src/components/admin/__tests__/admin-ui.test.tsx`) | `verified` | Independent Phase 1 `/review` **PASS** (`21` files / `96` tests, `tsc`, `lint`, `next build` `36/36`, `graphify update .` `1,851` nodes) |

### Phase 2 — Major Fixes (Approved & Verified)
| ID | Description | Status | Notes |
|---|---|---|---|
| P2-T1 | Fix Career Journey comma-separated `Tools` input state | `verified` | Raw `toolsText` string while typing + split on save (`studio-ui.test.tsx`) |
| P2-T2 | Sync `AdminNewsletterPanel` subscriber list immediately after delete | `verified` | `refreshVersion` prop incremented on confirmed delete (`phase4-ui.test.tsx`) |
| P2-T3 | Add SSRF, HTTPS-only, redirect-block & timeout guards to social webhook dispatch | `verified` | `isSafePublicWebhookUrl` at schema + decrypt dispatch (`redirect: "error"`, `8s` timeout) |
| P2-T4 | Fail closed in `resolveEncryptionSecret` when `NODE_ENV === "production"` | `verified` | Throws `HttpError(503, "SERVER_CONFIG_ERROR", ...)` without `CONVEX_SERVER_SECRET` |
| P2-T5 | Harden login rate limiter with FIFO eviction, per-email lockout & Convex `loginRateLimits` table (Option A) | `verified` | Deployed `loginRateLimits.by_key` via `convex dev --once`; FIFO + email rotation + persistence tested |

### Phase 3 — Moderate Fixes (Approved & Verified)
| ID | Description | Status | Notes |
|---|---|---|---|
| P3-T1 | Media URL schemas, unsubscribe/analytics rate limits, HTTP security headers | `verified` | `safeMediaUrlSchema`, `/api/newsletter/unsubscribe` & `/api/analytics/track` pre-auth throttling, `next.config.ts` headers |
| P3-T2 | UI craft fixes (dynamic training fee, `scaleX` progress bar, `44px` tap targets, empty states, `CustomSelect` a11y/mobile) | `verified` | Dynamic `mentorshipFeeNgn`, `scaleX` bar, `h-11` toggles/chips, Home & 3 Admin `<EmptyState>` blocks, `CustomSelect` `.popover-enter` + `ariaLabel` |
| P3-T3 | SSR auth guard & redirect tests; sync stale InsForge skill docs & drifted `context/` docs | `verified` | Fixed swallowed `redirect()` bug in `AdminLoginPage`, `auth-guard.test.ts`, zero `insforge` hits across synced skills, populated `context/ui-registry.md` |

### Phase 4 — Minor Polish & Code Hygiene (Approved & Verified)
| ID | Description | Status | Notes |
|---|---|---|---|
| P4-T1 | Backend & perf polish (upload size pre-check, single overview auth check, constant-time compare, prod Convex URL check, repo ref cleanup) | `verified` | `readBoundedUploadBytes`, `getAdminOverviewAsAdmin`, `constantTimeEqualStrings` deployed to Convex, prod `503` check, `upsertAdminUserInConvex` moved to `src/lib/convex.ts` |
| P4-T2 | UI resilience & a11y polish (`try/catch` storage, `<label htmlFor>`, focus rings, animations, error retry, semantic tokens) | `verified` | Storage + `matchMedia` guards, `htmlFor` across admin forms, `focus-visible:ring-2`, `.sheet-enter`/`.popover-enter`, `AdminDashboard` Retry button, `var(--status-danger)`, `/about` `+N more` link, fine-pointer hover gating |
| P4-T3 | Dead code & dependency cleanup (`@testing-library/jest-dom`, `@vitejs/plugin-react`, `SkeletonCard`, shared `createAdminAuthStub`) | `verified` | Removed 2 unused packages (`pnpm-lock.yaml` updated), removed `SkeletonCard`, extracted shared `test-auth-stub.ts` across 7 tests |
