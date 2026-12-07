# Feature 1: Public site navigation

**Surface:** Web Application
**Trigger:** Visitor loads any public page
**Expected Outcome:** Visitor sees fast, SEO‑friendly content

## Sub-features & Journey Steps
1. Render page via Next.js
2. Fetch data from Convex backend via server services
3. Apply SEO metadata

## Seed & Preconditions (Isolated State)
- Start from a clean, isolated test account/seed state (never mutate human dev data) and trigger: *Visitor loads any public page*.

## How `/verify` Tests This Journey (Real Booted Runtime)
- **No Unit-Test Shortcut:** `/review` already ran `pnpm test` unit tests. Drive **Public site navigation** through the **real booted runtime / headless E2E harness** defined in `.agents/skills/verify/SKILL.md` (creating the reusable journey script first if one does not exist yet).
- Assert observable end-to-end outcomes, reload/re-query persistence, and zero runtime/console/server errors:
  - [ ] All pages load <2 s
  - [ ] 404 page appears for unknown routes

## Edge Cases & Gotchas (Never Weaken Checks to Force Green)
- Missing image fallback
- Invalid slug redirects to 404
