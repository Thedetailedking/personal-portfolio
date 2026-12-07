# Admin Edit Modals, Mobile Responsiveness & Home Page Sliders — Implementation Blueprint

### Goal & Observable Behavior
1. **In-Viewport Admin Edit/Create Modals (No Scroll-to-Top Loss):**
   - Build a reusable `AdminEditorModal` (`src/components/admin/admin-editor-modal.tsx`) used across **Projects**, **Insights**, **Resources**, **Skills**, and **Testimonials** in `/dashboard`.
   - Clicking **Edit** (or **New ...**) on any card opens a centered modal right over the current scroll position with a sticky title bar (`Edit Project`, `New Resource`, etc.), scrollable form body (`max-h-[85dvh] overflow-y-auto`), and explicit **Cancel / Save / Close (`X`)** controls.
   - **Strict Outside-Click Protection:** Clicking outside the modal backdrop does **not** close the modal (preventing accidental loss of unsaved edits); it closes only when the user clicks **Save** (after persisting), **Cancel**, or the **Close (`X`)** button.
2. **Full Admin Mobile Responsiveness Audit (`375px`):**
   - Fix CSS Grid `min-w-0` / `overflow-hidden` expansion bugs across **Insights**, **Resources**, **Projects**, **Skills**, **Testimonials**, and secondary admin panels (`admin-content-panels.tsx`, `admin-operations-panels.tsx`, `admin-newsletter-panel.tsx`, `social-studio-panel.tsx`, `analytics-studio-panel.tsx`, `site-settings-panel.tsx`).
   - Ensure long URLs, titles, and action rows (`↑`, `↓`, `Edit`, `Delete`) wrap or stack cleanly inside `375px` viewports with zero horizontal overflow.
3. **Home Page Sliders for Featured Projects & Free Resources (`/`):**
   - Upgrade Home page **Featured Projects (`01 / Work`)** and **Free Resources (`05 / Resources`)** to use clean showcase sliders (`FeaturedProjectsShowcase` and `ResourcesShowcase`) matching `TestimonialsShowcase` whenever more than 3 items are published/featured:
     - Shows 3 cards at a time on desktop (clean horizontal stack/cards on mobile) with accessible `←` / `→` arrows, page dots, and item counter (`1–3 of 6`).
     - Optionally supports gentle auto-advance (paused on hover, focus, or touch, and disabled under `prefers-reduced-motion`) if selected by the user.

---

### Existing Context & Applicable Lessons
- **Verified Code State:**
  - `src/components/admin/admin-content-panels.tsx`: Currently renders create/edit `<form>` inline at the top of each panel (`{creating || editingId ? <form ...> : null}`), forcing users to scroll up after clicking Edit on lower cards. Also uses `<div className="grid gap-3">` without `min-w-0` on the grid or cards, causing long titles/URLs to stretch cards past `375px` on mobile.
  - `src/components/portfolio/testimonials-showcase.tsx`: Proven 3-per-page accessible slider pattern with `ChevronLeft` / `ChevronRight`, `role="tablist"` dots, and `>= 44px` tap targets.
  - `src/app/page.tsx`: Currently hard-slices `projects.slice(0, 3)` and `resources.slice(0, 3)`.
- **Owning Context:** `context/ui-rules.md`, `context/ui-tokens.md`, `context/ui-registry.md`, `context/code-standards.md`, `context/lessons.md`.

---

### Data, State & Server Authorization
- No database or Convex schema changes required; all existing `/api/admin/**` routes and `requireAdminSession()` guards remain unchanged.
- `AdminEditorModal` locks background body scroll cleanly while open (restoring on unmount) and never swallows save errors.

---

### CLI-Verifiable Seams & Shared Interfaces
- `src/components/admin/admin-editor-modal.tsx`: Pure accessible dialog (`role="dialog"`, `aria-modal="true"`, backdrop click intentionally ignored, explicit Close button). Tested in `src/components/admin/__tests__/admin-ui.test.tsx`.
- `src/components/portfolio/home-showcases.tsx`: Reusable `FeaturedProjectsShowcase` and `ResourcesShowcase` components tested in `src/components/portfolio/__tests__/phase4-ui.test.tsx` (next/prev pagination, >3 items slider visibility, `<= 3` clean static grid).
- Structural responsiveness assertion in `src/components/admin/__tests__/studio-ui.test.tsx` ensuring admin list containers enforce `min-w-0`.

---

### UI Craft & States
- **AdminEditorModal:**
  - `fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-[2px]`
  - Mobile: full-width bottom-anchored sheet (`max-h-[92dvh] rounded-t-2xl`), Desktop: centered dialog (`max-w-2xl max-h-[88dvh] rounded-[var(--radius-card)]`).
  - Backdrop `onClick` is a no-op (never dismisses unsaved work).
  - Sticky header with title + `44×44px` `X` button; scrollable body (`overscroll-contain`).
- **Admin Mobile Cards (`375px`):**
  - Every list grid uses `grid min-w-0 gap-3`; every card uses `card-surface flex min-w-0 w-full flex-col justify-between gap-3 overflow-hidden rounded-[var(--radius-card)] p-4 sm:flex-row sm:items-center`.
  - Long titles use `break-words` (not rigid single-line overflow); URLs use `break-all`.
  - Action button groups wrap cleanly (`flex flex-wrap items-center gap-1.5`) so buttons never clip off the right edge.

---

### Implementation Tasks
| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|----|---------------|------------|-------------------------------|-----------------------|
| T1 | Reusable `AdminEditorModal` + wire into Projects, Insights, Resources, Skills & Testimonials panels | — | Owns: `src/components/admin/admin-editor-modal.tsx`, `src/components/admin/admin-content-panels.tsx` / Leave untouched: `src/components/portfolio/**` | Vitest verifies modal opens in-place, ignores backdrop click, and closes on Cancel/X |
| T2 | Full Admin Mobile Responsiveness Audit (`375px`) across all Studio panels | T1 | Owns: `src/components/admin/{admin-content-panels,admin-operations-panels,admin-newsletter-panel,content-planner-panel,social-studio-panel,analytics-studio-panel,site-settings-panel,admin-dashboard}.tsx` | Structural test + `pnpm tsc --noEmit` + `pnpm lint` |
| T3 | Home Page `FeaturedProjectsShowcase` & `ResourcesShowcase` sliders (`src/components/portfolio/home-showcases.tsx` + `src/app/page.tsx`) | — | Owns: `src/components/portfolio/home-showcases.tsx`, `src/app/page.tsx` / Leave untouched: `src/components/admin/**` | Vitest verifies pagination controls when `> 3` items and static grid when `<= 3` |
| T4 | Full Verification (`tsc`, `lint`, `test`, `build`, `graphify update .`), update `context/progress-tracker.md`, commit & push | T1, T2, T3 | Owns: verification + `context/progress-tracker.md` | All 4 CLI checks green + clean git push |

---

### Open Decisions
1. **Home Page Work & Resources Slider Style:**
   - **Option A (Recommended):** Use the clean **manual slider** (`←` / `→` arrows + page dots, showing 3 cards at a time, just like your Testimonials slider) whenever you have more than 3 featured projects or more than 3 resources—with **no auto-moving marquee** so visitors can read and tap cards comfortably without them drifting away.
   - **Option B:** Manual slider (`←` / `→` + dots) **plus** gentle auto-advance every 6 seconds that automatically pauses whenever a visitor hovers, focuses, or touches a card (and respects reduced-motion settings).
   - **Option C:** Keep Featured Projects fixed at 3 static cards, and only make Free Resources a slider.
