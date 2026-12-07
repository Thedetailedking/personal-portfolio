# Personal Portfolio Platform — Architecture

This document defines structural boundaries, data ownership, workspace/authorization rules, shared-resource contention zones, and critical invariants. Exact package notes live in `context/library-docs.md`; feature-specific designs belong in `context/blueprints/`.

---

## 1. Selected Stack

| Layer | Choice |
|---|---|
| Language | TypeScript |
| Framework | Next.js |
| UI & Styling | TailwindCSS |
| Database | Convex (`convex/schema.ts` + built-in File Storage & Search Indexes) |
| Authentication | Email & Password (`scrypt` + `httpOnly` sessions backed by Convex) |
| Hosting / Deployment | Vercel Free Tier |
| Additional Services | Resend (email), Vercel Analytics |

## 2. Architectural Style & Directory Ownership

**Style:** Feature‑sliced monorepo with serverless backend

Modular Next.js app with serverless Convex backend functions, built‑in file storage, search indexes, and server-verified admin auth.

**Preferred Module Layout (Verified Next.js 16 App Router):**
- `convex/` — Convex schema (`schema.ts`), queries, and mutations (`auth.ts`, `content.ts`) guarded by `CONVEX_SERVER_SECRET`
- `src/app/` — App Router public pages (`/`, `/about`, `/skills`, `/work`, `/insights`, `/resources`, `/training` with `/mentorship` redirect, `/contact`, `/search`, `/newsletter/unsubscribe`), `/admin/login`, `/dashboard`, `icon.svg`, `apple-icon.tsx`, `sitemap.ts`, `robots.ts`, and API route handlers (`src/app/api/**`, `src/app/api/admin/**`)
- `src/proxy.ts` — Next.js 16 network-boundary proxy (`export function proxy`, redirecting unauthenticated `/dashboard` visits to `/admin/login`)
- `src/components/` — Reusable UI primitives (`custom-select`, `confirm-dialog`, etc.), public views, and admin dashboard modules (never imports `@/server/*`)
- `src/lib/` — Validated environment config (`env.ts`), shared `HttpError` (`http-error.ts`), brand profile fallback (`site-profile.ts`), Zod schemas (`schemas/content.ts`, `schemas/admin.ts`), and provider SDK adapters (`convex.ts`, `email.ts`)
- `src/server/` — Server-side domain/auth services, rate limiting, CV extractor (`src/server/cv/`), content repositories, seed runner, and route handler logic (`src/server/auth/**`, `src/server/content/**`)
- `public/` — Static assets

> **Starting Convention (Verify Before Scaffolding):** Treat suggested folder paths, entrypoints, and config filenames as starting guidance rather than rigid literals. Before scaffolding Phase 1 or wiring a new integration, verify the current official conventions of **Next.js** (router/layout structure, config files, and SDK setup). If the official ecosystem has moved to a newer standard, adopt the current official convention and update `context/architecture.md` in the same task.

Business rules, state transitions, and authorization checks belong in domain/feature services—never primarily inside UI components or raw transport handlers.

## 3. Workspace, Identity & Authorization Model

Single admin role with email/password; all other users are unauthenticated visitors.

- Never treat hidden buttons, client-side route guards, or client role flags as security enforcement.
- Where multi-user, organization, or role-scoped data exists, scope every read and write explicitly on the server (`authenticated user_id` alone does not grant cross-tenant or cross-role access).

## 4. System Boundaries
### Frontend
- **Responsibility:** Render UI, call Next.js API routes / Server Components
- **Owns Data:** None
- **Forbidden Dependencies:** direct DB access

### Convex Backend
- **Responsibility:** Data storage, built-in file storage, search indexes, server-secret-guarded admin mutations & sessions
- **Owns Data:** all content entities, CV files, enquiries, admin sessions
- **Forbidden Dependencies:** client‑side unauthenticated admin writes

### Email Service
- **Responsibility:** Send notifications and newsletters
- **Owns Data:** subscriber list
- **Forbidden Dependencies:** frontend direct SMTP

## 5. Core Data Model & Ownership
### AdminUser & LoginRateLimit
- **Purpose:** Single administrator account (`adminUsers`, `adminSessions`) plus brute-force attempt tracking (`loginRateLimits`)
- **Key Fields:** `email`, `tokenHash`, `key` (`ip:email` & `email:`), `failures`, `lockedUntil`
- **Ownership & Access Rule:** Self‑owned; all Convex queries/mutations require `CONVEX_SERVER_SECRET` (`assertServerSecret`)

### Skill
- **Purpose:** Editable skill with preset or custom category label and sort order (dynamically grouped via `src/lib/skill-groups.ts`)
- **Key Fields:** `id`, `name`, `category` (`string`)
- **Ownership & Access Rule:** Admin owned; visible items rendered dynamically on `/` and `/about`

### Project
- **Purpose:** Portfolio item with case‑study details
- **Key Fields:** `slug`
- **Ownership & Access Rule:** Admin owned

### Insight
- **Purpose:** Article, short post, or external video entry
- **Key Fields:** `slug`
- **Ownership & Access Rule:** Admin owned

### Resource
- **Purpose:** Free tool, repo, or material with external link
- **Key Fields:** `id`
- **Ownership & Access Rule:** Admin owned

### Testimonial
- **Purpose:** Quote from person or organization
- **Key Fields:** `id`
- **Ownership & Access Rule:** Admin owned

### Enquiry
- **Purpose:** Mentorship or org contact form submission
- **Key Fields:** `id`
- **Ownership & Access Rule:** Admin owned

### NewsletterSubscriber
- **Purpose:** Email address subscribed to updates
- **Key Fields:** `email`
- **Ownership & Access Rule:** Admin owned

### CVUpload
- **Purpose:** Raw CV file awaiting admin approval
- **Key Fields:** `id`, `rawText` (private extraction cache)
- **Ownership & Access Rule:** Admin owned (never exposed via public URL)

### IntegrationSettings
- **Purpose:** AES-256-GCM encrypted Groq AI & Deepgram Voice API keys (`src/lib/secret-box.ts`) and default model
- **Key Fields:** `groqApiKeyEncrypted`, `groqKeyHint`, `groqModel`, `deepgramApiKeyEncrypted`, `deepgramKeyHint`
- **Ownership & Access Rule:** Admin owned (masked hints only returned to UI; transcription proxied via `POST /api/admin/transcribe`)

### SocialAccount & SocialPost
- **Purpose:** Connected social channels (`manual_handoff` vs encrypted `webhook_bridge`) and scheduled/dispatched copy queue
- **Key Fields:** `platform`, `handle`, `automationMode`, `status`
- **Ownership & Access Rule:** Admin owned

### AnalyticsEvent & VideoMetric
- **Purpose:** Cookie-free first-party traffic events (`page_view`, `project_view`, `insight_view`, `resource_click`) and manual external video metrics
- **Key Fields:** `eventType`, `path`, `sessionKey`, `views`, `likes`, `comments`
- **Ownership & Access Rule:** Public write-only `POST /api/analytics/track`; admin-only read & video ledger CRUD

## 6. Security & Data Integrity Invariants
### Authentication & Security Boundaries (`next.config.ts`, `src/lib/schemas/content.ts`)
- All mutating endpoints require valid admin session token (except rate-limited public forms and write-only `/api/analytics/track`)
- Uploaded CV files remain strictly private in Convex File Storage; public images use dedicated media upload routes (`safeMediaUrlSchema` rejects `javascript:`, `data:`, and `//` protocol-relative paths)
- Outbound social webhook dispatch (`dispatchSocialPostAsAdmin`) enforces public `https://` SSRF validation (`isSafePublicWebhookUrl`), `redirect: "error"`, and `AbortSignal.timeout(8000)`
- Encrypted API keys and social webhooks use AES-256-GCM (`src/lib/secret-box.ts`), fail closed in production without `CONVEX_SERVER_SECRET`, and never leave the server unmasked
- Rate limiting applied to public form endpoints, `/api/newsletter/unsubscribe`, `/api/analytics/track` (before cookie session lookups), and admin login attempts (persisted in Convex `loginRateLimits`)
- Baseline HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) enforced via `next.config.ts`

## 7. External Provider Boundaries
- **Resend** → Transactional email and newsletter delivery _(Isolated behind adapter: `src/lib/email.ts`)_
- **Vercel Analytics** → Visitor and page performance metrics _(Isolated behind adapter: `src/app/layout.tsx`)_
- **Groq AI** → CV extraction & social post drafting _(Isolated behind adapter: `src/lib/ai-cv.ts`)_
- **Deepgram Voice** → Server-side speech-to-text transcription (`nova-3`, `smart_format=true`) behind `POST /api/admin/transcribe` _(Isolated behind adapter: `src/lib/deepgram.ts`)_
- **Social Platforms** → Copy-ready manual handoff & encrypted webhook dispatch _(Isolated behind `src/server/content/content-service.ts` and `src/components/admin/social-studio-panel.tsx`)_

## 8. Shared-Resource & Parallel Contention Hotspots
When `/graph` schedules parallel tasks, two workers must **never** concurrently modify these shared resources without settling interfaces first or sequencing execution:
- src/app/**
- src/components/**
- src/lib/**
