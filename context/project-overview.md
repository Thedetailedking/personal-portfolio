# Personal Portfolio Platform — Project Overview

> **Professional AI Engineer portfolio site**

This document owns durable product meaning, roles, business rules, observable workflows, edge cases, and scope boundaries. It scales dynamically to preserve every requirement in your specification. Full verbatim product wording, granular field lists, pricing, and locked discovery Q&A live in `context/source-spec.md` (consult selectively during `/architect` blueprinting or milestone `/review` rather than every routine turn). Feature-level implementation tasks belong in approved blueprints under `context/blueprints/`.

---

## 1. Product Purpose
A responsive web portfolio showcasing projects, skills, interactive journey, experience & education, insights, resources, and result-based 1-on-1 personal training offers with a private admin studio.

## 2. Problem Statement
Need a credible, self‑managed site to display expertise, collect enquiries, and manage content without custom code.

## 3. Target Users & Roles
### Visitor
Employers, recruiters, and businesses browsing public content.

**Primary Goals:**
- Learn about the professional
- View projects
- Read insights
- Access resources
- Submit enquiries

### Administrator
Owner managing content, enquiries, and settings.

**Primary Goals:**
- Create and edit portfolio items
- Handle mentorship enquiries
- Send newsletters
- Configure SEO and analytics

## 4. Core Product Workflows & Observable Acceptance Contracts
### 1. Public site navigation
- **Trigger:** Visitor loads any public page
- **Steps:**
  1. Render page via Next.js
  2. Fetch data from Convex via server services
  3. Apply SEO metadata
- **Expected Outcome:** Visitor sees fast, SEO‑friendly content
- **Observable Edge & Failure Cases:**
  - Missing image fallback
  - Invalid slug redirects to 404
- **Testable Acceptance Checks:**
  - [ ] All pages load <2 s
  - [ ] 404 page appears for unknown routes

### 2. Global search
- **Trigger:** Visitor submits search query
- **Steps:**
  1. Call Convex search indexes via server search endpoint
  2. Render ranked results
  3. Link to content pages
- **Expected Outcome:** Visitor receives relevant results across all types
- **Observable Edge & Failure Cases:**
  - Empty query returns no results message
  - Special characters are escaped
- **Testable Acceptance Checks:**
  - [ ] Results include correct content type labels
  - [ ] Search returns within 500 ms

### 3. Enquiry submission
- **Trigger:** Visitor submits mentorship or org form
- **Steps:**
  1. Validate input
  2. Store record in Convex
  3. Send notification via Resend
- **Expected Outcome:** Administrator receives email alert
- **Observable Edge & Failure Cases:**
  - Spam protection blocks bots
  - Email delivery failure logs error
- **Testable Acceptance Checks:**
  - [ ] Enquiry appears in admin dashboard
  - [ ] Resend email delivered

### 4. Admin authentication
- **Trigger:** Administrator enters email/password
- **Steps:**
  1. Validate credentials against Convex admin store (`scrypt`)
  2. Issue session cookie
  3. Redirect to dashboard
- **Expected Outcome:** Secure access to private UI
- **Observable Edge & Failure Cases:**
  - Incorrect password shows generic error
  - Rate limit on failed attempts
- **Testable Acceptance Checks:**
  - [ ] Valid login grants dashboard access
  - [ ] Invalid login denied

### 5. Content creation & publishing
- **Trigger:** Administrator saves or schedules a draft
- **Steps:**
  1. Validate fields with Zod
  2. Store version in Convex
  3. Trigger optional publish webhook
- **Expected Outcome:** Content appears publicly at scheduled time
- **Observable Edge & Failure Cases:**
  - Scheduling in past publishes immediately
  - Draft remains hidden
- **Testable Acceptance Checks:**
  - [ ] Published item visible on site
  - [ ] Scheduled item appears at correct time

### 6. Newsletter subscription
- **Trigger:** Visitor enters email on subscription form
- **Steps:**
  1. Validate email format
  2. Add to Resend subscriber list
  3. Send double‑opt‑in if configured
- **Expected Outcome:** Subscriber receives future newsletters
- **Observable Edge & Failure Cases:**
  - Duplicate email ignored
  - Invalid email shows error
- **Testable Acceptance Checks:**
  - [ ] Subscriber appears in Resend dashboard
  - [ ] Unsubscribe link works

## 5. Domain & Business Rules
- Only authenticated admin can mutate any data.
- CV files are stored privately and never exposed publicly.
- Draft content is never served to visitors.
- Email notifications must include sender verification.
- Search queries are rate‑limited per IP.

## 6. Explicit Assumptions & Open Questions (Confirm Before Locking In)
- Resend API keys will be provisioned before deployment.
- Convex storage quota is sufficient for initial media assets.
- Vercel Analytics provides required visitor metrics without extra setup.
- Social platform tokens will be manually entered by admin.

## 7. Scope Boundaries

### In Scope (v1)
- Home, About, Work, Insights, Resources, Mentorship, Contact pages
- Admin dashboard with content CRUD
- CV upload and approval workflow
- Convex‑backed data models, built-in file storage, and search API
- Email notifications via Resend
- Newsletter management
- Global search across all public entities
- SEO fields and sitemap generation
- Vercel Analytics integration
- Responsive design using shadcn/ui

### Explicit Non-Goals (Out of Scope for v1)
- Public user accounts or login
- Automated video analytics collection
- Multi‑tenant admin support
- Full social media auto‑publishing beyond text/image
- Course or e‑commerce functionality

> Do not invent product features outside the approved scope above without an explicit user decision.
