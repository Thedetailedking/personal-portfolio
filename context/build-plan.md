# Personal Portfolio Platform — Build Plan

This file records the **intended** delivery sequence across all project milestones. Actual verified progress belongs exclusively in `context/progress-tracker.md`.

> **Important Rule:** Future phase descriptions in this file are **not** line-by-line implementation specifications. Start each phase via `/graph` (which invokes `/architect` to produce an approved blueprint in `context/blueprints/`, coordinates task execution, and runs `/review`).

> **Day-0 Graphify Bootstrap:** Because this repository starts with zero application source files, **Phase 1** must run initial zero-credit Graphify AST indexing (`graphify update .`) right after scaffolding the first source files so `graphify-out/graph.json` exists for all subsequent work.

---

## Delivery Sequence Overview

| Phase | Milestone | Prerequisites | Intended Outcome | Initial Status |
|---|---|---|---|---|
| **1** (`phase-1`) | **Project scaffolding & core config** | — | Create Next.js app with Convex backend adapter and basic auth | Planned |
| **2** (`phase-2`) | **Public pages & data models** | `phase-1` | Implement Home, About, Work, Insights, Resources, Contact UI and Convex schemas | Planned |
| **3** (`phase-3`) | **Admin dashboard & workflows** | `phase-2` | Build secure admin UI with content management, CV extraction, and email notifications | Planned |
| **4** (`phase-4`) | **Search, newsletter, SEO & deployment** | `phase-3` | Add global search, newsletter subscription, SEO metadata, Vercel Analytics, and final QA | Planned |

---

## Standard Phase Delivery Checklist

Every phase and feature must satisfy this checklist before passing `/review`:
- [ ] **Domain & Data Truthfulness:** Metrics, statuses, and responses reflect real persisted state—never synthetic placeholders or hardcoded pass values.
- [ ] **Server-Side Authorization:** Every private query and mutation enforces identity and ownership/role scope on the server.
- [ ] **Complete UI States:** Loading, empty, populated, validation, and recoverable error states work cleanly without layout shift.
- [ ] **Responsive & Accessible:** Verified across mobile and desktop viewports with keyboard navigation and semantic labels.
- [ ] **Technical & Graphify Verification:** Required commands in `context/code-standards.md` pass cleanly and `graphify update .` reflects the new code.

---

## Detailed Milestone Scope

### Phase 1 — Project scaffolding & core config (`phase-1`)
- **Goal:** Create Next.js app with Convex backend adapter and basic auth
- **Intended Deliverables:**
  - Repository init
  - pnpm install
  - Initial .env.example with Convex keys
  - Graphify zero‑credit index
- **Phase Acceptance Criteria:**
  - [ ] pnpm dev runs without errors
  - [ ] graphify-out/graph.json generated
- **Verification Gate:** pnpm test && pnpm build

### Phase 2 — Public pages & data models (`phase-2`)
- **Depends On:** `phase-1`
- **Goal:** Implement Home, About, Work, Insights, Resources, Contact UI and Convex schemas
- **Intended Deliverables:**
  - Page components
  - Convex tables & queries/mutations
  - Zod validators
  - Responsive Tailwind styling
- **Phase Acceptance Criteria:**
  - [ ] All pages render with sample data
  - [ ] CRUD APIs respond correctly
- **Verification Gate:** pnpm test && pnpm build

### Phase 3 — Admin dashboard & workflows (`phase-3`)
- **Depends On:** `phase-2`
- **Goal:** Build secure admin UI with content management, CV extraction, and email notifications
- **Intended Deliverables:**
  - Login form
  - Dashboard layout
  - Resend email integration
  - Enquiry handling
  - CV upload flow
- **Phase Acceptance Criteria:**
  - [ ] Admin login works
  - [ ] Enquiry email sent
  - [ ] CV stored privately
- **Verification Gate:** pnpm test && pnpm build

### Phase 4 — Search, newsletter, SEO & deployment (`phase-4`)
- **Depends On:** `phase-3`
- **Goal:** Add global search, newsletter subscription, SEO metadata, Vercel Analytics, and final QA
- **Intended Deliverables:**
  - Convex search index endpoint usage
  - Resend subscription flow
  - sitemap.xml generation
  - Analytics script
  - Vercel production deploy
- **Phase Acceptance Criteria:**
  - [ ] Search returns correct results
  - [ ] Newsletter signup persists
  - [ ] SEO tags present
  - [ ] Analytics data appears in Vercel dashboard
- **Verification Gate:** pnpm test && pnpm build
