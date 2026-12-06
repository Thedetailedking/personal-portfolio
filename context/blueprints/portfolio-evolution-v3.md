# Portfolio & Studio Evolution v3 — Implementation Blueprint

### Goal & Observable Behavior
Deliver eight cohesive upgrades across the **Personal Portfolio Platform** public site and Creator Studio dashboard:
1. **Content Planner Overhaul (`ContentPlannerPanel` & `AdminDashboard`):** Uniform mobile/desktop action buttons (`Edit`, `Preview`, `Publish Live`/`View Live`, `Schedule`, `Draft Socials`, `Delete`), an accessible in-viewport **Preview Modal / Sheet** (eliminating scroll-to-top hunting), inline `ConfirmDialog` deletion, and direct **Edit** handoff that opens the exact Project or Insight editor immediately.
2. **Scoped Front-Page Skills + Dedicated `/skills` Page:** Cap each skill category card on `/` at **6** concise skills (`+N more` badge) and add an **`All Skills →`** CTA opening a new `/skills` route showcasing all visible grouped skills with category filtering (`SegmentedTabs`).
3. **Testimonials Slider (`> 3` items):** Automatically paginate/slide published testimonials when more than `3` exist (`1` per view on mobile or `3` per slide on desktop with `44px` controls, swipe/click navigation, and indicator dots), while retaining a clean 3-column grid when `<= 3`.
4. **Experience & Education Fields + CV Sync + Front-Page & About Display:** Add structured `experienceEntries` and `educationEntries` to `SiteProfile` (optional Convex/Zod arrays), populate them optionally during `approveCvUploadAsAdmin`, edit them in **Profile & Bio**, and display them cleanly on `/` and `/about`.
5. **Interactive Animated Career Journey (`/about` & Profile Editor):** Add `careerJourney` stage data to `SiteProfile` (pre-seeded cleanly with customizable starter milestones from `2020 · Web Foundations` through `Design & UI/UX`, `Marketing`, `Workflow Automation`, `AI Engineering`, and `Product Delivery`) and render a lightweight, CSS-driven, `prefers-reduced-motion`-safe **`CareerJourneyShowcase`** interactive visual stage on `/about`.
6. **Project Card Visual Mode (`Image` vs. Animated `Code Preview` vs. `Minimal`):** Add optional `visualMode` (`auto` | `image` | `code_preview` | `none`) and `visualPreset` (`pipeline_flow` | `eval_matrix` | `automation_grid` | `product_ui`) to `Project` so cards on `/` and `/work` can render screenshots, animated code/system diagrams (`ProjectVisualStage`), or crisp text-only layout.
7. **Terminology Shift ("Mentorship" → "1-on-1 Personal Training"):** Update all public and Studio visible copy to outcome-focused **"1-on-1 Personal Training"** / **"Training"** (*"result-based 1-on-1 training tailored to your target"*), serve `/training` as the primary page, and permanently redirect `/mentorship` → `/training` while keeping internal DB keys (`type: "mentorship"`, `mentorshipFeeNgn`) backwards-compatible.
8. **Branded `AE` Favicon:** Add Next.js App Router vector `src/app/icon.svg` and Apple touch icon `src/app/apple-icon.tsx` matching the `#15803d` emerald `AE` monogram.

---

### Existing Context & Applicable Lessons
- **Architecture & Boundaries:** Follows `context/architecture.md` (Convex -> `src/lib/` -> `src/server/` -> `src/components/` -> `src/app/`, zero `@/server/*` imports inside UI components).
- **UI & Motion Craft:** Follows `context/ui-tokens.md` and `context/ui-rules.md` (`44px` minimum interactive controls, `transition-[transform,opacity]` with `--ease-out-expo`, zero `transition-all`, zero native `<select>`/`confirm()`, `min-w-0` + `w-fit max-w-full` overflow guards, light/dark dual-theme token fidelity).
- **Compounding Lessons (`context/lessons.md`):**
  - Partial update Zod schemas omit `.default(...)` so PATCH edits never clobber `status`, `featured`, or `visualMode`.
  - Keep every Convex query/mutation guarded by `assertServerSecret(args.serverSecret)` (`src/lib/__tests__/convex.test.ts` verified).
  - Verify Next.js 16 conventions against `node_modules/next/dist/docs/` (`app-icons.md` confirmed `src/app/icon.svg` + `src/app/apple-icon.tsx`, `export const dynamic = "force-dynamic"`).

---

### Data, State & Server Authorization
1. **`convex/schema.ts` & `convex/content.ts` (`v.optional(...)` backwards-compatible extensions):**
   - On `projects`: add optional `visualMode` (`"auto" | "none" | "image" | "code_preview"`) and `visualPreset` (`"pipeline_flow" | "eval_matrix" | "automation_grid" | "product_ui"`).
   - On `siteProfile`: add optional `experienceEntries`, `educationEntries`, and `careerJourney` object arrays. Zero destructive changes to existing documents.
   - Keep existing `mentorshipFeeNgn`, `mentorshipIncludes`, `mentorshipSteps`, and `enquiries.type: "mentorship"` field names intact in Convex so live records require zero migration.
2. **Zod Schemas (`src/lib/schemas/content.ts`, `src/lib/schemas/admin.ts`):**
   - Export `projectVisualModeSchema`, `projectVisualPresetSchema`, `profileExperienceSchema`, `profileEducationSchema`, `careerJourneyStageSchema`.
   - Extend `cvApproveInputSchema` with optional `experienceEntries` and `educationEntries` (plus backwards-compatible fallback parsing in `approveCvUploadAsAdmin`).
   - All writes continue invoking `requireAdminSession(accessToken, deps)` first before validation or Convex calls.

---

### CLI-Verifiable Seams & Shared Interfaces
- **`src/lib/skill-groups.ts`:**
  - Add `/skills` and `/training` route labels in `formatRouteDisplay()`.
  - Add pure helper `summarizeSkillGroups(groups, previewLimit = 6)` returning capped preview skills + overflow count for `/` while `/skills` renders all items.
- **`src/server/content/content-service.ts`:**
  - Seed default customizable `experienceEntries`, `educationEntries`, and `careerJourney` in `getDefaultSiteProfile()` and `approveCvUploadAsAdmin()`.
  - Ensure `updateProjectAsAdmin` & `updateSiteProfileAsAdmin` persist optional new fields cleanly across both `InMemoryContentRepository` and `ConvexContentRepository`.
- **Route Compatibility:**
  - `src/app/training/page.tsx` renders the customizable 1-on-1 Personal Training & Organizational Engagements experience.
  - `src/app/mentorship/page.tsx` executes `redirect("/training")` cleanly (`src/app/sitemap.ts` lists `/skills` and `/training`).

---

### UI Craft & States
- **`ContentPlannerPanel` (`src/components/admin/content-planner-panel.tsx`):**
  - Renders **Preview** inside a viewport-centered modal / mobile sheet (`fixed inset-0 z-50 flex items-center justify-center ... max-h-[82dvh] overflow-y-auto`, Escape key & backdrop close) with direct `Edit`, `Publish Live`/`View Live`, and `Draft Socials` actions.
  - Standardizes each row's actions into a clean **uniform grid (`grid-cols-2 sm:flex sm:flex-wrap gap-2`)** supporting **`Edit`**, **`Preview`**, **`Publish Live` / `View Live`**, **`Schedule`**, **`Draft Socials`**, and **`Delete`** (`onAskDelete`).
- **`AdminDashboard` + `ProjectsAdminPanel` + `InsightsAdminPanel`:**
  - Tracks `editingTarget: { section: "projects" | "insights"; id: string } | null` so clicking `Edit` inside Content Planner jumps straight into that panel with the target item's edit form opened and populated immediately.
- **Public Showcase Primitives (`src/components/portfolio/`):**
  - `TestimonialsShowcase`: static 3-col grid when `<= 3`, accessible `Prev`/`Next` + page dots slider when `> 3`.
  - `CareerJourneyShowcase`: interactive stage tabs (`44px`), animated emerald progress track, and synchronized live CSS/SVG schematic card respecting `prefers-reduced-motion`.
  - `ProjectVisualStage`: shared visual renderer for `/` and `/work` supporting screenshot (`image`), animated code/system preview (`code_preview` with 4 themed presets), or minimal text (`none`).
- **`SiteSettingsPanel` & `ProfileAdminPanel`:**
  - Add Experience, Education, and Career Journey editors with add/edit/remove and `VoiceDictationButton`, plus update Admin labels from "Mentorship" to "1-on-1 Training".
- **Favicon (`src/app/icon.svg`, `src/app/apple-icon.tsx`):**
  - Crisp emerald (`#15803d`) rounded vector square with white `AE` monogram.

---

### Observable Edge & Failure Cases
- **Empty Experience / Education / Journey in Convex:** `getPublicSiteProfile()` merges clean defaults when older Convex `siteProfile` records omit new optional arrays so live pages never render blank sections.
- **Long CV strings or long titles in Content Planner:** `min-w-0`, `break-words`, and modal scroll (`overflow-y-auto`) prevent 375px horizontal overflow.
- **Projects without `coverImage`:** `visualMode: "auto"` defaults cleanly to no visual box (`"none"`), while `visualMode: "code_preview"` renders animated system diagram even without uploading an image.
- **Zero-downtime URLs:** Old `/mentorship` links redirect to `/training`; `/api/enquiries` continues accepting `"mentorship"` for existing callers.
- **Animation Accessibility:** All animations honor `@media (prefers-reduced-motion: reduce)` and use pure GPU-friendly `transform`/`opacity` CSS.

---

### Implementation Tasks
| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| T1 | Schema, Convex & Repository Extensions (`convex/schema.ts`, `convex/content.ts`, `src/lib/schemas/{content,admin}.ts`, `src/lib/skill-groups.ts`, `src/server/content/content-repository.ts`) | — | Owns schema/Convex/repo structs; leaves UI & routes untouched | `pnpm vitest run src/lib/__tests__/convex.test.ts` + schema tests pass with `assertServerSecret` guard intact |
| T2 | Domain Services & Seed/CV Sync (`src/server/content/content-service.ts`, `src/server/content/seed-data.ts`, `src/lib/site-profile.ts`, `src/lib/email.ts`) | T1 | Owns defaults, `approveCvUploadAsAdmin` experience/education sync, training labels, service tests; leaves components untouched | Service & route tests verify partial PATCH preservation, CV experience/education sync, and skill preview cap |
| T3 | Shared Portfolio Visual Components & Icons (`src/components/portfolio/{testimonials-showcase,career-journey,project-visual-stage}.tsx`, `src/app/{icon.svg,apple-icon.tsx}`) | T1 | Owns standalone public UI components & app icons; leaves Admin & page routes untouched | UI unit tests verify slider >3 pagination, journey stage switching, visual presets, and zero forbidden tokens |
| T4 | Admin Studio Updates (`content-planner-panel.tsx`, `admin-content-panels.tsx`, `admin-operations-panels.tsx`, `admin-dashboard.tsx`) | T2, T3 | Owns uniform planner buttons, modal Preview, Edit handoff (`initialEditId`), Delete confirmation, Visual Mode selector, Experience/Education/Journey editors; leaves public routes untouched | `studio-ui.test.tsx` & `admin-ui.test.tsx` verify Content Planner edit/delete/modal preview, Profile Experience/Education edit, and zero `min-h-8`/`min-h-9`/`min-h-10` |
| T5 | Public Routes & Copy Re-alignment (`src/app/{page,about/page,skills/page,training/page,mentorship/page,contact/page,work/page,sitemap}.tsx`, `src/components/layout/site-shell.tsx`, `src/components/portfolio/{work-gallery,contact-tabs}.tsx`, `src/components/ui/enquiry-form.tsx`) | T2, T3 | Owns public pages, `/skills`, `/training` + `/mentorship` redirect, and `"1-on-1 Personal Training"` terminology | Full `pnpm tsc --noEmit`, `pnpm lint`, `pnpm test:coverage` (`>=80%`), and `pnpm build` succeed |
| T6 | Convex Deploy, Context Docs, Graphify & Final Independent `/review` (`context/{project-overview,architecture,progress-tracker,lessons}.md`, `.graph/runs/portfolio-evolution-v3.md`) | T4, T5 | Owns doc sync, `convex dev --once`, `graphify update .`, smoke checks & independent `/review` | `convex dev --once` green, all routes verified HTTP 200/307/404, `graphify update .` clean, `/review` **PASS** |

---

### Verification Plan
- `pnpm exec convex dev --once` (deploy optional schema extensions cleanly to `third-capybara-505`)
- `pnpm tsc --noEmit`
- `pnpm lint`
- `pnpm test:coverage` (`>= 80%` threshold across lines/statements/functions)
- `pnpm build` (verify Next.js App Router compilation across `/`, `/about`, `/skills`, `/training`, `/mentorship`, `/work`, `/insights`, `/resources`, `/contact`, `/dashboard`)
- `graphify update .`
- Live `next start` smoke check + independent fresh-context `/review`

---

### Open Decisions
1. **Nav Tab Label for Training:** I recommend keeping the top navbar / mobile bottom drawer tab label concise as **`Training`** (or **`1-on-1`**) while using **`1-on-1 Personal Training`** on page headings, cards, and descriptions so the navigation rail stays balanced and clean on mobile. Please confirm if `"Training"` works or if you prefer `"1-on-1 Training"`.
2. **Exact Personal Details Later:** I will ship clean editable starter defaults for your **Career Journey stages** (starting from `2020 · Web Foundations` -> `UI/UX Design` -> `Marketing` -> `Automation` -> `AI Engineering` -> `Product Delivery`), **Experience**, **Education**, and **Result-Based 1-on-1 Training** items so the UI works immediately and you can refine every word in Studio whenever ready.
