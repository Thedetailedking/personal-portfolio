# Feature 4: Admin authentication

**Surface:** Web Application
**Trigger:** Administrator enters email/password
**Expected Outcome:** Secure access to private UI

## Sub-features & Journey Steps
1. Validate credentials against Convex admin store (`scrypt`)
2. Issue session cookie
3. Redirect to dashboard

## Seed & Preconditions (Isolated State)
- Start from a clean, isolated test account/seed state (never mutate human dev data) and trigger: *Administrator enters email/password*.

## How `/verify` Tests This Journey (Real Booted Runtime)
- **No Unit-Test Shortcut:** `/review` already ran `pnpm test` unit tests. Drive **Admin authentication** through the **real booted runtime / headless E2E harness** defined in `.agents/skills/verify/SKILL.md` (creating the reusable journey script first if one does not exist yet).
- Assert observable end-to-end outcomes, reload/re-query persistence, and zero runtime/console/server errors:
  - [ ] Valid login grants dashboard access
  - [ ] Invalid login denied

## Edge Cases & Gotchas (Never Weaken Checks to Force Green)
- Incorrect password shows generic error
- Rate limit on failed attempts
