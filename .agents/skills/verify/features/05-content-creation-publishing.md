# Feature 5: Content creation & publishing

**Surface:** Web Application
**Trigger:** Administrator saves or schedules a draft
**Expected Outcome:** Content appears publicly at scheduled time

## Sub-features & Journey Steps
1. Validate fields with Zod
2. Store version in InsForge
3. Trigger optional publish webhook

## Seed & Preconditions (Isolated State)
- Start from a clean, isolated test account/seed state (never mutate human dev data) and trigger: *Administrator saves or schedules a draft*.

## How `/verify` Tests This Journey (Real Booted Runtime)
- **No Unit-Test Shortcut:** `/review` already ran `pnpm test` unit tests. Drive **Content creation & publishing** through the **real booted runtime / headless E2E harness** defined in `.agents/skills/verify/SKILL.md` (creating the reusable journey script first if one does not exist yet).
- Assert observable end-to-end outcomes, reload/re-query persistence, and zero runtime/console/server errors:
  - [ ] Published item visible on site
  - [ ] Scheduled item appears at correct time

## Edge Cases & Gotchas (Never Weaken Checks to Force Green)
- Scheduling in past publishes immediately
- Draft remains hidden
