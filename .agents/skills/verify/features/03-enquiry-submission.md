# Feature 3: Enquiry submission

**Surface:** Web Application
**Trigger:** Visitor submits mentorship or org form
**Expected Outcome:** Administrator receives email alert

## Sub-features & Journey Steps
1. Validate input
2. Store record in InsForge
3. Send notification via Resend

## Seed & Preconditions (Isolated State)
- Start from a clean, isolated test account/seed state (never mutate human dev data) and trigger: *Visitor submits mentorship or org form*.

## How `/verify` Tests This Journey (Real Booted Runtime)
- **No Unit-Test Shortcut:** `/review` already ran `pnpm test` unit tests. Drive **Enquiry submission** through the **real booted runtime / headless E2E harness** defined in `.agents/skills/verify/SKILL.md` (creating the reusable journey script first if one does not exist yet).
- Assert observable end-to-end outcomes, reload/re-query persistence, and zero runtime/console/server errors:
  - [ ] Enquiry appears in admin dashboard
  - [ ] Resend email delivered

## Edge Cases & Gotchas (Never Weaken Checks to Force Green)
- Spam protection blocks bots
- Email delivery failure logs error
