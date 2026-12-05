# Phase 3 — Admin Dashboard & Workflows — Implementation Blueprint

### Goal & Observable Behavior
Deliver the private **Augustine Ezekiel** administration studio, full content/enquiry management workflows, private CV upload + review/approval extraction, and **Resend** email notifications on top of the verified Phase 1–2 + Convex foundation:
- **Admin Sign-In (`/admin/login`) & Server-Guarded Dashboard (`/dashboard`):**
  - Clean, mobile-first sign-in form at `/admin/login` wired to `POST /api/auth/login` with inline validation, generic `401` error display, and `429 Retry-After` lockout feedback.
  - `src/proxy.ts` lets `/admin/login` load cleanly when unauthenticated while redirecting unauthenticated `/dashboard/:path*` and `/admin` requests to `/admin/login`.
  - Server-side `requireAdminSession()` guard inside `src/app/dashboard/layout.tsx` verifies the real session token on every dashboard render (never relying on cookie presence alone) and provides a `Sign Out` control (`POST /api/auth/logout`).
- **Admin Dashboard CRUD & Enquiry Management (`/dashboard`):**
  - **Overview:** Real persisted counts across Projects, Insights, Resources, Skills, Testimonials, Enquiries (broken down by `new` / `contacted` / `completed`), and pending CV imports.
  - **Projects & Case Studies:** View all (`draft`, `published`, `archived`), create, edit all case-study fields (`problem`, `approach`, `technologies`, `implementation`, `results`, `screenshots`, `liveUrl`, `featured`, `seoTitle`, `seoDescription`), change status, and delete.
  - **Insights & Publishing:** View all (`article`, `short_post`, `video`; `draft`, `published`, `scheduled`, `archived`), create, edit, schedule future `publishedAt` or publish immediately, archive, and delete.
  - **Resources, Skills & Testimonials:** Create, edit, toggle visibility/status (`published` / `hidden` / `draft`), reorder skills (`sortOrder`), and delete.
  - **Enquiries:** Filterable inbox (`mentorship`, `organization`, `general`; `new`, `contacted`, `completed`), full message & contact inspection, status transitions (`new → contacted → completed`), and delete.
  - **Profile & Social Links:** Edit `tagline`, `availabilityLabel`, `location`, `mentorshipFeeNgn`, `aboutStory`, `highlights`, and `socialLinks` persisted in Convex (`siteProfile` singleton) with automatic fallback to `OWNER_PROFILE` (`src/lib/site-profile.ts`) so offline/unseeded mode continues working unchanged.
- **Private CV Upload, Extraction & Approval Workflow (`/dashboard` → CV Import):**
  - Admin uploads a CV (`.pdf`, `.txt`, or `.md`, max 5 MB) through an authenticated Next.js API route that validates MIME type + file signature bytes and stores the file **privately** in **Convex File Storage** (`cvUploads` table using `v.id("_storage")`).
  - Server-side deterministic extractor (`src/server/cv/cv-extractor.ts`) parses candidate skills, experience highlights, education highlights, and project drafts into a reviewable `extractedData` draft stored on `cvUploads` (`status: "pending"`).
  - Admin reviews and edits the extracted fields in the dashboard and explicitly clicks **Approve & Apply** (inserting approved skills/projects/about highlights into Convex and marking the upload `approved`) or **Reject / Delete** (deleting both the `cvUploads` row and its private `_storage` blob).
  - **Strict Privacy Rule:** Zero public CV download endpoints or signed public URLs exist anywhere in the codebase; unapproved extractions never appear on public pages.
- **Resend Email Notifications (`src/lib/email.ts`):**
  - Install `resend` (`6.42.0`, verified latest release) behind a dedicated adapter in `src/lib/email.ts`.
  - When a visitor submits `POST /api/enquiries`, after storing the record in Convex/repository, send a sanitized notification email to the configured admin inbox (`ADMIN_NOTIFICATION_EMAIL`) via Resend.
  - If `RESEND_API_KEY` / email env vars are absent locally or Resend fails transiently, log a structured warning server-side without exposing secrets or failing the visitor's saved enquiry (`201`).
- **Idempotent Convex Admin & Starter Seed Utility (`scripts/seed-convex.mjs` / `src/server/content/seed-runner.ts`):**
  - Idempotent server/CLI helper to create/verify the initial admin user (`scrypt` hash) and optionally seed starter portfolio content into live Convex without creating duplicate rows.

**Out of Scope for Phase 3 (Reserved for Phase 4):**
- Global search endpoint & UI (`searchProjects`, `searchInsights`, `searchResources`), newsletter signup/broadcasts, `sitemap.xml`, Vercel Analytics, and final production QA.

---

### Existing Context & Applicable Lessons
- **Verified Code State (Confirmed via Graphify `958 nodes` & repo inspection):**
  - Stack: Next.js `16.5.0`, React `19.3.1`, Tailwind CSS `4.3.5`, Zod `4.6.7`, `convex@1.51.1`, `lucide-react@1.87.0`, Vitest `5.1.2`.
  - Existing auth seams: `src/server/auth/auth-service.ts` (`loginAdmin`, `requireAdminSession`, `logoutAdmin`), `src/server/auth/cookies.ts`, `src/server/auth/rate-limiter.ts`, `src/app/api/auth/{login,logout,session}/route.ts`, `src/proxy.ts`.
  - Existing content seams: `convex/schema.ts` (already defines `cvUploads` table), `convex/content.ts`, `src/lib/convex.ts`, `src/lib/schemas/content.ts`, `src/server/content/content-repository.ts` (currently read + create only), `src/server/content/content-service.ts`, `src/server/content/api-handlers.ts`.
  - Confirmed UI tokens & rules: `context/ui-tokens.md` (`Visual Identity Status: Confirmed`), `context/ui-rules.md`.
- **Applicable Lessons (`context/lessons.md`):**
  - `vitest.config.ts` enforces `>= 80%` coverage (`lines`, `statements`, `functions`). Every new module (`src/lib/email.ts`, `src/server/cv/cv-extractor.ts`, `src/app/api/admin/**`, updated repository/service handlers) must ship with real behavioral tests.
  - Never place a root `src/app/loading.tsx` above `[slug]` routes (`404` regression guard).
  - Never import `@/server/*` inside `src/components/**` (enforced by `eslint.config.mjs` `no-restricted-imports`); shared schemas/types belong in `src/lib/`.
  - Every exported `queryGeneric` and `mutationGeneric` in `convex/auth.ts` and `convex/content.ts` **must** call `assertServerSecret(args.serverSecret)` (enforced by structural test in `src/lib/__tests__/convex.test.ts`).
- **New Production Dependency for Approval:**
  - `resend` (`6.42.0`, verified on npm with `Node >= 20`) — already listed in `context/library-docs.md` for Phase 3 transactional email delivery behind `src/lib/email.ts`.

---

### Data, State & Server Authorization
- **Convex Schema Additions (`convex/schema.ts`):**
  - Extend `cvUploads` with optional `fileSizeBytes: v.number()`, `extractedData: v.optional(v.string())` (JSON-serialized validated `CvExtractionDraft`), `reviewedAt: v.optional(v.string())`, and `externalId: v.string()` (keeping existing fields `storageId: v.id("_storage")`, `fileName`, `mimeType`, `status`, `uploadedAt` intact).
  - Add `siteProfile` singleton table (`externalId: v.string()`, `name`, `role`, `tagline`, `availabilityLabel`, `location`, `mentorshipFeeNgn`, `aboutStory: v.array(v.string())`, `highlights: v.array(v.object({ label: v.string(), value: v.string() }))`, `socialLinks: v.array(v.object({ label: v.string(), href: v.string() }))`, `updatedAt: v.string()`).
- **Convex Functions (`convex/auth.ts` & `convex/content.ts`):**
  - `convex/auth.ts`: Add `upsertAdminUser` mutation (guarded by `assertServerSecret`) so the local seed CLI can create/update the admin user safely without exposing an HTTP registration endpoint.
  - `convex/content.ts`: Add `assertServerSecret`-guarded `update*` and `delete*` mutations for `skills`, `projects`, `insights`, `resources`, `testimonials`, and `enquiries` (status updates & deletion), plus `getSiteProfile`, `upsertSiteProfile`, `generateCvUploadUrl` (`ctx.storage.generateUploadUrl()`), `listCvUploads`, `createCvUpload`, `updateCvUploadStatus`, and `deleteCvUpload` (which deletes both the doc and `ctx.storage.delete(doc.storageId)`).
- **Server-Side Authorization & Domain Risk Guards:**
  - **Every `/api/admin/**` route** (`GET/POST/PATCH/DELETE` across entities, `site-profile`, `cv-uploads`, `cv-uploads/[id]/approve`, `cv-uploads/[id]/reject`) calls `requireAdminSession(cookieToken)` before reading or mutating any data → unauthenticated callers receive `401 UNAUTHORIZED`.
  - **Private CV Storage Guard:** `cvUploads` mutations/queries never call `ctx.storage.getUrl(...)` and never expose `_storage` URLs in any response DTO. Uploaded file bytes are read/deleted strictly by internal server/admin flows (`POST /api/admin/cv-uploads` processes the uploaded bytes server-side in memory to run `extractCvDraft()` before pushing the private blob to Convex Storage via the short-lived upload URL).
  - **Upload MIME & Signature Check:** Server verifies both declared MIME type (`application/pdf`, `text/plain`, `text/markdown`), extension (`.pdf`, `.txt`, `.md`), size (`<= 5 MB`), and PDF `%PDF-` header bytes (or valid UTF-8 text) before storing.
  - **Email Header Injection & XSS Guard:** `src/lib/email.ts` rejects/strips `\r` and `\n` in headers/subjects/replyTo and HTML-escapes all visitor inputs (`<`, `>`, `&`, `"`, `'`) in email HTML templates.

---

### CLI-Verifiable Seams & Shared Interfaces
- `src/lib/env.ts` — Add optional `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ADMIN_NOTIFICATION_EMAIL` env parsing (`getResendEnv()` returns `null` when unconfigured so offline/test runs degrade gracefully without throwing).
- `src/lib/email.ts` — `EmailNotificationService` + `createResendEmailNotifier()` wrapping `resend@6.42.0`, `formatEnquiryEmail()` (pure HTML/text builder with escaping + CR/LF stripping), and safe error-catching `sendEnquiryNotification()`.
- `src/lib/schemas/admin.ts` — Zod schemas for entity partial updates (`projectUpdateSchema`, `insightUpdateSchema`, `resourceUpdateSchema`, `skillUpdateSchema`, `testimonialUpdateSchema`, `enquiryStatusUpdateSchema`), `siteProfileInputSchema`, `cvExtractionDraftSchema`, and `cvApproveInputSchema`.
- `src/server/cv/cv-extractor.ts` — Pure deterministic extractor `extractCvDataFromBuffer(buffer, mimeType, fileName)` returning `CvExtractionDraft` (`skills[]`, `experienceHighlights[]`, `educationHighlights[]`, `projectDrafts[]`, `rawTextPreview`, `warnings[]`) with zero network calls and `<50ms` Vitest execution.
- `src/server/content/content-repository.ts` — Extend `ContentRepository` (`InMemoryContentRepository` + `ConvexContentRepository`) with `updateSkill`, `deleteSkill`, `updateProject`, `deleteProject`, `updateInsight`, `deleteInsight`, `updateResource`, `deleteResource`, `updateTestimonial`, `deleteTestimonial`, `updateEnquiryStatus`, `deleteEnquiry`, `getSiteProfile`, `upsertSiteProfile`, `listCvUploads`, `createCvUpload`, `updateCvUpload`, `deleteCvUpload`, and `storePrivateCvFile`.
- `src/server/content/content-service.ts` — Add admin service functions (`listAll*AsAdmin`, `update*AsAdmin`, `delete*AsAdmin`, `getSiteProfilePublicOrFallback`, `updateSiteProfileAsAdmin`, `uploadAndExtractCvAsAdmin`, `approveCvUploadAsAdmin`, `rejectCvUploadAsAdmin`) and hook `submitPublicEnquiry()` to trigger `sendEnquiryNotification()` cleanly after saving.
- `src/server/content/api-handlers.ts` & `src/app/api/admin/**` — Thin Next.js App Router route handlers delegating to `api-handlers.ts`.

---

### UI Craft & States
- **Admin Login (`src/app/admin/login/page.tsx`):**
  - Centered single-column architectural card (`max-w-md`, `--bg-surface`, `--shadow-card`, hairline `--border-subtle`) matching `context/ui-tokens.md`, `16px` email/password inputs, show/hide password toggle (`44px` tap target), inline Zod/API error banner, loading state inside primary green `--accent` button, and `"Back to portfolio"` link.
- **Dashboard Shell (`src/components/admin/admin-dashboard.tsx` + `src/app/dashboard/page.tsx`):**
  - Mobile-first (`375px`+) section switcher using accessible pill tabs / custom dropdown (`CustomSelect`, zero native `<select>`) across: `Overview`, `Projects`, `Insights`, `Resources & Skills`, `Testimonials`, `Enquiries`, `CV Import`, and `Profile & Socials`.
  - Reuses existing UI primitives (`Button`, `SectionHeader`, `FilterPills`, `EmptyState`, plus a reusable themed `ConfirmDialog` replacing `window.confirm()` and `CustomSelect` replacing `<select>` per `context/ui-rules.md`).
  - **5 Required States on Every Panel:**
    - `loading`: Layout-matched shimmer skeletons (`animate-pulse` neutral `--bg-subtle` blocks) while fetching/saving.
    - `empty`: Calm `EmptyState` with primary action (e.g., `"Create first project"` or `"Upload CV"`).
    - `populated`: Clean scannable cards with `line-clamp` + `break-words`, monospaced status badges (`draft`, `published`, `scheduled`, `archived`, `new`, `contacted`, `completed`), and `>= 44px` edit/delete actions.
    - `validation / error`: Inline field-level error messages + recoverable retry banner (zero `window.alert`).
    - `disabled`: Pending mutation disables buttons cleanly with spinner while preserving button width.

---

### Observable Edge & Failure Cases
1. **Unauthenticated Access:** `GET /dashboard` without cookie redirects to `/admin/login`; `GET/POST/PATCH/DELETE /api/admin/**` with missing/expired session cookie returns `401 UNAUTHORIZED` even if `proxy.ts` is bypassed.
2. **Duplicate Slug on Update:** Editing a Project or Insight to a slug already owned by a different item returns `409 DUPLICATE_SLUG`; keeping its own slug succeeds cleanly.
3. **Malformed or Oversized CV Upload:** Uploading `.exe`, spoofed `.pdf` without `%PDF-` header, empty file, or `> 5 MB` returns `400 VALIDATION_ERROR` before storage; a scanned image-only PDF with zero extractable text stores safely with a clear warning so the admin can fill/edit fields manually or reject it.
4. **Resend Unconfigured or Returning 5xx:** Public enquiry still persists to Convex (`201 Created`) and appears in Dashboard → Enquiries; error is logged server-side without breaking visitor UX or leaking `RESEND_API_KEY`.
5. **Email Header Injection Attempt:** Visitor name or email containing `\r\nBcc: attacker@evil.com` is rejected by Zod `singleLineString` at `POST /api/enquiries` and stripped defensively inside `src/lib/email.ts`.
6. **Concurrent Edits / Seed Idempotency:** Running the Convex seed helper twice skips or updates by deterministic `externalId` / `email` without creating duplicate admin users or duplicate portfolio items.

---

### Implementation Tasks
*(Sequenced strictly across shared contention hotspots `convex/`, `src/lib/**`, `src/server/**`, `src/app/**`, and `src/components/**` so no two tasks touch the same hotspot concurrently.)*

| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| T1 | Extend Convex schema (`siteProfile`, `cvUploads` fields) & add `assertServerSecret`-guarded CRUD/CV/profile functions in `convex/auth.ts` and `convex/content.ts` | — | **Owns:** `convex/schema.ts`, `convex/auth.ts`, `convex/content.ts`<br>**Leave untouched:** `src/app/**`, `src/components/**`, `src/lib/**`, `src/server/**` | `pnpm test -- src/lib/__tests__/convex.test.ts` passes (`assertServerSecret` structural guard green on every new query/mutation) + `npx convex codegen` / `pnpm tsc --noEmit` clean |
| T2 | Install `resend@6.42.0`, extend `src/lib/env.ts` & `.env.example`, build `src/lib/email.ts` adapter, and add admin/profile/CV Zod schemas in `src/lib/schemas/admin.ts` | T1 | **Owns:** `package.json`, `pnpm-lock.yaml`, `.env.example`, `src/lib/env.ts`, `src/lib/email.ts`, `src/lib/schemas/admin.ts`, `src/lib/__tests__/email-and-admin-schemas.test.ts`<br>**Leave untouched:** `convex/**`, `src/server/**`, `src/app/**`, `src/components/**` | `pnpm test -- src/lib/__tests__/email-and-admin-schemas.test.ts src/lib/__tests__/env-and-error.test.ts` passes (HTML escaping, CR/LF strip, Resend error resilience, Zod update/CV schemas) |
| T3 | Build `src/server/cv/cv-extractor.ts`, extend `ContentRepository` + `ContentService` + `api-handlers.ts` (full CRUD, enquiry status, siteProfile, private CV workflow, Resend hook), and add idempotent seed runner `src/server/content/seed-runner.ts` + `scripts/seed-convex.mjs` | T2 | **Owns:** `src/server/cv/cv-extractor.ts`, `src/server/content/content-repository.ts`, `src/server/content/content-service.ts`, `src/server/content/api-handlers.ts`, `src/server/content/seed-runner.ts`, `scripts/seed-convex.mjs`, `src/server/cv/__tests__/cv-extractor.test.ts`, `src/server/content/__tests__/content-service.test.ts`<br>**Leave untouched:** `src/app/**`, `src/components/**` | `pnpm test -- src/server/cv/__tests__/cv-extractor.test.ts src/server/content/__tests__/content-service.test.ts` passes (auth enforcement, edit/delete, duplicate slug, private CV extraction/approval/rejection, Resend trigger) |
| T4 | Wire `/api/admin/**` route handlers, update `src/proxy.ts` for `/admin/login`, and add comprehensive route tests | T3 | **Owns:** `src/proxy.ts`, `src/app/api/admin/**`, `src/app/api/content/__tests__/admin-routes.test.ts`<br>**Leave untouched:** `src/components/**`, public pages (`src/app/page.tsx`, `about`, `work`, `insights`, `resources`, `mentorship`, `contact`) | `pnpm test -- src/app/api/content/__tests__/admin-routes.test.ts` passes (`401` on unauthenticated calls, `200/201` CRUD, CV upload/approve/reject, `proxy.ts` redirect behavior) |
| T5 | Build zero-native-control UI primitives (`CustomSelect`, `ConfirmDialog`), `/admin/login` page, `/dashboard` server layout + full admin UI (`src/components/admin/**`), and wire public pages (`layout`/`about`/`contact`/`mentorship`) to read persisted `siteProfile` with `OWNER_PROFILE` fallback | T4 | **Owns:** `src/components/ui/{custom-select,confirm-dialog}.tsx`, `src/components/admin/**`, `src/app/admin/**`, `src/app/dashboard/**`, `src/components/layout/site-shell.tsx`, `src/app/{page,about,mentorship,contact}/page.tsx`, component tests<br>**Leave untouched:** `convex/**`, `src/server/**`, `src/lib/**` | `pnpm test:coverage` passes with `>= 80%` across lines/statements/functions + `pnpm lint` passes (confirming zero `@/server/*` imports in `src/components/**`) + `pnpm tsc --noEmit` & `pnpm build` clean |
| T6 | Sync durable docs (`context/library-docs.md`, `context/architecture.md`), deploy updated Convex schema/functions if `.env.local` deploy key present, run `graphify update .`, and pass independent `/review` | T5 | **Owns:** `context/library-docs.md`, `context/architecture.md`, `context/progress-tracker.md`, `graphify-out/graph.json`, `.graph/runs/phase-3-admin-dashboard-and-workflows.md`<br>**Leave untouched:** Application logic unless fixing `/review` failure packet | Full gate: `pnpm tsc --noEmit && pnpm lint && pnpm test:coverage && pnpm build && graphify update .` |

---

### Verification Plan
1. **Static & Structural Gates:** `pnpm tsc --noEmit`, `pnpm lint` (including `no-restricted-imports` boundary rule), `pnpm test -- src/lib/__tests__/convex.test.ts` (`assertServerSecret` check).
2. **Behavioral & Coverage Suite:** `pnpm test:coverage` verifying `>= 80%` lines/statements/functions across all new email, CV extraction, repository, service, API route, and React Testing Library admin component tests.
3. **Production Build & Live Route Smoke:** `pnpm build` + live `next start` / `next dev` check confirming `/admin/login` returns `200`, unauthenticated `/dashboard` redirects to `/admin/login`, unauthenticated `/api/admin/*` returns `401`, and public `[slug]` unknown/draft routes still return true HTTP `404`.
4. **Graphify AST Sync & Feature Map:** `graphify update .` (zero-credit AST refresh) and update `.agents/skills/verify/features/README.md` when ready for milestone `/verify`.

---

### Open Decisions
None — all stack, auth, private CV storage, email provider (`resend@6.42.0`), and design-system choices are settled by `context/*` and `context/source-spec.md`. Ready for explicit user approval to execute T1–T6.
