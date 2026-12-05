# Dashboard Studio v2 — Dedicated Admin AppShell, Overview Cockpit, Custom Pickers, Dynamic Categories & Deepgram Voice Dictation Blueprint

### Goal & Observable Behavior
Transform `/dashboard` from a public-site-wrapped panel into a focused, mobile-first **Creator & Portfolio Studio** with independent navigation panes, real actionable analytics & overview intelligence, frictionless multiline & voice writing, zero native OS popups/pills, and flexible content categorization:

1. **Dedicated Studio AppShell (Route-Isolated from Public Site Chrome):**
   - `/dashboard` (and `/admin/*` auth views) opt out of the public `SiteShell` navbar, newsletter footer, and public mobile dock so `/dashboard` carries its own calm, unified Studio chrome while preserving `ThemeProvider` and design tokens.
   - **Desktop (`>= 1024px`):** Fixed/sticky full-height **Studio Top Bar** (`h-16`) + **independently scrollable pinned Left Sidebar** (`h-[calc(100dvh-4rem)]`) + **independently scrollable Main Workspace**, removing the redundant `"00 / CREATOR & PORTFOLIO STUDIO — Portfolio Studio Dashboard"` header card. Move **Sign Out** and **Switch to Live Portfolio** (`/`) cleanly into the pinned sidebar footer; keep **ThemeToggle**, **View Site**, **Refresh**, and **Quick Capture** accessible in the compact Studio top bar.
   - **Mobile (`< 1024px`):** Remove the section dropdown selector (`CustomSelect`) and match the front-page ergonomics with a **5-slot Fixed Studio Bottom Dock** (`Overview`, `Planner`, `Analytics`, `Social`, `More` bottom drawer opening `Projects`, `Insights`, `Resources`, `Skills`, `Testimonials`, `Enquiries`, `Newsletter`, `CV Import`, `Site, Bio & Mentorship`, `Settings & AI Keys`, plus `Switch to Live Portfolio` and `Sign Out`), paired with a slim sticky mobile Studio header (`44px` Refresh + ThemeToggle).
2. **Executive Studio Overview Cockpit (`section === "overview"`):**
   - Replace the simple 4 quick-link cards and 7 static count tiles with an actionable daily workspace:
     - **4 High-Signal KPI Cards:** `7-Day Portfolio Visits` (with prior-7-day trend delta), `Unique Visitors & Enquiry Rate %`, `Action Queue` (new enquiries + pending CVs + drafts/scheduled posts), and `AI & Cloud Status` (Groq AI, Deepgram Voice, Convex, Resend readiness badges).
     - **Needs Attention Inbox (Left) + 7-Day Traffic Sparkline & Top Routes (Right):** Direct 1-click links into unread enquiries, pending CV extractions, and unfinished drafts/scheduled posts alongside live traffic bars.
     - **Unified Content Matrix:** Compact inventory grid across Projects, Insights, Resources, Skills, Testimonials, and Newsletter subscribers showing `Published` vs `Draft/Hidden` counts and 1-click `Manage` actions.
3. **Content Planner — Comfortable Multiline Capture & Zero Pill Buttons:**
   - Replace the single-line Quick Idea Capture note `<input>` with a **`4`-row scrollable `<textarea>`** (`min-h-[108px] max-h-[240px] overflow-y-auto resize-y`) on both mobile and desktop, matching the editorial comfort of `Insights -> Body Content`.
   - Eliminate bubbly `"button pills"` (`FilterPills`) inside the Admin Studio by introducing a crisp architectural **`SegmentedTabs`** component (`rounded-[var(--radius-control)]` hairline bar with compact active tab fill + tabular counts, `min-h-11` targets) across `ContentPlannerPanel` (`Stage` & `Type` filters), `EnquiriesAdminPanel` (`Type` & `Status` filters), `AnalyticsStudioPanel` (`7 Days` / `30 Days`), and `SocialStudioPanel` (`Queue Status`).
4. **Analytics & Video — Fix Top Routes Blank-Label Bug & Enrich Telemetry:**
   - Fix two root causes discovered in `AnalyticsStudioPanel` & `content-service.ts`:
     - Replace undefined `border-[var(--border)]` CSS references in Studio panels with valid tokens (`--border-subtle` / `--border-strong`).
     - Normalize tracked route paths (`normalizeAnalyticsPath`: force leading `/`, strip query/hash/trailing slash except root `/`, reject empty strings in tracking & aggregation) and render human-readable route labels beside each path (so `"/"` clearly displays **`Home Page`** + `/` instead of looking like an invisible single slash alongside `"3"` and `"/work"`).
   - Surface already-collected telemetry that was previously hidden or partial: **7d vs 30d daily trend toggle**, **prior-7-day comparison delta**, **Enquiry Conversion Rate %**, **Enquiries by Type breakdown** (`Mentorship` / `Organization` / `General`), and **Video Likes, Comments & Engagement Rate %**.
5. **Zero Native Date/Time Inputs (`CustomDateTimePicker`):**
   - Remove all native `<input type="datetime-local">` (`SocialStudioPanel`, `InsightsAdminPanel`) and `<input type="date">` (`AnalyticsStudioPanel`) controls.
   - Build a unified, accessible **`CustomDateTimePicker`** (`mode="datetime" | "date"`) styled to `context/ui-tokens.md` (desktop popover + mobile bottom sheet, quick presets like `Today`, `Tomorrow 09:00`, 7-column calendar grid, Hour/Minute selectors, Clear button, Escape & outside-click dismissal, `min-h-11` tap targets).
6. **Dynamic Recommended + Custom Categories (Skills, Resources, Projects):**
   - Build a reusable **`CategoryPicker`** (`CustomSelect` of curated recommended presets + any existing custom categories from live items + `"Custom category..."` inline input).
   - Unlock **Skills** categories (`src/lib/schemas/content.ts`, `convex/schema.ts`, `convex/content.ts`) from a fixed 4-value enum to validated single-line `string` (`2–60` chars), keeping the 4 default keys (`ai_engineering`, `ai_automation`, `product_development`, `workflow_automation`) as presets and updating `/` (`src/app/page.tsx`) and `/about` (`src/app/about/page.tsx`) via a shared `groupSkillsByCategory()` helper (`src/lib/skill-groups.ts`) so custom Skill categories automatically appear in live public sections!
   - Wire `CategoryPicker` into `ResourcesAdminPanel`, `SkillsAdminPanel`, and `ProjectsAdminPanel`.
7. **Deepgram Voice-to-Text Dictation Across Every Writing Field:**
   - Extend **Settings & AI Keys** (`IntegrationSettings`, `convex/schema.ts`, `src/lib/schemas/studio.ts`, `src/lib/env.ts`) to store an encrypted **Deepgram API Key** (`deepgramApiKeyEncrypted`, masked `deepgramKeyHint`, optional `DEEPGRAM_API_KEY` env fallback) using AES-256-GCM (`src/lib/secret-box.ts`).
   - Add admin-authenticated **`POST /api/admin/transcribe`** backed by a pure adapter (`src/lib/deepgram.ts` calling `https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&punctuate=true`) so the Deepgram API key stays strictly on the server and works cleanly with free Deepgram credit keys without requiring project-admin token scopes.
   - Build reusable **`VoiceDictationButton`** (`MediaRecorder` audio capture + elapsed timer + inline status/error guidance) and mount it beside all multiline/long-form editors (`ContentPlannerPanel`, `ProjectsAdminPanel`, `InsightsAdminPanel`, `ResourcesAdminPanel`, `TestimonialsAdminPanel`, `SocialStudioPanel`, `CvImportAdminPanel`, `ProfileAdminPanel`, `AnalyticsStudioPanel`).

---

### Existing Context & Applicable Lessons
- **Baseline:** Main branch on `434745b`, `83/83` Vitest checks passing (`85.5%` stmts / `87.42%` lines), Graphify indexed (`graphify-out/graph.json` present).
- **Strict Guards (`context/lessons.md` & `src/components/admin/__tests__/studio-ui.test.tsx`):**
  - Never import `@/server/*` inside `src/components/**` (`eslint.config.mjs`).
  - Always call `requireAdminToken(request, deps)` **before** `request.json()` or `request.formData()` / `file.arrayBuffer()` so unauthenticated calls strictly return HTTP `401`.
  - Every exported Convex query/mutation must verify `assertServerSecret(args.serverSecret)` (`src/lib/__tests__/convex.test.ts`).
  - Zero `transition-all`, native `<select>`, `<input type="date">`, `<input type="datetime-local">`, `type="search"`, `window.confirm()`, or undefined CSS custom properties (`var(--danger)`, `var(--border)`).
  - Keep all interactive targets `>= 44px` (`min-h-11` / `h-11`), mobile form inputs `>= 16px` (`text-base sm:text-sm`), and overall Vitest coverage `>= 80%`.
- **New Production Dependencies:** None needed — Deepgram REST `/v1/listen`, browser `MediaRecorder`, custom calendar math (`Date` utilities), and `SegmentedTabs` use platform APIs, Lucide icons, and Tailwind already installed.

---

### Data, State & Server Authorization
- **Convex Schema & Function Updates (`convex/schema.ts`, `convex/content.ts`):**
  - **`skills` table:** Relax `category` from `v.union(...)` to `v.string()` in `convex/schema.ts` and `convex/content.ts` (`createSkill`, `updateSkill`). Zero data migration needed — existing `"ai_engineering"` etc. documents remain 100% valid.
  - **`integrationSettings` table:** Add `deepgramApiKeyEncrypted: v.optional(v.string())` and `deepgramKeyHint: v.optional(v.string())` to `convex/schema.ts` and `upsertIntegrationSettings` (supporting `clearDeepgramKey: v.optional(v.boolean())` identically to `clearGroqKey`).
- **DTO & Validation Updates:**
  - `src/lib/schemas/content.ts`: Change `skillCategorySchema` from strict 4-value `z.enum` to `singleLineString(2, 60, "Category")`, exporting `DEFAULT_SKILL_CATEGORIES`, `DEFAULT_RESOURCE_CATEGORIES`, `DEFAULT_PROJECT_CATEGORIES`, and `formatCategoryLabel()`.
  - `src/lib/schemas/studio.ts`: Extend `integrationSettingsInputSchema`, `IntegrationSettingsRecord`, and `IntegrationSettingsPublic` with `deepgramApiKey`, `clearDeepgramKey`, `deepgramConfigured`, `deepgramEnvFallback`, `deepgramKeyHint`; extend `AnalyticsSummary` with `viewsPrevious7Days`, `dailyTrend30Days`, `pagesPerSession`, and `enquiryConversionRatePct`; add `overviewAnalytics?: AnalyticsSummary` + `recentSocialPosts?: SocialPost[]` + `integrationStatus?: IntegrationSettingsPublic` (or enrich overview bundle cleanly via `/api/admin/overview`).
  - `src/lib/env.ts`: Add optional `DEEPGRAM_API_KEY: optionalNonEmptyString` (server-only, never `NEXT_PUBLIC_`).
- **Route Auth & Privacy Boundaries:**
  - `POST /api/admin/transcribe`: calls `requireAdminToken` **first**, reads multipart `audio` file (`<= 12 MB`, valid audio/webm/mp4/ogg/wav MIME), resolves decrypted Deepgram key (Convex setting or `DEEPGRAM_API_KEY`), calls `transcribeAudioWithDeepgram()`, returns `{ transcript, engine: "deepgram" }`. Never returns or logs raw API keys.
  - Public routes (`/`, `/about`, `/work`, `/resources`, `/api/skills`, etc.) read only visible/published records; custom skill categories added in Studio automatically group and appear on `/` and `/about` once marked visible.

---

### CLI-Verifiable Seams & Shared Interfaces
- `src/lib/deepgram.ts` — Pure Deepgram `/v1/listen` client (`transcribeAudioWithDeepgram({ bytes, mimeType, apiKey, language, fetchImpl })`), handling empty audio guards, HTTP errors (`401`/`429`/network), and transcript extraction without browser dependencies.
- `src/lib/skill-groups.ts` — Shared pure helper `groupSkillsByCategory(skills)` + `normalizeAnalyticsPath(rawPath)` + `formatRouteDisplay(path)` testable directly under Vitest.
- `src/server/content/content-service.ts`:
  - `normalizeAnalyticsPath` applied in both `trackPublicAnalyticsEvent` and `getAnalyticsSummaryAsAdmin`.
  - `getAnalyticsSummaryAsAdmin` computes `viewsPrevious7Days`, `dailyTrend30Days`, `pagesPerSession`, and `enquiryConversionRatePct`.
  - `transcribeAudioAsAdmin(accessToken, audioInput, deps)` enforces admin auth, resolves encrypted Deepgram key vs `DEEPGRAM_API_KEY`, and delegates to `src/lib/deepgram.ts`.
  - `getAdminOverviewBundleAsAdmin` (or `getIntegrationSettingsAsAdmin` + `getAnalyticsSummaryAsAdmin` included in `handleAdminListOverview`) powers the enriched Overview cockpit cleanly in one request.
- `src/components/ui/segmented-tabs.tsx` — Reusable `SegmentedTabs` replacing pill filters inside Admin.
- `src/components/ui/custom-datetime-picker.tsx` — Reusable `CustomDateTimePicker` (`mode="date" | "datetime"`).
- `src/components/ui/category-picker.tsx` — Reusable `CategoryPicker` (recommended presets + dynamic custom entries + inline `"Custom category..."` input).
- `src/components/admin/voice-dictation-button.tsx` — Reusable `VoiceDictationButton` (`MediaRecorder` -> `/api/admin/transcribe`).
- `src/components/admin/use-draft-autosave.ts` — Lightweight `localStorage`-backed form recovery hook so mobile composing survives accidental reloads.

---

### UI Craft & States
- **AppShell Layout (`AdminDashboard` + `SiteShell`):**
  - `SiteShell` checks `const isAdminRoute = pathname.startsWith("/dashboard") || pathname.startsWith("/admin");`. When `isAdminRoute` is true, it renders `{children}` cleanly with canvas tokens, **zero** public navbar, **zero** public footer, and **zero** public mobile bottom dock.
  - Inside `AdminDashboard`:
    - Top bar (`sticky top-0 z-30 h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 backdrop-blur-md`): left shows Studio emblem + active section title; right shows `Quick Idea`, `Refresh`, `View Live` link, and `ThemeToggle`.
    - Desktop sidebar (`w-[256px] shrink-0 hidden lg:flex lg:flex-col lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)] border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]`): independently scrollable `flex-1 overflow-y-auto p-3` nav list (with clean subtle count badges like `New` enquiries / `Drafts`), pinned bottom footer with `signed in as ...`, `Switch to Portfolio` (`/`), and `Sign Out`.
    - Right workspace (`flex-1 min-w-0 p-4 sm:p-6 pb-24 lg:pb-10`): scrolls natively without trapping focus or overflowing on `375px` viewports.
    - Mobile bottom dock (`lg:hidden fixed inset-x-0 bottom-0`): `Overview`, `Planner`, `Analytics`, `Social`, `More` (opens full studio directory + `Switch to Portfolio` + `Sign Out` bottom sheet with `overscroll-contain`).
- **Quiet Chrome & Token Consistency:**
  - All transitions strictly `< 300ms` with explicit property names (zero `transition-all`), `ease-[var(--ease-out-expo)]`, popovers opening from `scale(0.96)`, valid CSS variables (`--border-subtle`, `--border-strong`, `--status-danger`, `--accent-soft`), `tabular-nums` on every metric, and `>= 44px` (`min-h-11`) touch targets.
- **Required Interactive States:** Every panel maintains layout-matched loading skeletons, calm empty states with 1 clear CTA, inline field-level error alerts (for mic denied, missing Deepgram key, or validation errors), clean multiline overflow/scroll without horizontal bleed on `375px`, and persisted drafts.

---

### Observable Edge & Failure Cases
1. **Unauthenticated Voice Transcription / Overview Calls:** `POST /api/admin/transcribe` must return `401` before reading `formData()` or buffering audio bytes.
2. **Missing Deepgram Key or Mic Permission Denied:** If neither stored `deepgramApiKey` nor `DEEPGRAM_API_KEY` is configured, server returns `400 DEEPGRAM_NOT_CONFIGURED` with a direct action prompt to open `Settings & AI Keys`; if browser mic permission is denied or `MediaRecorder` is unsupported, `VoiceDictationButton` displays calm inline recovery instructions without throwing uncaught exceptions.
3. **Oversized or Empty Audio Recording:** Recordings >12 MB or <100 bytes reject cleanly with HTTP `400` and clear feedback.
4. **Analytics Root Route `"/"` & Trailing Slashes:** `normalizeAnalyticsPath` ensures `""` fails validation, `"/work/"` collapses cleanly to `"/work"`, and `"/"` renders explicitly as **`Home Page`** + `/`, eliminating visually blank rows in `Top Routes`.
5. **Custom Skill Category Created in Studio Shows on Public Site:** Creating a visible Skill under custom category `"LLM Evaluation"` persists to Convex (`v.string()`), renders on both `/` and `/about` under a clean `"LLM Evaluation"` card heading via `groupSkillsByCategory()`, and populates `CategoryPicker` automatically on subsequent edits.
6. **Custom DateTimePicker Timezone & Cancel Safety:** Clearing the picker passes `undefined` cleanly (without submitting `"Invalid Date"`), `Escape`/backdrop closes without mutating state, and partial PATCH updates preserve unrelated fields.

---

### Implementation Tasks
*(Sequenced cleanly across schema/libs → server/routes → UI shell & panels → verification & doc sync.)*

| ID | Task & Output | Depends On | Owned Scope / Forbidden Scope | CLI Acceptance Checks |
|---|---|---|---|---|
| T1 | Relax `skills.category` to `v.string()`, add `deepgramApiKeyEncrypted` / `deepgramKeyHint` to `integrationSettings` (`convex/schema.ts`, `convex/content.ts`), update `src/lib/schemas/{content,studio}.ts`, `src/lib/env.ts`, `src/lib/deepgram.ts`, and `src/lib/skill-groups.ts` + unit tests | — | **Owns:** `convex/schema.ts`, `convex/content.ts`, `src/lib/{env,deepgram,skill-groups}.ts`, `src/lib/schemas/{content,studio}.ts`, `src/lib/__tests__/{convex,deepgram-and-categories}.test.ts`, `.env.example`<br>**Leave untouched:** `src/app/**`, `src/components/**`, `src/server/**` | `pnpm test -- src/lib/__tests__/convex.test.ts src/lib/__tests__/deepgram-and-categories.test.ts` + `pnpm tsc --noEmit` |
| T2 | Extend `ContentRepository`, `ContentService`, & `api-handlers.ts`: Deepgram encrypted key management, `transcribeAudioAsAdmin` + `POST /api/admin/transcribe`, enriched `getAnalyticsSummaryAsAdmin` (`normalizeAnalyticsPath`, 30d trend, delta, conversion rate), enriched `overview` payload, plus service & route tests | T1 | **Owns:** `src/server/content/{content-repository,content-service,api-handlers}.ts`, `src/app/api/admin/transcribe/route.ts`, `src/server/content/__tests__/studio-v2-service.test.ts`, `src/app/api/content/__tests__/studio-routes.test.ts`<br>**Leave untouched:** `src/components/**`, public pages | `pnpm test -- src/server/content/__tests__/studio-v2-service.test.ts src/app/api/content/__tests__/studio-routes.test.ts` (strict `401` on unauth `/api/admin/transcribe`, Deepgram proxy, path normalization, enriched metrics) |
| T3 | Build reusable custom Studio UI primitives: `SegmentedTabs`, `CustomDateTimePicker` (`date` & `datetime`), `CategoryPicker` (preset + custom + discovered categories), `VoiceDictationButton` (`MediaRecorder` -> `/api/admin/transcribe`), and `useDraftAutosave` | T2 | **Owns:** `src/components/ui/{segmented-tabs,custom-datetime-picker,category-picker}.tsx`, `src/components/admin/{voice-dictation-button,use-draft-autosave}.tsx`<br>**Leave untouched:** `convex/**`, `src/server/**`, public pages | `pnpm tsc --noEmit` + RTL unit checks for picker/tabs/voice button states |
| T4 | Isolate `/dashboard` & `/admin/*` in `SiteShell`; rework `AdminDashboard` with dedicated top bar + independently scrollable desktop sidebar (`Sign Out` & `Switch to Portfolio` in footer) + 5-slot Mobile Admin Dock & `More` drawer; build new **Overview Cockpit**; wire `SegmentedTabs`, multiline Content Planner capture box, enriched `AnalyticsStudioPanel`, editable `SocialStudioPanel` (with `CustomDateTimePicker` + status filter), `CategoryPicker` across Skills/Resources/Projects, Deepgram Settings UI, & `VoiceDictationButton` across all writing fields; update `/` & `/about` dynamic skill grouping | T3 | **Owns:** `src/components/layout/site-shell.tsx`, `src/components/admin/**`, `src/app/{page,about/page}.tsx`<br>**Leave untouched:** `convex/**`, `src/server/**` | `pnpm test:coverage` (`>= 80%`, including updated `studio-ui.test.tsx` scanning against `<input type="date">`, `<input type="datetime-local">`, `border-[var(--border)]`, `transition-all`, `<select>`), `pnpm lint`, `pnpm tsc --noEmit`, `pnpm build` |
| T5 | Push Convex schema/functions (`pnpm exec convex dev --once`), run `graphify update .`, live `next start` smoke checks (`/` + `/about` + `/dashboard` + strict `401` on `/api/admin/transcribe`), update `context/{architecture,code-standards,progress-tracker,lessons}.md`, run `/verify` & independent `/review` (**PASS**) | T4 | **Owns:** `context/**`, `.graph/runs/dashboard-studio-v2.md`, `graphify-out/graph.json`, `memory.md` | All verification gates green + Convex synced + `/review` **PASS** |

---

### Verification Plan
1. `pnpm tsc --noEmit`, `pnpm lint`, `pnpm test:coverage` (`>= 80%` across lines/statements/functions), and `pnpm build`.
2. Automated structural scan in `src/components/admin/__tests__/studio-ui.test.tsx` verifying: zero `transition-all`, `<select>`, `type="date"`, `type="datetime-local"`, `type="search"`, `window.confirm`, `var(--danger)`, or `border-[var(--border)]` in `src/components/**`.
3. Convex push (`pnpm exec convex dev --once`), live route checks via `next start`, `graphify update .`, and fresh-context independent `/review` **PASS**.

---

### Recommendations & Open Decisions for Approval
In addition to everything you asked for, I recommend bundling these 3 small productivity upgrades inside this wave (included cleanly in T3–T4 unless you want any excluded):
1. **Unsaved Writing Auto-Recovery (`useDraftAutosave`):** Automatically saves in-progress text in Quick Idea Capture, Social Post Composer, and long Project/Insight drafts in browser storage so switching apps on mobile or refreshing never loses paragraphs you wrote or dictated.
2. **Edit Already-Queued Social Posts + Status Filter (`SegmentedTabs`):** Right now Social Studio lets you create/dispatch/delete queued posts, and our backend already has `PATCH /api/admin/social-posts/[id]`, so adding inline **Edit** and a **Draft / Scheduled / Manual Ready / Published** tab bar turns Social Studio into a complete scheduler.
3. **Inline Route Labels & Direct Deep Links in Analytics/Overview:** Clicking any `"New Enquiry"`, `"Pending CV"`, `"Draft"`, or `"Settings"` badge in the new Overview Cockpit jumps straight into that exact tab instead of requiring extra clicks.

**Open Decisions to Confirm (defaults proposed):**
1. Should `"FilterPills"` (rounded-full filter buttons) stay as-is on the **public** `/work` and `/resources` pages while we switch the **Admin Studio** completely to flat crisp `SegmentedTabs`, OR would you like `SegmentedTabs` everywhere? *(Default: flat `SegmentedTabs` inside Admin Studio, keep public `/work` & `/resources` clean FilterPills unless you prefer changing both.)*
2. Deepgram transcription works via **click-to-record → click-to-stop** (`POST /api/admin/transcribe` using your encrypted Deepgram API key cleanly on the server, works with any free Deepgram key without exposing credentials to the browser). Does that match how you expect the mic button to feel, or do you specifically want word-by-word live streaming while talking? *(Note: click-to-record + instant punctuation works reliably everywhere including iOS Safari and Vercel serverless without needing elevated Deepgram project-admin scopes!)*

Approve this blueprint (and let me know your preference on the 2 open questions) and I will start **T1** immediately!
