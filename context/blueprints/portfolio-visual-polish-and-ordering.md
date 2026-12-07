# Portfolio Visual Polish, Uniform Media Cards & Admin Ordering — Implementation Blueprint

### Goal & Observable Behavior
Deliver a cohesive visual and studio polish pass across the public portfolio (`/`, `/work`, `/insights`, `/resources`, top navigation, footer) and Admin Studio (`/dashboard`):
1. **Uniform, Compact Project Cards (`/work` & `/`):** Every project card displays a crisp `16:9` visual cover (authentic n8n node-graph artwork for automation case studies, real landing-page screenshots/thumbnails for live web apps like GraphFlow & Icebreaker AI, and clean branded covers for the remaining projects—all saved in `coverImage` so Augustine can swap any cover anytime in `/dashboard`), with tighter card heights (`line-clamp-2`, capped tech pills) since clicking opens the full case study.
2. **Uniform Resource Cards (`/resources` & `/` Free Resources):** Every resource card (Videos, Live Tools, n8n Downloads, and GitHub Repos) renders a consistent `16:9` top visual thumbnail (`previewImage`)—with YouTube thumbnails for videos, landing-page previews for live tools, branded workflow-name cards for downloadable n8n templates, repo preview cards for GitHub repos, and an automatic `16:9` branded fallback when future resources have no `previewImage`.
3. **Balanced Insights Feed (`/insights`):** Videos render a `16:9` thumbnail with a subtle play badge; articles and short posts with a `thumbnailUrl` render a compact square side thumbnail (side-by-side on both desktop and mobile); text-only articles/short posts remain clean typography-first editorial rows with zero filler boxes.
4. **Compact Home Skills Preview (`/` → `/skills`):** Replace the 4-card / 24-chip grid on `/` with a compact 2-layer preview + prominent **More / View All Skills** CTA leading to `/skills`.
5. **Testimonials Visibility Toggle:** Add `showTestimonialsOnHome` to `siteProfile` with a 1-click toggle inside `/dashboard` → Testimonials so Augustine can hide the entire Testimonials section on `/` until he has testimonials ready (and keep section numbering sequential).
6. **Newsletter Polish:** Remove `(Optional)` from the newsletter heading (`Newsletter`).
7. **Uniform Top-Bar Controls:** Match `ThemeToggle` height (`h-11`, `44px`) pixel-for-pixel with the `Search` button (`h-11`, `44px`).
8. **Admin Display Ordering (`sortOrder`):** Allow reordering **Projects**, **Insights**, and **Resources** in `/dashboard` with `↑` / `↓` buttons (and numeric `sortOrder` field) so Augustine controls exactly what appears first on `/`, `/work`, `/insights`, and `/resources`.

---

### Existing Context & Applicable Lessons
- **Verified Code State:**
  - `src/components/portfolio/project-visual-stage.tsx`: Currently returns `null` when `visualMode === "auto"` and `coverImage` is empty, causing uneven cards when only some projects have visuals.
  - `src/components/portfolio/work-gallery.tsx`: Shows full unclamped summary + all tech chips + `p-6`, making cards tall.
  - `src/components/portfolio/resources-library.tsx` & `src/app/page.tsx`: Only render a `16:9` image when `previewImage` is set, making cards with thumbnails look visually mismatched next to text-only cards.
  - `src/components/portfolio/insights-feed.tsx`: Already supports `thumbnailUrl` (`h-24 w-full sm:h-20 sm:w-32`), ready to refine for video play badges and compact mobile square side thumbnails.
  - `src/components/layout/theme-toggle.tsx`: Uses `h-11` buttons inside `p-1` + border = `54px` tall, vs `SiteShell`'s `h-11` (`44px`) Search button.
  - `src/components/portfolio/newsletter-signup.tsx`: Line 54 renders `Newsletter (Optional)`.
  - `convex/schema.ts`: `skills` already has `sortOrder: v.number()`, while `projects`, `insights`, and `resources` do not yet have `sortOrder`; `siteProfile` does not yet have `showTestimonialsOnHome`.
- **Owning Context:** `context/architecture.md`, `context/code-standards.md`, `context/ui-tokens.md`, `context/ui-rules.md`, `context/ui-registry.md`, `context/lessons.md`.
- **Applicable Lessons:**
  - Partial PATCH schemas in `src/lib/schemas/admin.ts` must never apply creation `.default(...)` values.
  - Every Convex query/mutation must remain guarded by `assertServerSecret`.
  - Keep `>= 44px` touch targets, `16px` mobile inputs, and desktop-only hover states (`@media (hover: hover) and (pointer: fine)`).

---

### Data, State & Server Authorization
1. **Convex Schema (`convex/schema.ts` — additive, 100% backwards-compatible):**
   - `projects`: add `sortOrder: v.optional(v.number())`
   - `insights`: add `sortOrder: v.optional(v.number())`
   - `resources`: add `sortOrder: v.optional(v.number())`
   - `siteProfile`: add `showTestimonialsOnHome: v.optional(v.boolean())`
2. **Convex Functions (`convex/content.ts`):**
   - Accept optional `sortOrder` in `createProject`/`updateProject`, `createInsight`/`updateInsight`, `createResource`/`updateResource`.
   - Accept optional `showTestimonialsOnHome` in `upsertSiteProfile`.
   - All remain `assertServerSecret`-guarded; all admin writes remain protected by `requireAdminSession()` in Next.js API routes.
3. **Deterministic Sorting Helper (`src/server/content/content-service.ts`):**
   - Pure helper `sortByDisplayOrder(items, fallbackDateKey?)`: items with numeric `sortOrder` sort ascending (`0, 1, 2...`) ahead of unordered items; ties break by `publishedAt` descending (when present) or stable original order.
   - Applied consistently across `listPublicProjects`, `listPublicInsights`, `listPublicResources`, and `getAdminOverviewAsAdmin`.

---

### CLI-Verifiable Seams & Shared Interfaces
- `src/lib/schemas/content.ts` & `src/lib/schemas/admin.ts`: Zod validation for optional `sortOrder` (`z.number().int().min(0).max(999).optional()`) and `showTestimonialsOnHome` (`z.boolean().optional()`).
- `src/server/content/content-service.ts`: Deterministic `sortByDisplayOrder` tested directly via Vitest against mixed ordered/unordered records, plus `showTestimonialsOnHome` persistence in `updateSiteProfileAsAdmin` / `getPublicSiteProfile`.
- `src/components/portfolio/resource-visual-stage.tsx`: Dedicated pure visual component for Resources (`previewImage` if set, otherwise clean `16:9` branded fallback card with type icon + title + category).

---

### UI Craft & States
- **Top Bar (`ThemeToggle` + `SiteShell`):** `ThemeToggle` outer container set to `h-11` (`44px`), `p-1`, sliding thumb `h-9 w-9`, buttons `h-9 w-9` (`min-w-9` inside a `44px`-tall pill) — matching the `h-11` (`44px`) Search button seamlessly.
- **Work Cards (`/work` & `/`):** Every project gets a `16:9` cover image in `public/images/covers/` (authentic n8n node-graph SVGs for the 2 n8n projects, real landing-page screenshots/clean covers for GraphFlow & Icebreaker AI, and branded architectural covers for Regi Church, Trajectory, Statustore, and Easzy OS). Cards use `p-5`, `line-clamp-2` summary, and up to `4` tech chips (`+N` overflow chip) so heights stay compact and uniform.
- **Resource Cards (`/resources` & `/`):** Every resource gets a `16:9` visual via `ResourceVisualStage` (YouTube thumbnail for video, live-app screenshots for GraphFlow & Icebreaker AI, branded n8n workflow-name cards for the 4 downloads, branded repo cards for the 3 GitHub repos, and automatic fallback for future items). Home page resource cards also honor local `/downloads/` 1-click download links!
- **Insights Rows (`/insights` & `/`):** Videos display a `16:9` thumbnail with a subtle play badge; articles/short posts with `thumbnailUrl` show a crisp square side thumbnail (`h-20 w-20 sm:h-24 sm:w-24`) beside the copy; text-only posts stay clean editorial rows with zero filler boxes.
- **Home Skills (`/`):** Compact 2-layer preview (first 2 skill category cards capped at 4 skills each, or 4 cards capped at 3 skills) + clear `"View All Skills →"` CTA to `/skills`.
- **Testimonials Toggle:** 1-click switch in `/dashboard` → Testimonials (`Show Testimonials section on Home page`). When `false`, `/` omits the Testimonials section and numbers Contact as `07 / CONTACT`.
- **Newsletter:** Heading updated to `Newsletter` (removing `(Optional)`).
- **Admin Reordering:** `↑` and `↓` buttons on every row in Projects, Insights, and Resources panels (plus `Display Order` input in edit forms), swapping `sortOrder` via existing `PATCH /api/admin/{projects,insights,resources}/[id]` routes.

---

### Observable Edge & Failure Cases
- Legacy Convex documents without `sortOrder` or `showTestimonialsOnHome` must continue working without migration breakage (`showTestimonialsOnHome ?? true`; unordered items sort smoothly after ordered ones).
- Moving the first item up or last item down is disabled (`disabled`) so no negative `sortOrder` values occur.
- Long project/resource titles inside fallback SVG/HTML cards truncate cleanly (`line-clamp-2` / `truncate`) without overflowing `375px` mobile screens.
- Local `/downloads/...` resources on the Home page must trigger file download (`download`) instead of opening a blank tab.

---

### Implementation Tasks
| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|----|---------------|------------|-------------------------------|-----------------------|
| T1 | Schema & Service: Add `sortOrder` (projects/insights/resources) and `showTestimonialsOnHome` (siteProfile) to Convex + Zod + `content-service.ts`, deploy Convex (`convex dev --once`) | — | Owns: `convex/schema.ts`, `convex/content.ts`, `src/lib/schemas/{content,admin}.ts`, `src/lib/site-profile.ts`, `src/server/content/{content-repository,content-service}.ts`, unit tests / Leave untouched: `src/components/**`, `src/app/**` | `pnpm tsc --noEmit`; Vitest ordering & `showTestimonialsOnHome` tests pass; `pnpm exec convex dev --once` succeeds |
| T2 | Generate & Wire Cover Art / Thumbnails: Capture/generate `16:9` covers in `public/images/covers/` (n8n node graphs, GraphFlow & Icebreaker AI previews, project covers, workflow download cards, GitHub repo cards) and wire into `seed-data.ts` + live Convex | T1 | Owns: `public/images/covers/**`, `src/server/content/seed-data.ts` + live Convex sync / Leave untouched: `convex/**` | All cover paths exist on disk and pass `safeMediaUrlSchema`; live Convex updated |
| T3 | Public UI Polish: Uniform `ThemeToggle` height (`44px`), remove `(Optional)` on Newsletter, `ResourceVisualStage`, compact `WorkGallery` & `ProjectVisualStage`, refined `InsightsFeed` thumbnails, compact Home Skills preview, conditional Testimonials + sequential section numbering | T1, T2 | Owns: `src/components/layout/theme-toggle.tsx`, `src/components/portfolio/{newsletter-signup,project-visual-stage,resource-visual-stage,work-gallery,resources-library,insights-feed}.tsx`, `src/app/page.tsx` / Leave untouched: `src/components/admin/**` | `pnpm tsc --noEmit`, `pnpm lint`, `pnpm test` |
| T4 | Admin Controls: Add `↑`/`↓` reorder buttons + `Display Order` field in Projects, Insights, and Resources panels, and `Show Testimonials on Home Page` toggle in Testimonials panel | T1 | Owns: `src/components/admin/{admin-content-panels,admin-operations-panels,admin-dashboard}.tsx`, `src/components/admin/__tests__/**` / Leave untouched: public portfolio components | `pnpm test` (including Admin UI tests for reorder & toggle) |
| T5 | Full Verification, Graphify Update & Push: Run `pnpm tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`, `graphify update .`, independent `/review`, update `context/progress-tracker.md`, commit & push | T3, T4 | Owns: verification + `context/progress-tracker.md` | All 4 CLI checks green, `graphify update .` synced, clean git push |

---

### Verification Plan
- `pnpm exec convex dev --once`
- `pnpm tsc --noEmit`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- `graphify update .`

---

### Open Decisions
1. **Home Page Skills ("02 / Capabilities") Layout:**
   - **Option A (Recommended):** Show **2 featured skill category cards** on `/` (4 skills each = 1 clean 2-column row on desktop) + a prominent **`Explore All 24 Skills →`** button to `/skills`.
   - **Option B:** Show all **4 category cards** on `/` but capped to **3 skills each** (tighter height) + `+N more` links to `/skills`.
2. **Live Web App Thumbnails (`GraphFlow` & `Icebreaker AI`):**
   - **Option A (Recommended):** Capture clean, real screenshots of your live GraphFlow and Icebreaker AI pages and save them into `public/images/covers/` (so they load instantly with zero third-party screenshot API lag, and you can swap them anytime in `/dashboard`).
   - **Option B:** Generate clean custom vector cover art (matching the portfolio's green/dark aesthetic) for all projects and resources instead of live screenshots.
