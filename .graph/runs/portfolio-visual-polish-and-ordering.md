# Run: portfolio-visual-polish-and-ordering
Blueprint: `context/blueprints/portfolio-visual-polish-and-ordering.md`
Approved Decisions: Option A (2 featured skill cards capped at 4 skills each, mobile-compact) + Option A (real screenshot for GraphFlow landing page; custom product cover for Icebreaker AI since it has no landing page).

| Task | Status | Notes |
|------|--------|-------|
| T1 | verified | Convex schema + functions deployed (`convex dev --once`); `sortOrder` + `showTestimonialsOnHome` unit tested |
| T2 | verified | Captured live `graphflow.png` screenshot + generated 14 bespoke 16:9 covers in `public/images/covers/`; synced live Convex |
| T3 | verified | `ThemeToggle` 44px height + 44px touch targets, Newsletter label, `ResourceVisualStage`, compact `WorkGallery`, `InsightsFeed`, Home Skills 2-card preview, conditional Testimonials |
| T4 | verified | Admin `↑`/`↓` reorder buttons on Projects/Insights/Resources + Testimonials homepage visibility toggle |
| T5 | verified | `pnpm tsc --noEmit`, `pnpm lint`, `pnpm test` (`112/112`), `pnpm build` (35/35 routes), `graphify update .` (`1,925` nodes) all green |
