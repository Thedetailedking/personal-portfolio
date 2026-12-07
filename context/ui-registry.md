# Personal Portfolio Platform — UI Registry

> **Living Ledger — Starts Empty on Day 0 (Managed Exclusively by `/imprint`)**
>
> Living record of reusable UI patterns that have **actually been implemented, reviewed, and approved** in **Personal Portfolio Platform**.
> Keep unbuilt or speculative component ideas out of this file.

---

## How to Use
1. Check whether an active pattern below already solves your UI need before creating a new shared component.
2. Reuse or extend existing registered patterns rather than introducing competing variants.
3. Build new components from `context/ui-tokens.md` and `context/ui-rules.md`.
4. Run `/imprint` after implementation passes `/review` and user approval if the component is reused across multiple screens (`No imprint needed` for one-off screens).

## Entry Format (Used by `/imprint`)

```markdown
### [Pattern Name]

**Status:** Active | Experimental | Deprecated
**Implementation:** `path/to/Component.tsx`
**Introduced:** [Phase or Feature]

| Property | Implementation |
|---|---|
| Surface & Border | [classes / tokens] |
| Typography & Spacing | [classes / layout] |
| Interactive States | [hover, focus, loading, empty, disabled] |
| Responsive Behavior | [desktop vs. mobile adaptation] |

**Use for:** [Where this pattern should be reused]
**Notes:** [Important accessibility or composition constraints]
```

---

## Registered Patterns

### Button
**Status:** Active
**Implementation:** `src/components/ui/button.tsx`
**Introduced:** Phase 2 (`Public Pages & Design System`)

| Property | Implementation |
|---|---|
| Surface & Border | `primary` uses `bg-[var(--accent)] text-[var(--on-accent)]`; `secondary` uses `border-[var(--border-strong)] bg-[var(--bg-surface)]`; `ghost` transparent with subtle hover |
| Typography & Spacing | `min-h-11` (`44px`), `px-4 py-2 text-sm font-medium rounded-[var(--radius-control)]` |
| Interactive States | `active:scale-[0.98]`, `focus-visible:ring-2`, fine-pointer hover contrast shift |
| Responsive Behavior | Full-width or inline-flex cleanly with `whitespace-nowrap` and icon gap |

**Use for:** All primary CTAs, secondary actions, links styled as buttons, and admin toolbar actions.
**Notes:** Always guarantees minimum `44px` touch target height.

### CustomSelect
**Status:** Active
**Implementation:** `src/components/ui/custom-select.tsx`
**Introduced:** Phase 3 (`Admin Dashboard`) · Polished in Phase 3 Remediation

| Property | Implementation |
|---|---|
| Surface & Border | Trigger: `border-[var(--border-strong)] bg-[var(--bg-surface)]`; Listbox: `bg-[var(--bg-popover)] border-[var(--border-subtle)] shadow-[var(--shadow-card-hover)]` |
| Typography & Spacing | `min-h-11` trigger & options, `text-base sm:text-sm` (no iOS zoom), `rounded-[var(--radius-card)]` listbox |
| Interactive States | `.popover-enter`, ArrowUp/Down/Enter/Escape keyboard nav, `aria-expanded` / `aria-label` / `ariaLabel` |
| Responsive Behavior | `w-full max-w-full min-w-0` with `max-h-[min(15rem,45dvh)]` bounded scroll on mobile |

**Use for:** Every bounded dropdown selection across admin Studio and forms (never raw `<select>`).
**Notes:** Supports either visible `<label>` or standalone `ariaLabel` / `aria-label` for icon/compact layouts.

### ConfirmDialog
**Status:** Active
**Implementation:** `src/components/ui/confirm-dialog.tsx`
**Introduced:** Phase 3 (`Admin Dashboard`)

| Property | Implementation |
|---|---|
| Surface & Border | Modal surface `bg-[var(--bg-surface)] border-[var(--border-subtle)] shadow-[var(--shadow-card-hover)]` over `bg-black/55` backdrop |
| Typography & Spacing | `rounded-[var(--radius-card)] p-6 max-w-md w-full` |
| Interactive States | Escape dismissal, optional `destructive` mode (`Confirm` / `Cancel`) |
| Responsive Behavior | Bottom-anchored (`items-end`) on mobile viewports, centered (`sm:items-center`) on desktop |

**Use for:** Every destructive delete or irreversible admin confirmation (never `window.confirm`).
**Notes:** Wire focus restoration or Escape listener cleanly when mounted conditionally.

### SegmentedTabs
**Status:** Active
**Implementation:** `src/components/ui/segmented-tabs.tsx`
**Introduced:** Studio Rework & Evolution v3

| Property | Implementation |
|---|---|
| Surface & Border | Flat bottom-border underline tabs (`border-b border-[var(--border-subtle)]`) with active emerald underline indicator |
| Typography & Spacing | `min-h-11 px-3.5 text-sm whitespace-nowrap` |
| Interactive States | `role="tablist"` / `role="tab"`, `aria-selected`, smooth color transition |
| Responsive Behavior | Wrapped inside full-width `overflow-x-auto` container with thin scrollbar so horizontal scrolling stays inside bounds on `375px` mobile |

**Use for:** Filter strips, category switchers, Analytics `7d`/`30d` toggle, and Contact enquiry tabs.
**Notes:** Replaces older pill-tab containers so mobile containers never overflow horizontally.

### CustomDateTimePicker
**Status:** Active
**Implementation:** `src/components/ui/custom-datetime-picker.tsx`
**Introduced:** Studio Rework

| Property | Implementation |
|---|---|
| Surface & Border | Popover calendar (`bg-[var(--bg-popover)] border-[var(--border-subtle)]`) on desktop; bottom drawer sheet on `< sm` mobile |
| Typography & Spacing | `min-h-11` trigger button + `44px` day/time grid buttons with `tabular-nums` |
| Interactive States | Presets, calendar month paging, hour/minute selector, Clear action, Escape/outside-click close |
| Responsive Behavior | Drawer on mobile; side-by-side compact layout on desktop |

**Use for:** Scheduling Insights and Social Studio posts (never native `<input type="datetime-local">`).
**Notes:** Formats display in local readable date/time while emitting ISO-8601 strings to forms.

### CategoryPicker
**Status:** Active
**Implementation:** `src/components/ui/category-picker.tsx`
**Introduced:** Studio v2

| Property | Implementation |
|---|---|
| Surface & Border | `INPUT_CLASSES` + popover preset suggestion tray + inline "Use custom" option |
| Typography & Spacing | `min-h-11` input and option buttons |
| Interactive States | Combines preset options, existing distinct DB values, and free-text custom categories |
| Responsive Behavior | Full-width stacked field cleanly usable at `375px` |

**Use for:** Skills, Projects, and Resources category selection when free-form custom categories are supported.
**Notes:** Pair with `formatCategoryLabel()` from `src/lib/skill-groups.ts`.

### EmptyState & SectionHeader
**Status:** Active
**Implementation:** `src/components/ui/empty-state.tsx`, `src/components/ui/section-header.tsx`
**Introduced:** Phase 2 · Expanded in Phase 3 Remediation

| Property | Implementation |
|---|---|
| Surface & Border | Dashed card surface `rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center` |
| Typography & Spacing | Numeric mono index (`01`) + eyebrow label + title + optional CTA slot |
| Interactive States | Optional primary/secondary action button below message |
| Responsive Behavior | Scales from 1-col centered stack on mobile to full section width on desktop |

**Use for:** Every empty collection across Home, archive lists, and Admin Studio panels.
**Notes:** Keeps public and admin sections resilient when zero records are present.

### SearchDialog
**Status:** Active
**Implementation:** `src/components/portfolio/search-dialog.tsx`
**Introduced:** Phase 4

| Property | Implementation |
|---|---|
| Surface & Border | Full modal panel `bg-[var(--bg-surface)] border-[var(--border-subtle)]` |
| Typography & Spacing | Custom borderless search input (never native `type="search"`), `min-h-11` clear/close buttons |
| Interactive States | `Ctrl/Cmd+K` shortcut, debounced `GET /api/search`, grouped clickable results, Escape close |
| Responsive Behavior | Mobile bottom/top sheet friendly width with scrollable results container |

**Use for:** Global site search overlay launched from header/mobile navigation.
**Notes:** Uses a custom clear button (`X`) instead of native WebKit search cancel icons.

### CareerJourneyShowcase, TestimonialsShowcase & ProjectVisualStage
**Status:** Active
**Implementation:** `src/components/portfolio/career-journey.tsx`, `src/components/portfolio/testimonials-showcase.tsx`, `src/components/portfolio/project-visual-stage.tsx`
**Introduced:** Portfolio Evolution v3 · Polished in Phase 3 Remediation

| Property | Implementation |
|---|---|
| Surface & Border | `card-surface rounded-[var(--radius-card)]`, terminal/code aesthetic accent blocks |
| Typography & Spacing | Tabular stage progression (`scaleX` GPU transform bar), `min-h-11` stage/slider controls |
| Interactive States | Interactive stage tab switching, slider pagination dots (`<= 3` grid, `> 3` slider), visual mode presets |
| Responsive Behavior | Single-column flow on mobile -> multi-column (`lg:grid-cols` / `md:grid-cols-3`) on desktop |

**Use for:** Interactive career timeline (`/about`), home/testimonial social proof, and project visuals (`/` & `/work`).
**Notes:** Avoid layout-animating CSS properties; progress indicator uses `transform: scaleX(...)`.
