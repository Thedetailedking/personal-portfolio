# Personal Portfolio Platform — Library & Provider Guidance

Answers what external libraries and providers **Personal Portfolio Platform** uses, and what rules apply when integrating or adding dependencies.

---

## 1. Approved Stack Packages

| Package | Role in Project | Documentation Reference |
|---|---|---|
| `next` (`16.5.x`) | Full-stack React 19 framework with App Router & `src/proxy.ts` | https://nextjs.org/docs |
| `convex` (`1.51.x`) | Convex backend database, built-in file storage, search indexes & server functions (`src/lib/convex.ts`, `convex/`) | https://docs.convex.dev |
| `zod` (`4.6.x`) | Runtime schema validation at every API and form boundary | https://zod.dev |
| `tailwindcss` (`4.3.x`) + `@tailwindcss/postcss` | CSS-first utility styling (`@import "tailwindcss";`) | https://tailwindcss.com/docs |
| `lucide-react` (`1.87.x`) | Consistent 1.75px line-icon set (zero raw emojis as UI icons) | https://lucide.dev |
| `vitest` (`5.1.x`) + `@testing-library/react` | Fast CLI unit & component testing with ≥80% coverage | https://vitest.dev |
| `shadcn/ui` | Accessible component primitives styled with `context/ui-tokens.md` | https://ui.shadcn.com |
| `resend` (`6.42.x`) | Transactional email & newsletter delivery behind `src/lib/email.ts` (installed in Phase 3) | https://resend.com/docs |
| `@vercel/analytics` (`2.0.x`) | Client-side analytics tracking mounted in `src/app/layout.tsx` (installed in Phase 4) | https://vercel.com/docs/analytics |

> **Verify Before Installing (Self-Healing Rule):** Treat the package names above as **suggested starting packages**, not unverified literals. Before installing any package for the first time (Phase 1 scaffold or any new integration), check the live package registry or official documentation to confirm the exact current official package name, install command, and recommended setup. If a package was renamed, deprecated, or replaced by a newer official SDK, install the current official package and update this table in `context/library-docs.md` in the same task. Do not swap core vendor/stack choices (e.g., database, auth, or hosting provider) without an explicit user decision.

## 2. Provider Adapter Boundaries
- **Resend** → keep provider-specific SDK payloads inside `src/lib/email.ts` so domain code depends on project-owned interfaces.
- **Vercel Analytics** → keep provider-specific SDK payloads inside `src/app/layout.tsx` so domain code depends on project-owned interfaces.
- **Social Platforms** → keep provider-specific SDK payloads inside `src/app/dashboard/social.tsx` so domain code depends on project-owned interfaces.

## 3. Companion Agent Skills

| Skill | Install Command | Purpose |
|---|---|---|
| **Graphify** | `npx skills add safishamsi/graphify` | Zero-credit AST knowledge graph |
| **Ponytail** | `npx skills add DietrichGebert/ponytail` | Feature behavior memory |

## 4. Dependency Policy (Before Adding Any Package)
1. Check whether the language standard library or an already-installed package solves the problem cleanly.
2. Confirm the dependency is genuinely necessary (never add packages for trivial 10-line helpers).
3. Verify compatibility with **Next.js** and current stable release docs.
4. Surface new production dependencies in the `/architect` blueprint for approval before installing.

## 5. Version & Documentation Accuracy Policy
- Do **not** copy outdated API signatures, config flags, legacy filenames, or package versions from old tutorials or unverified model memory.
- When an implementation depends on external SDK behavior or framework conventions, verify against the installed package types/docs or current official documentation first.
- Whenever you discover an outdated package name, config filename, or framework convention in `context/library-docs.md`, `context/architecture.md`, or `context/build-plan.md`, heal the owning `context/` file in the same wave so future agent turns stay current.
