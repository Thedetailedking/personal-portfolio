# Personal Portfolio Platform — UI Rules

Mandatory composition, mobile-first ergonomics, custom-control, loading-choreography, intro-reveal, and motion rules for **Personal Portfolio Platform**. Sits above `ponytail` and external design skills in authority so approved UI foundations (`shadcn/ui` + `context/ui-tokens.md`) stay consistent across every screen.

---

## 1. Mobile-First Screen Clarity & Reading Order
Design every screen at **`375px–390px` mobile width first**, then progressively expand to tablet (`768px`) and desktop (`1024px–1280px`). Every view must immediately answer four questions:
1. *Where am I?* (clear page heading + monospaced Section Index Hairline, e.g., `01 / Work`, without redundant breadcrumb clutter)
2. *What matters here?* (unmistakable hierarchy: positioning/content first, chrome quiet)
3. *What is the primary action?* (one solid green `--accent` primary CTA per view; secondary actions use hairline-bordered ghost/surface buttons)
4. *What happens next?* (immediate `<16ms` press feedback on every tap or click)

---

## 2. Anti-AI-Slop & Quiet Chrome Craft
Keep navigation, surfaces, borders, and copy quiet so real projects, writing, resources, and mentorship offers carry the screen:
- **4px Spacing Grid & Nested Radius Math:** Keep all margins, paddings, and gaps on a `4px` rhythm (`4, 8, 12, 16, 20, 24, 32, 48, 64`). Follow `innerRadius = outerRadius - padding` (min `4px`).
- **Quiet Surfaces & Hairlines:** Use stepped neutrals (`--bg-canvas` → `--bg-surface` → `--bg-popover`) with hairline borders (`--border-subtle`) and our single restrained green brand accent. **Never** use hue gradients on surfaces, gradient text, glowing borders/cards, or decorative floating blobs.
- **Icons & Crisp Copy:** Use `lucide-react` line icons (`1.75px` stroke) — never raw emojis as UI icons. Use sentence-case labels (avoid wide-tracked ALL-CAPS everywhere), `tabular-nums` on numbers/prices (`₦100,000`), and zero exclamation-mark fluff (`"Welcome back! 👋"`, `"New ✨"`).

---

## 3. Custom Design-System Controls (Zero Browser/OS Defaults)
Every interactive control must match `context/ui-tokens.md`:
- Replace native `<select>` / `<option>` dropdowns with custom accessible popover selects on desktop and bottom sheets on mobile (supporting `Escape`, arrow keys, outside-click close, and active checkmarks).
- Replace raw browser checkboxes, radios, `type="search"` clear icons, and `window.alert()`/`confirm()` dialogs with themed design-system components.
- Include a clean **2-state Theme Toggle** (`Light` / `Dark` with a sliding active thumb inside a pill track, defaulting to OS preference on first visit) that persists user preference, sets `color-scheme` per theme without flash-of-wrong-theme, and styles slim scrollbars matching `--border-strong`.

---

## 4. First-Visit Intro Reveal, Loading Choreography & Motion Physics

### A. First-Visit Name Intro Reveal (Jeff Brokaw–Inspired, Mobile-Safe)
- **When it runs:** Only on the user's **first landing visit per browser session** (`sessionStorage`), never on internal page-to-page navigation or refreshes within the same session.
- **Timing & Feel:** Pre-hydration `data-intro-pending` guard eliminates any 1-frame underlying flash; total duration `~1.35s` (staggered title reveal + animated green hairline progress bar `scaleX(0→1)` + graceful `420ms` upward dissolve with `cubic-bezier(0.23, 1, 0.32, 1)` revealing the hero underneath).
- **Non-Blocking & Accessible:** Immediately skippable on tap/click/Escape; completely skipped when `prefers-reduced-motion: reduce` is active; underlying hero HTML remains in the DOM for instant SEO indexing.

### B. Zero Scroll-Jacking Policy
- **Strictly forbidden:** Scroll-hijacking, smooth-scroll overrides, heavy parallax, continuous scroll-linked transforms, or WebGL/canvas background loops. Scrolling must feel 100% native and effortless on both phones and laptops (AI Hero standard).

### C. Persistent Shell & Layout-Accurate Skeletons
- Keep mounted top header and mobile bottom navigation solid during route transitions — **only** skeletonize the dynamic content region that is loading.
- Match each route's real card/list/article geometry with subtle neutral shimmer skeletons so content loads with zero layout shift (CLS = 0).

### D. Micro-Interaction & Hover Physics
- Keep all interactive UI transitions **under `300ms`**:
  - Button/card tap press: `120ms` (`:active { transform: scale(0.97); }`)
  - Color/border hover: `180ms`
  - Dropdown/popover/sheet open: `220ms`
- Use strong custom **`ease-out`** (`cubic-bezier(0.23, 1, 0.32, 1)`) for entrances/dropdowns — **never `ease-in`**.
- **Never animate from `scale(0)`** — start popovers/dialogs from `scale(0.96)` + `opacity: 0` (popovers origin-aware at trigger; modals centered; mobile sheets slide up smoothly).
- Specify exact transition properties (`transition-[transform,opacity]`, `transition-colors`) — **never `transition-all`**, never animate `width`/`height`, never animate 100x/day keyboard shortcuts, and honor `prefers-reduced-motion: reduce`.

---

## 5. Required Interactive States
Every data-driven view, filterable grid, or form must implement all 5 states cleanly:
- **`loading`:** Layout-matched shimmer skeletons or inline pending spinner inside buttons (preserving button width).
- **`empty`:** Calm plain-language explanation + single helpful next action (e.g., reset filter or return to all items).
- **`populated`:** Clean `line-clamp` truncation and `break-words` wrapping for long titles, URLs, and emails on `375px` mobile screens.
- **`validation / error`:** Inline field-level guidance with high-contrast danger tokens + safe retry button.
- **`disabled / permission-limited`:** Clear visual dimming and server-backed authorization (never client-only hiding).

---

## 6. Mobile-First Ergonomics & Accessibility Floor
- **Breakpoints:** Mobile-first default (`<640px`), `sm:640px`, `md:768px`, `lg:1024px`, `xl:1280px`.
- **Mobile Navigation:** Fixed bottom navigation bar on mobile (`<768px`) for primary destinations (`Home`, `Work`, `Insights`, `Resources`, `More` bottom sheet for `About`, `Mentorship`, `Contact`, Search & Theme) with `env(safe-area-inset-bottom)` padding and `>= 44px` tap targets. Desktop (`>=768px`) uses a clean single-row sticky top header.
- **Native Mobile CSS Floor:**
  - Gate all hover transitions behind `@media (hover: hover) and (pointer: fine)` so touch devices never get stuck hover states.
  - Set `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, and `user-select: none` on interactive controls (never on readable body copy).
  - Use `100dvh` for drawers/app shells and `100svh` for full-height hero framing; apply `viewport-fit=cover`, `overscroll-behavior: none` on root, and `overscroll-behavior: contain` on scrollable sheets/modals.
  - Keep all mobile form inputs `>= 16px` font size so iOS Safari never auto-zooms on focus.
- **Accessibility:** Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), visible `:focus-visible` green focus rings (`2px solid var(--accent)` with `2px` offset), ARIA labels on icon buttons/forms, full keyboard navigation, and `>= 4.5:1` contrast ratio in both Light and Dark modes.

---

## 7. Component Reuse & Refinement Lifecycle
1. Check `context/ui-registry.md` before building a new shared UI primitive.
2. Build functional features first (`/architect` → `/graph` → `/review`), run `/ui-refine` when polishing a completed milestone, and register proven reusable components in `context/ui-registry.md` via `/imprint`.
