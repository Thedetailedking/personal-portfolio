# Personal Portfolio Platform — UI Tokens

Foundational visual primitives for **Personal Portfolio Platform**. Reference this single token source across all public pages and admin screens so colors, contrast ratios, radii, typography, and motion stay unified.

> **Visual Identity Status:** `Confirmed` — Synthesized via `/design-system` from user direction combining the calm, practical, organized structure of `aihero.dev` (primary anchor) with the editorial placement and crisp initial name-reveal presentation of `jeffbrokaw.com` (without scroll-jacking), built **mobile-first** with a custom **Green** dual-theme palette and free open-source fonts.

```text
context/ui-tokens.md   → 5-Line Product Direction, dual-theme palette, typography & radii
context/ui-rules.md    → mobile-first ergonomics, zero-native controls, intro reveal & motion physics
context/ui-registry.md → reusable UI components proven in implementation (managed via /imprint)
```

---

## 0. 5-Line Product Direction
- **Owner & Brand Identity:** **Augustine Ezekiel** — AI Engineer & Product Developer. Primary portrait saved at `public/images/augustine-ezekiel.jpg` (studio black-and-white portrait; keep its natural dark studio backdrop intact inside a crisp `12px`-radius hairline-bordered editorial frame in both Light and Dark modes).
1. **Product:** A mobile-first AI Engineer & Product Developer portfolio, publishing hub, resource library, mentorship intake, and private admin studio serving employers, recruiters, and businesses.
2. **Character:** Structured, grounded, exact.
3. **World / Material:** Matte architectural stone paper (Light Mode) and anodized dark graphite (Dark Mode), accented with disciplined forest/emerald green and quiet hairline borders — zero neon glow, zero gradients on chrome.
4. **Rich Moments (2 max):**
   - **First-Visit Name Intro Reveal:** A crisp, fast (~900ms, skippable, once per session, `prefers-reduced-motion` aware) typographic name + positioning reveal inspired by `jeffbrokaw.com` that settles directly into the hero with zero scroll-jacking afterward.
   - **Modular Content & Case-Study Cards:** Structured, hairline-bordered cards inspired by `aihero.dev` featuring crisp thumbnails, monospaced metadata, and restrained desktop-only hover precision.
5. **Signature Detail (1 max):** A monospaced **Section Index Hairline** (e.g., `01 / Work`, `02 / Insights`, `03 / Resources`) paired with a calm green live-availability dot in the hero/mentorship header.

---

## 1. Inspiration Synthesis (What We Keep vs. Reject)
- **Primary Anchor — `aihero.dev` (~75% weight):** Practical, scannable, well-organized content grids; constrained reading widths; hairline borders instead of heavy shadows; monospaced technical metadata; effortless Light/Dark theme switching; zero gimmicks.
- **Secondary Accent — `jeffbrokaw.com` (~25% weight):** Confident editorial placement and spacing rhythm; memorable first-load name presentation.
- **Explicitly Rejected:** Heavy scroll-linked animations, scroll-jacking, parallax gimmicks, WebGL/canvas bloat, or anything that degrades mobile battery/scrolling smoothness.

---

## 2. Dual-Theme Color & Surface Tokens (WCAG AA+ Verified)

### Light Mode (Architectural Stone Paper)
| Token | Value | Role & Contrast |
|---|---|---|
| `--bg-canvas` | `#f1f3f1` | Primary page background (architectural stone — steps clearly behind white cards) |
| `--bg-surface` | `#ffffff` | Elevated cards, panels, forms (paired with `--shadow-card`) |
| `--bg-subtle` | `#e6eae7` | Secondary pills, code blocks, muted containers |
| `--bg-popover` | `#ffffff` | Floating menus, selects, modals |
| `--border-subtle` | `rgba(17, 20, 18, 0.12)` | Quiet structural hairlines (crisp in Light Mode) |
| `--border-strong` | `rgba(17, 20, 18, 0.22)` | Inputs, hover borders, active dividers |
| `--text-primary` | `#111412` | Headings & primary copy (>16:1 on canvas) |
| `--text-secondary` | `#47504b` | Supporting body & descriptions (>7.5:1 on canvas) |
| `--text-muted` | `#636d67` | Timestamps, metadata, captions (>4.9:1 on canvas) |
| `--accent` | `#15803d` | Primary CTA fill, active indicators, focus rings (5.1:1 with `#ffffff`) |
| `--accent-hover` | `#166534` | Hover/pressed state for primary green CTAs |
| `--accent-foreground` | `#ffffff` | Text/icons on `--accent` buttons |
| `--accent-soft` | `rgba(21, 128, 61, 0.09)` | Soft green pill/badge & active-nav background |
| `--accent-text` | `#14532d` | High-contrast green link/label text (>9:1 on canvas) |

### Dark Mode (Anodized Dark Graphite)
| Token | Value | Role & Contrast |
|---|---|---|
| `--bg-canvas` | `#090b0a` | Primary page background (deep anodized obsidian, never harsh `#000`) |
| `--bg-surface` | `#161b18` | Elevated cards & panels (visibly stepped above canvas without washing out) |
| `--bg-subtle` | `#1f2622` | Secondary pills, code blocks, muted inner containers |
| `--bg-popover` | `#1d2420` | Floating menus, selects, bottom sheets, modals |
| `--border-subtle` | `rgba(236, 253, 245, 0.09)` | Quiet structural hairlines |
| `--border-strong` | `rgba(236, 253, 245, 0.18)` | Inputs, hover borders, active dividers |
| `--text-primary` | `#f3f6f4` | Headings & primary copy (>16:1 on canvas) |
| `--text-secondary` | `#a7b3ac` | Supporting body & descriptions (>8.5:1 on canvas) |
| `--text-muted` | `#829088` | Timestamps, metadata, captions (>5.4:1 on canvas) |
| `--accent` | `#22c55e` | Primary CTA fill, active indicators, focus rings (>9:1 with `#052e16`) |
| `--accent-hover` | `#4ade80` | Hover state for primary green CTAs |
| `--accent-foreground` | `#052e16` | Text/icons on `--accent` buttons |
| `--accent-soft` | `rgba(34, 197, 94, 0.12)` | Soft green pill/badge & active-nav background |
| `--accent-text` | `#4ade80` | High-contrast green link/label text (>9.5:1 on canvas) |

### Semantic Status Tokens (Light / Dark)
- **Success:** `#15803d` / `#22c55e`
- **Warning:** `#b45309` / `#f59e0b`
- **Danger / Error:** `#b91c1c` / `#f87171`
- **Info:** `#0f766e` / `#2dd4bf`

---

## 3. Free Typography & Mobile-First Scale
All three fonts are 100% free open-source Google Fonts loaded cleanly via `next/font/google` (with resilient system fallbacks):
- **Display & Headings (`--font-display`):** `Plus Jakarta Sans` (`600`, `700`; `-0.025em` tracking on headings)
- **Body & UI (`--font-sans`):** `Inter` (`400`, `500`, `600`)
- **Metadata, Section Indexes, Code & Metrics (`--font-mono`):** `JetBrains Mono` (`400`, `500`; always paired with `font-variant-numeric: tabular-nums`)

| Role | Mobile Size (`<768px`) | Desktop Size (`>=768px`) | Weight | Line Height |
|---|---:|---:|---:|---:|
| Caption / Metadata / Index | `12px` | `12px` | `500` | `16px` |
| Compact UI / Nav / Chips | `14px` | `14px` | `500` | `20px` |
| Body / Form Inputs | `16px` | `16px` | `400` | `26px` |
| Section Subheading | `18px` | `20px` | `600` | `26px` |
| Page Heading | `26px` | `32px` | `700` | `1.18` |
| Hero Display | `34px` | `48px` | `700` | `1.08` |

---

## 4. 4px Spacing Rhythm, Nested Radii & Iconography
- **Spacing Grid:** Strict `4px` increments (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80`).
- **Max Reading Container:** `max-w-5xl` (`1024px`) for portfolio grids; `max-w-2xl` (`672px`) for articles/case-study prose; `px-4` (`16px`) horizontal gutter on mobile, `px-6` (`24px`) on tablet/desktop.
- **Nested Radius Math (`innerRadius = outerRadius - padding`, min `4px`):**
  - Outer cards & sheets: `12px` (`0.75rem`)
  - Inner thumbnails, buttons, inputs, code blocks: `8px` (`0.5rem`)
  - Compact tags/badges: `6px` (`0.375rem`) or full pill `9999px` for status chips
- **Iconography:** `lucide-react` exclusively (`1.75px` stroke weight, inheriting current text color). Zero raw emojis as UI icons.
- **Component Foundation:** `shadcn/ui` primitives styled with these exact tokens.
