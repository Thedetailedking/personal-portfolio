# Graph Run — Backend Migration: InsForge to Convex

- **Blueprint:** `context/blueprints/backend-migration-insforge-to-convex.md`
- **Status:** `verified`
- **Started:** 2026-12-05
- **Completed:** 2026-12-05

## Task Board

| ID | Task | Depends On | State | Attempts | Notes |
|---|---|---|---|---:|---|
| T1 | Swap packages & remove InsForge artifacts | — | `verified` | 1 | `@insforge/sdk`, `insforge/`, `src/lib/insforge.ts` removed; `convex@1.51.1` installed |
| T2 | Author Convex schema & backend functions | T1 | `verified` | 2 | Enforced `assertServerSecret` on every query and mutation in `convex/auth.ts` & `convex/content.ts` |
| T3 | Build Convex env config, adapter, crypto helpers & repository | T2 | `verified` | 2 | Added behavioral tests for `createConvexAuthProvider` & `ConvexContentRepository`, stripped internal Convex keys (`_id`, `_creationTime`, `externalId`); 35/35 tests, `90.99%` lines |
| T4 | Sync durable context docs, Graphify AST index & independent `/review` | T3 | `verified` | 2 | Zero InsForge hits across active `context/*.md`; Graphify 931 nodes |

## Independent `/review` & Trust Ratchet
- Initial `/review` returned `PASS WITH ISSUES` (1 Major: unfiltered read queries in `convex/content.ts`; 1 Moderate: adapter wiring tests; 2 Minor: residual `build-plan.md` lines & Convex internal metadata keys).
- All 4 findings repaired in 1 attempt: 35/35 tests pass (`89.05%` stmts, `83.54%` branches, `84.9%` funcs, `90.99%` lines), `pnpm lint`, `pnpm tsc --noEmit`, and `pnpm build` all exit 0.
- Compounding Trust Ratchet applied: structural test in `src/lib/__tests__/convex.test.ts` scans every exported Convex query/mutation and fails if `assertServerSecret(args.serverSecret)` is missing; lesson recorded in `context/lessons.md`.
