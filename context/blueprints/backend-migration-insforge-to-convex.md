# Backend Migration — InsForge to Convex — Implementation Blueprint

### Goal & Observable Behavior
Replace **InsForge** completely with **Convex** (`convex@1.51.1`) as the backend database, built-in file storage, search, and server-backed admin session store—while preserving 100% of Phase 1 and Phase 2 public pages, UI craft, and security invariants:
- **Complete InsForge Removal:** Uninstall `@insforge/sdk`, delete `insforge/` (`insforge/schema.sql`), delete `src/lib/insforge.ts` and `src/lib/__tests__/insforge.test.ts`, remove `InsforgeContentRepository`, and remove all `INSFORGE_*` environment variables.
- **Native Convex Backend Setup:**
  - Install `convex` (`^1.51.1`).
  - Create `convex/schema.ts` with typed tables (`adminUsers`, `adminSessions`, `skills`, `projects`, `insights`, `resources`, `testimonials`, `enquiries`, `cvUploads`) plus indexes and native Convex `searchIndex` definitions ready for Phase 4 global search.
  - Create `convex/auth.ts` and `convex/content.ts` containing Convex queries and mutations, with all admin writes and private reads guarded by a server-only `CONVEX_SERVER_SECRET` check inside Convex.
- **Project-Owned Convex Adapter & Repository:**
  - Create `src/lib/convex.ts` isolating `ConvexHttpClient` (instantiated fresh per request to prevent cross-request token/state bleeding) and implementing `AuthProvider` (`signInWithPassword`, `getSessionUser`, `signOut`) using Node's `crypto.scrypt` password hashing + timing-safe verification + hashed session tokens.
  - Update `src/lib/env.ts` and `.env.example` for `NEXT_PUBLIC_CONVEX_URL`, `CONVEX_SERVER_SECRET`, and `CONVEX_DEPLOY_KEY` (optional for CLI deploys).
  - Replace `InsforgeContentRepository` with `ConvexContentRepository` in `src/server/content/content-repository.ts`, keeping `InMemoryContentRepository` as the deterministic offline fallback when `NEXT_PUBLIC_CONVEX_URL` is not configured.
- **Durable Context Sync:** Update `context/architecture.md`, `context/library-docs.md`, `context/project-overview.md`, `context/build-plan.md`, and add a newer user-decision note in `context/source-spec.md` recording the switch from InsForge to Convex.

**Out of Scope for This Migration:**
- Live Convex deployment push, GitHub push, and Vercel import (will happen right after migration once Augustine provides the Convex deploy key / GitHub repo URL).
- Phase 3 Admin Dashboard UI & Resend email integration (stays cleanly sequenced for Phase 3 after Convex is connected).

---

### Existing Context & Applicable Lessons
- **Authority:** User explicitly instructed switching from InsForge (hit 2-project free-tier limit) to **Convex** (Authority Level 1 in `AGENTS.md`).
- **Verified Code State (Confirmed via Graphify `876 nodes`):**
  - All Phase 2 public pages and API routes talk ONLY to `src/server/content/content-service.ts` and `src/server/auth/auth-service.ts` — ZERO pages or UI components import InsForge directly.
  - Because our adapter boundary held, **no UI components or public page routes need changes**.
- **Applicable Lessons (`context/lessons.md`):**
  - `vitest.config.ts` mechanically enforces `>= 80%` coverage (`lines`, `statements`, `functions`). New `src/lib/convex.ts` and `src/lib/env.ts` tests must maintain ≥80% coverage.
  - `eslint.config.mjs` blocks `@/server/*` imports inside `src/components/**`.

---

### Data, State & Server Authorization
- **Convex Schema (`convex/schema.ts`):**
  - `adminUsers`: `email` (indexed `by_email`), `passwordHash`, `createdAt`.
  - `adminSessions`: `tokenHash` (indexed `by_token_hash`), `adminUserId`, `expiresAt`, `createdAt`.
  - `skills`: `name`, `category`, `sortOrder`, `isVisible`.
  - `projects`: `slug` (indexed `by_slug`), `title`, `summary`, `category`, `coverImage?`, `problem`, `approach`, `technologies`, `implementation`, `results`, `screenshots`, `liveUrl?`, `featured`, `status`, `publishedAt?`, `seoTitle?`, `seoDescription?`, plus `searchIndex("search_projects", { searchField: "title", filterFields: ["status", "category"] })`.
  - `insights`: `slug` (indexed `by_slug`), `type`, `title`, `summary`, `body?`, `externalUrl?`, `thumbnailUrl?`, `platform?`, `tags`, `status`, `publishedAt?`, plus `searchIndex("search_insights", { searchField: "title", filterFields: ["status", "type"] })`.
  - `resources`: `title`, `description`, `category`, `type`, `previewImage?`, `accessUrl`, `instructions?`, `status`, plus `searchIndex("search_resources", { searchField: "title", filterFields: ["status", "type"] })`.
  - `testimonials`: `authorName`, `role`, `organization`, `quote`, `avatarUrl?`, `status`.
  - `enquiries`: `type`, `fullName`, `email`, `organizationName?`, `roleOrGoal?`, `message`, `status`, `createdAt`.
  - `cvUploads`: `storageId` (`v.id("_storage")`), `fileName`, `mimeType`, `status` (`pending` | `approved` | `rejected`), `uploadedAt` (private storage only — never served publicly).
- **Server-Side Security Invariants:**
  - **Admin Mutation Guard inside Convex:** Because Convex functions can be called from a public `NEXT_PUBLIC_CONVEX_URL`, every admin-only Convex query/mutation (`listEnquiries`, `createProject`, `createInsight`, `createResource`, `createSkill`, `createTestimonial`, `getAdminByEmail`, `createSession`, `getSessionByTokenHash`, `deleteSession`) verifies `serverSecret === process.env.CONVEX_SERVER_SECRET` inside the Convex backend! Public clients without the server secret are rejected even if they bypass Next.js.
  - **Password & Token Security:** Admin passwords hashed with `crypto.scrypt` + random 16-byte salt and verified with `crypto.timingSafeEqual`. Session cookies hold a random 32-byte token whose SHA-256 hash is stored in `adminSessions` (raw tokens are never stored in the database).
  - **5-Failure Lockout & Draft Isolation:** Preserved unchanged in `src/server/auth/auth-service.ts` and `src/server/content/content-service.ts`.

---

### CLI-Verifiable Seams & Shared Interfaces
- `src/lib/env.ts` — `parseEnv(rawEnv)` and `requireConvexEnv(rawEnv)` validating `NEXT_PUBLIC_CONVEX_URL` (must be `http(s)` URL) and `CONVEX_SERVER_SECRET` (server-only, never `NEXT_PUBLIC_`).
- `src/lib/convex.ts` —
  - `createConvexHttpClient()` (fresh `ConvexHttpClient` per request).
  - `hashPassword(password)` / `verifyPassword(password, storedHash)` / `hashSessionToken(token)` (pure, deterministic CLI-testable crypto helpers).
  - `createConvexAuthProvider()` implementing `AuthProvider` (`signInWithPassword`, `getSessionUser`, `signOut`) using `makeFunctionReference` so TypeScript builds cleanly even before `npx convex dev` generates `convex/_generated/*`!
- `src/server/content/content-repository.ts` — `ConvexContentRepository` + `InMemoryContentRepository`, with `getDefaultContentRepository()` choosing Convex when `NEXT_PUBLIC_CONVEX_URL` is configured.

---

### UI Craft & States
No UI changes needed — all 7 public pages, mobile-first navigation, green Light/Dark theme, and Augustine Ezekiel's intro reveal remain intact and automatically gain Convex backing through `ContentRepository`.

---

### Observable Edge & Failure Cases
1. **Malformed `NEXT_PUBLIC_CONVEX_URL`:** `parseEnv` rejects immediately with `HttpError(500, "ENV_INVALID")`.
2. **Missing `NEXT_PUBLIC_CONVEX_URL` or `CONVEX_SERVER_SECRET` on live Convex call:** Throws clear `HttpError(503, "CONVEX_NOT_CONFIGURED")` with copy-paste setup hint.
3. **Offline local development without Convex keys:** Public pages and tests fall back cleanly to `InMemoryContentRepository` without crashing.
4. **Wrong admin password or tampered session token:** `verifyPassword` uses `timingSafeEqual` and rejects cleanly; `LoginRateLimiter` still locks after 5 failures.
5. **Direct unauthenticated call to Convex admin mutations:** Rejected inside Convex when `serverSecret` does not match `CONVEX_SERVER_SECRET`.

---

### Implementation Tasks
| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| **T1** | **Swap packages & remove InsForge artifacts**<br>Uninstall `@insforge/sdk`, install `convex`, delete `insforge/`, `src/lib/insforge.ts`, `src/lib/__tests__/insforge.test.ts`, update `.env.example` & `eslint.config.mjs` (ignore `convex/_generated/**`). | — | **Owns:** `package.json`, `pnpm-lock.yaml`, `.env.example`, `eslint.config.mjs`, deleting `insforge/` & `src/lib/insforge.ts`<br>**Leave untouched:** `src/components/**`, `src/app/**` | `pnpm install` exits 0; `insforge/` directory no longer exists; `@insforge/sdk` absent from `package.json` |
| **T2** | **Author Convex schema & backend functions**<br>Create `convex/schema.ts`, `convex/auth.ts`, `convex/content.ts` with typed validators, indexes, search indexes, and `CONVEX_SERVER_SECRET` admin guards. | T1 | **Owns:** `convex/**`<br>**Leave untouched:** `src/**` | `pnpm tsc --noEmit` passes cleanly on `convex/**` |
| **T3** | **Build Convex env config, adapter, crypto helpers & repository**<br>Update `src/lib/env.ts`, create `src/lib/convex.ts` (`AuthProvider` + `scrypt` hashing + `ConvexHttpClient`), update `src/server/auth/auth-service.ts` import, replace `InsforgeContentRepository` with `ConvexContentRepository` in `src/server/content/content-repository.ts`, and update tests (`env-and-error.test.ts`, `convex.test.ts`, `content-service.test.ts`, `auth-service.test.ts`, `auth-routes.test.ts`, `content-routes.test.ts`). | T2 | **Owns:** `src/lib/env.ts`, `src/lib/convex.ts`, `src/lib/__tests__/**`, `src/server/auth/**`, `src/server/content/**`, `src/app/api/**/__tests__/**`<br>**Leave untouched:** `src/components/**`, `src/app/**/page.tsx` | `pnpm test:coverage` passes ≥80% threshold; `pnpm tsc --noEmit`, `pnpm lint`, and `pnpm build` exit 0 |
| **T4** | **Sync durable context docs & Graphify AST index**<br>Update `context/architecture.md`, `context/library-docs.md`, `context/project-overview.md`, `context/build-plan.md`, and `context/source-spec.md` (append newer Convex decision override), then run `graphify update .`. | T3 | **Owns:** `context/*.md`, `graphify-out/`<br>**Leave untouched:** `src/**`, `convex/**` | Zero stale `InsForge` setup references in active architecture/library docs; `graphify update .` succeeds; `pnpm test:coverage && pnpm lint && pnpm tsc --noEmit && pnpm build` all exit 0 |

---

### Verification Plan
1. `pnpm tsc --noEmit` — zero TypeScript errors across `src/` and `convex/`
2. `pnpm lint` — zero ESLint warnings or errors
3. `pnpm test:coverage` — all tests pass with `≥80%` lines/statements/functions coverage
4. `pnpm build` — Next.js 16.5.0 production build succeeds cleanly
5. `graphify update .` — zero-credit AST index reflects Convex modules and zero InsForge modules
6. Independent `/review` in fresh subagent context

---

### Open Decisions
- **Approval Gate:** Reply **"Approve"** to run the full InsForge → Convex migration now. Once it's verified, I'll walk you step by step through connecting your **Convex project**, pushing to **GitHub**, and linking **Vercel**!
