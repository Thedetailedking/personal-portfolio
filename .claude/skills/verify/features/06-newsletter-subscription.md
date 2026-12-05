# Feature 6: Newsletter subscription

**Surface:** Web Application
**Trigger:** Visitor enters email on subscription form
**Expected Outcome:** Subscriber receives future newsletters

## Sub-features & Journey Steps
1. Validate email format
2. Add to Resend subscriber list
3. Send double‑opt‑in if configured

## Seed & Preconditions (Isolated State)
- Start from a clean, isolated test account/seed state (never mutate human dev data) and trigger: *Visitor enters email on subscription form*.

## How `/verify` Tests This Journey (Real Booted Runtime)
- **No Unit-Test Shortcut:** `/review` already ran `pnpm test` unit tests. Drive **Newsletter subscription** through the **real booted runtime / headless E2E harness** defined in `.agents/skills/verify/SKILL.md` (creating the reusable journey script first if one does not exist yet).
- Assert observable end-to-end outcomes, reload/re-query persistence, and zero runtime/console/server errors:
  - [ ] Subscriber appears in Resend dashboard
  - [ ] Unsubscribe link works

## Edge Cases & Gotchas (Never Weaken Checks to Force Green)
- Duplicate email ignored
- Invalid email shows error
