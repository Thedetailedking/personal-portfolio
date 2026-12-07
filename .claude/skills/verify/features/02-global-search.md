# Feature 2: Global search

**Surface:** Web Application
**Trigger:** Visitor submits search query
**Expected Outcome:** Visitor receives relevant results across all types

## Sub-features & Journey Steps
1. Call Convex search endpoint (`GET /api/search`)
2. Render ranked results
3. Link to content pages

## Seed & Preconditions (Isolated State)
- Start from a clean, isolated test account/seed state (never mutate human dev data) and trigger: *Visitor submits search query*.

## How `/verify` Tests This Journey (Real Booted Runtime)
- **No Unit-Test Shortcut:** `/review` already ran `pnpm test` unit tests. Drive **Global search** through the **real booted runtime / headless E2E harness** defined in `.agents/skills/verify/SKILL.md` (creating the reusable journey script first if one does not exist yet).
- Assert observable end-to-end outcomes, reload/re-query persistence, and zero runtime/console/server errors:
  - [ ] Results include correct content type labels
  - [ ] Search returns within 500 ms

## Edge Cases & Gotchas (Never Weaken Checks to Force Green)
- Empty query returns no results message
- Special characters are escaped
