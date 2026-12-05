# Phase 1 — Project Scaffolding & Core Config — Implementation Blueprint

### Goal & Observable Behavior
Stand up the foundational **Personal Portfolio Platform** Next.js 16 + TypeScript application with:
- A clean Git repository (`git init`) and strict `.gitignore` protecting secrets and local caches.
- A verified `pnpm` dependency setup (`next@16`, `react@19`, `tailwindcss@4`, `@insforge/sdk`, `zod@4`, `vitest`, `@testing-library/react`, ESLint).
- Validated environment configuration (`.env.example` + `src/lib/env.ts`) so missing or malformed InsForge credentials fail clearly instead of silently breaking.
- A project-owned InsForge SDK adapter (`src/lib/insforge.ts`) isolating raw SDK initialization from the rest of the app.
- A secure, CLI-verifiable **basic admin authentication foundation**:
  - Email + password login (`POST /api/auth/login`) with Zod input validation, generic error messages on invalid credentials (no account enumeration), and server-side rate limiting that locks out after **5 failed attempts**.
  - Logout (`POST /api/auth/logout`) clearing the `httpOnly` admin session cookie.
  - Session inspection (`GET /api/auth/session`) and a reusable server-side guard (`requireAdminSession`) that enforces valid admin authentication on every future write endpoint.
  - Next.js 16 network-boundary guard (`src/proxy.ts`) redirecting unauthenticated visits to `/dashboard` / `/admin` while keeping real security enforcement on the server.
- A minimal working App Router shell (`src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`) so `pnpm dev` and `pnpm build` succeed cleanly.
- Day-0 zero-credit Graphify AST indexing (`graphify update .`) generating `graphify-out/graph.json`.

**Out of Scope for Phase 1:**
- Full public portfolio pages (Home, About, Work, Insights, Resources, Mentorship, Contact) and InsForge content schemas → **Phase 2** (which will also run the one-time Visual Identity confirmation check before building visible UI screens).
- Full Admin Dashboard UI, CV upload/extraction, and Resend emails → **Phase 3**.
- Global search, newsletter, SEO sitemap, and Vercel Analytics deployment → **Phase 4**.

---

### Existing Context & Applicable Lessons
- **Verified Code State (Day 0):** Workspace contains only `AGENTS.md`, `CLAUDE.md`, `START-HERE.md`, `memory.md`, `.gitignore`, `context/*`, `.agents/skills/*`, `.claude/skills/*`, and `.graph/`. Zero application source files exist and `.git` has not been initialized yet.
- **Owning Context Pointers:**
  - Product rules & auth workflow: `context/project-overview.md` (Workflow #4, Section 5).
  - Stack boundaries & hotspots: `context/architecture.md` (Sections 1, 2, 3, 6, 8).
  - Milestone scope: `context/build-plan.md` (Phase 1).
  - Coding, error handling & test standards: `context/code-standards.md`.
  - Package policy: `context/library-docs.md`.
  - Lessons: `context/lessons.md` (empty on Day 0).
- **Verified Live Ecosystem Conventions (Checked Against npm & Next.js 16 Docs):**
  - `next` `16.5.0` + `react` / `react-dom` `19.3.1`: Next.js 16 replaces `middleware.ts` with **`src/proxy.ts`** exporting `proxy(request: NextRequest)`.
  - `tailwindcss` `4.3.5`: Uses CSS-first `@import "tailwindcss";` with `@tailwindcss/postcss`.
  - `@insforge/sdk` `1.5.2`: Official InsForge SDK (exact exported methods and SSR helpers will be verified against installed `node_modules/@insforge/sdk` types during T2).
  - `zod` `4.6.7`, `vitest` `5.1.2`.
  - Task T7 will update `context/architecture.md` and `context/library-docs.md` to record these verified conventions so docs never drift.

---

### Data, State & Server Authorization
- **Entities (Phase 1):**
  - `AdminUser` (managed in InsForge Auth — single admin account, email & password; public visitors have no accounts).
  - `AdminSession` (verified server-side via `httpOnly`, `SameSite=Lax`, `Secure`-in-production cookie containing the session token validated against InsForge).
- **Server-Side Authorization & Domain Risk Guards:**
  - **Authentication (Brute-Force Guard):** `src/server/auth/rate-limiter.ts` tracks failed login attempts by client key (IP + normalized email) and locks further attempts for a cooldown window (default 15 minutes) after **5 consecutive failures**, returning HTTP `429 Too Many Requests` with a `Retry-After` header.
  - **Authorization (Server Enforcement):** `requireAdminSession(request)` in `src/server/auth/auth-service.ts` verifies the session token with the InsForge auth adapter on the server and throws `HttpError(401)` when missing, expired, or invalid. Hidden UI or `proxy.ts` redirects are convenience only — never the sole security boundary.
  - **Error Safety:** Invalid email/password always returns a generic `"Invalid email or password"` message (`401`) so attackers cannot probe whether an admin email exists.
- **Migrations:** No custom database tables are created in Phase 1 (content schemas belong to Phase 2).

---

### CLI-Verifiable Seams & Shared Interfaces
All core logic is decoupled from Next.js HTTP/UI wrappers so Vitest can verify behavior directly in `<2s`:
- `src/lib/env.ts` — `parseEnv(rawEnv)` using Zod; validates `NEXT_PUBLIC_INSFORGE_URL`, `NEXT_PUBLIC_INSFORGE_ANON_KEY`, and server-only `INSFORGE_API_KEY` (with safe helper so build/test environments without live credentials fail only when a live InsForge call is attempted, while malformed URLs fail immediately).
- `src/lib/http-error.ts` — `HttpError` class (`status`, `code`, `message`, optional `headers`) + `toErrorResponse(error)` helper producing consistent JSON error payloads without leaking stack traces.
- `src/lib/insforge.ts` — Project-owned adapter exposing `createInsforgeClient()` and `createInsforgeAdminClient()` plus a clean `AuthProvider` interface (`signInWithPassword`, `getSessionUser`, `signOut`) so domain auth logic can be tested deterministically with a real in-memory `AuthProvider` implementation and wired to InsForge in production.
- `src/server/auth/rate-limiter.ts` — Pure/injectable `LoginRateLimiter` (`maxFailures = 5`, `lockoutMs = 15 * 60 * 1000`, injectable clock for deterministic CLI tests).
- `src/server/auth/auth-service.ts` —
  - `loginSchema` (Zod validation for email + password)
  - `loginAdmin({ email, password, clientKey }, deps)` → validates input, checks rate limiter, calls `AuthProvider.signInWithPassword`, resets failures on success or records failure on rejection.
  - `requireAdminSession(token, deps)` → verifies session token via `AuthProvider.getSessionUser`, throws `HttpError(401)` if invalid.
  - `logoutAdmin(token, deps)` → invalidates session via `AuthProvider.signOut`.
- **API Route Contracts (`src/app/api/auth/*`):**
  - `POST /api/auth/login` → validates JSON body, runs `loginAdmin`, sets `httpOnly` session cookie, returns `{ authenticated: true, user: { id, email } }`.
  - `POST /api/auth/logout` → runs `logoutAdmin`, clears session cookie, returns `{ authenticated: false }`.
  - `GET /api/auth/session` → checks cookie via `requireAdminSession`, returns `{ authenticated: true, user }` or `{ authenticated: false, user: null }` (never leaks token).

---

### UI Craft & States
Phase 1 is a **scaffold & core config milestone** (full UI pages start in Phase 2).
- `src/app/layout.tsx` & `src/app/globals.css`: Loads Tailwind v4 and sets up clean base typography (`Inter`, `JetBrains Mono`) and neutral slate canvas defaults matching `context/ui-tokens.md`.
- `src/app/page.tsx`: Minimal placeholder status shell confirming the Next.js 16 app boots cleanly, with semantic landmarks (`<main>`, `<h1>`).
- **Note for Phase 2:** Before drafting the Phase 2 blueprint, `/architect` will prompt once to confirm starter visual defaults or run `/design-system` with your inspiration links/colors.

---

### Observable Edge & Failure Cases
1. **Missing or invalid `.env` values:** `parseEnv` rejects malformed URLs (`not-a-url`) with clear field-level Zod errors; `.env.example` documents every required variable without real secrets.
2. **Invalid login credentials:** Returns `401` with generic `"Invalid email or password"` (never reveals whether email exists).
3. **Brute-force login attempts (5+ failures):** 5th consecutive failure locks the client key; 6th attempt immediately returns `429 Too Many Requests` with `Retry-After` even if the password is now correct, until the cooldown expires.
4. **Malformed JSON or missing fields on `/api/auth/login`:** Returns `400 Bad Request` with structured Zod validation errors.
5. **Unauthenticated call to `requireAdminSession` or expired/tampered cookie:** Throws `HttpError(401)` and never grants access.
6. **Unauthenticated navigation to `/dashboard`:** `src/proxy.ts` redirects cleanly to `/login` (or root until `/login` UI lands in Phase 3) without crashing.

---

### Implementation Tasks
Tasks touching shared contention hotspots (`src/app/**`, `src/lib/**`) are strictly sequenced so no two tasks edit the same zone concurrently.

| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| **T1** | **Init Git repo & scaffold Next.js 16 + pnpm workspace**<br>Create `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example`, update `.gitignore` for Next.js/Node artifacts, run `git init` and `pnpm install`. | — | **Owns:** root config files, `.gitignore`, `.env.example`, `pnpm-lock.yaml`<br>**Leave untouched:** `context/*`, `.agents/*`, `.graph/*` | `git status` succeeds; `pnpm install` exits 0; `pnpm tsc --noEmit` and `pnpm test -- --passWithNoTests` exit 0 |
| **T2** | **Core env validation, HttpError & InsForge SDK adapter**<br>Verify installed `@insforge/sdk` types in `node_modules/@insforge/sdk`, then create `src/lib/env.ts`, `src/lib/http-error.ts`, `src/lib/insforge.ts`, and unit tests `src/lib/__tests__/env-and-error.test.ts`. | T1 | **Owns:** `src/lib/**`<br>**Leave untouched:** `src/app/**`, `src/server/**` | `pnpm test src/lib/__tests__/env-and-error.test.ts` passes (validates env parsing, malformed URL rejection, HttpError JSON serialization); `pnpm tsc --noEmit` passes |
| **T3** | **Admin auth domain service & 5-failure rate limiter**<br>Create `src/server/auth/rate-limiter.ts`, `src/server/auth/auth-service.ts`, `src/server/auth/cookies.ts`, and unit tests `src/server/auth/__tests__/auth-service.test.ts`. | T2 | **Owns:** `src/server/auth/**`<br>**Leave untouched:** `src/app/**`, `src/lib/**` | `pnpm test src/server/auth/__tests__/auth-service.test.ts` passes: valid login succeeds, invalid password returns generic 401, 5 failures trigger 429 lockout, lockout resets after cooldown, `requireAdminSession` rejects missing/invalid tokens |
| **T4** | **Auth API routes, Next.js 16 `src/proxy.ts`, & minimal App Router shell**<br>Create `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/session/route.ts`, `src/proxy.ts`, and route handler tests `src/app/api/auth/__tests__/auth-routes.test.ts`. | T3 | **Owns:** `src/app/**`, `src/proxy.ts`<br>**Leave untouched:** `src/lib/**`, `src/server/**` | `pnpm test` passes with ≥80% coverage on tested modules; `pnpm lint`, `pnpm tsc --noEmit`, and `pnpm build` all pass cleanly |
| **T5** | **Dev server smoke check, Day-0 Graphify AST index & context sync**<br>Verify `pnpm dev` starts cleanly and serves HTTP 200 on `/`, run `graphify update .` to generate `graphify-out/graph.json`, and update `context/architecture.md` & `context/library-docs.md` with verified Next.js 16 (`src/proxy.ts`) and package versions. | T4 | **Owns:** `graphify-out/`, `context/architecture.md`, `context/library-docs.md`<br>**Leave untouched:** `src/**` (unless fixing a verified build/smoke issue) | `pnpm dev` responds HTTP 200 on `/`; `graphify-out/graph.json` exists and `graphify query "admin authentication"` returns nodes; `pnpm test && pnpm build` pass |

---

### Verification Plan
Run all exact verification commands from `context/code-standards.md` before `/review`:
1. `pnpm tsc --noEmit` — zero TypeScript errors
2. `pnpm lint` — zero ESLint warnings or errors
3. `pnpm test` — all Vitest unit and route-handler tests pass (≥80% coverage on Phase 1 modules)
4. `pnpm build` — production Next.js 16 build succeeds cleanly
5. `pnpm dev` — local dev server boots and serves `/` with HTTP 200
6. `graphify update .` + `graphify query "admin authentication"` — confirms `graphify-out/graph.json` is generated and queryable at $0 token cost

---

### Open Decisions
- **InsForge Project Credentials (`.env.local`):** You do **not** need live InsForge keys right this second to approve or build Phase 1 — we will create a `.env.example` template and test all auth logic deterministically offline. Once Phase 1 is built, I will give you exact copy-paste steps to plug your InsForge URL and keys into `.env.local` when you are ready to connect your live InsForge project.
- **Approval Gate:** Please reply **"Approve"** (or let me know if you'd like any changes) to kick off Phase 1 implementation!
