# Personal Portfolio Platform — Verbatim Source Specification & Locked Decisions

> **Selective Reference Archive — Do NOT Load on Every Routine Turn**
>
> This file preserves the user's exact original specification, confirmed discovery choices, and subsequent refinements verbatim so fine-grained details (exact copy, pricing, form fields, acceptance tables, and edge cases) are never lost to summarization.
> - **When to read:** Consult the relevant section(s) selectively when `/architect` drafts a new phase or feature blueprint in `context/blueprints/`, when `/review` audits milestone requirement completeness, or when resolving an ambiguity not spelled out in `context/project-overview.md`.
> - **Authority rule:** Where later user instructions, approved blueprints, `context/*` architecture rules, or the **Locked Discovery Decisions / Refinements** below conflict with the raw original specification text, the newer locked decision wins.

---

## 1. Locked Discovery Decisions (Override Conflicting Original Spec Text)
> **Updated User Decision (2026-12-05 — Overrides Decisions #1 & #7 Below):** User hit InsForge's 2-project account limit and explicitly directed migrating the backend database, built-in file storage, search indexes, and admin session store to **Convex**. All active architecture and code now use **Convex** (`convex/schema.ts`, `src/lib/convex.ts`).

1. **Backend & Database** — Which managed backend platform should power the site’s data, authentication and APIs?
   - **Chosen:** InsForge
   - **Explicitly Rejected (Do Not Use):** Supabase | Convex | Python FastAPI
2. **Media & File Storage** — Where will uploaded images, resource files, and CVs be stored?
   - **Chosen:** Built‑in storage from chosen backend
   - **Explicitly Rejected (Do Not Use):** Cloudflare R2 | AWS S3 | Cloudinary
3. **Email & Newsletter** — Which email service should handle contact form notifications and newsletter delivery?
   - **Chosen:** Resend
   - **Explicitly Rejected (Do Not Use):** Mailgun | SendGrid
4. **Site Analytics** — Which analytics tool should track visitors, content performance, and video metrics?
   - **Chosen:** Vercel Analytics
   - **Explicitly Rejected (Do Not Use):** Plausible | PostHog | Google Analytics
5. **Admin Authentication** — How should the administrator log in to the private dashboard?
   - **Chosen:** Email & Password
   - **Explicitly Rejected (Do Not Use):** Magic Link | Social OAuth (Google)
6. **Front‑End Stack** — Which front‑end framework should power the public site and admin dashboard?
   - **Chosen:** Next.js + TypeScript + shadcn/ui
   - **Explicitly Rejected (Do Not Use):** Remix + TypeScript | Astro + React
7. **Site‑wide Search** — How should global search across projects, articles, resources, and videos be implemented?
   - **Chosen:** InsForge built‑in search API
   - **Explicitly Rejected (Do Not Use):** Algolia (free tier) | Client‑side filter only

## 2. Original Verbatim Specification

# Product Requirements Document (PRD)
## Personal Portfolio & Professional Brand Platform

**Version:** 1.1 — Compressed PRD  
**Status:** Product definition  
**Initial hosting:** Vercel Free Tier  
**Primary language:** English

## 1. Product Vision

Build a professional personal-brand website positioning its owner as an **AI Engineer & Product Developer building practical AI-powered products and business solutions.**

The platform combines a professional portfolio, content publishing system, resource library, mentorship enquiry experience and private administration dashboard.

Its primary audiences have equal priority:

- **Employers and recruiters:** Evaluate professional capabilities, experience and projects.
- **Businesses and organizations:** Explore AI implementation, automation and software development opportunities.

The experience must be professional, simple, responsive and easy to navigate.

## 2. Product Objectives

1. Establish a credible professional identity.
2. Showcase projects, technical capabilities and achievements.
3. Attract employment and business opportunities.
4. Publish articles, short posts and externally hosted videos.
5. Share free resources and tools.
6. Offer paid personal mentorship.
7. Manage professional enquiries and testimonials.
8. Distribute supported content to social platforms.
9. Build an audience through optional newsletters.
10. Measure website, content and video performance.

## 3. Information Architecture

Proposed public navigation:

| Page | Purpose |
|---|---|
| Home | Professional introduction and featured content |
| About | Background, expertise and achievements |
| Work | Project gallery and case studies |
| Insights | Articles, short posts and videos |
| Resources | Free tools, repositories and materials |
| Mentorship | Personal mentorship offering |
| Contact | General and professional enquiries |

Social links should also appear in relevant sections and the footer.

## 4. Public Website Requirements

### 4.1 Homepage and About

The homepage should communicate the owner's professional positioning immediately.

Proposed homepage order:
1. Professional introduction.
2. Featured projects.
3. Skills and capabilities.
4. Latest insights.
5. Free resources.
6. Mentorship and professional engagements.
7. Testimonials.
8. Contact invitation.

The About page should present a concise professional story covering background, journey into software development and AI, expertise, problem-solving approach, experience and achievements. It should not simply reproduce the CV.

### 4.2 Skills and Capabilities

Present capabilities in organized categories, including relevant areas such as AI engineering, AI automation, software/product development and workflow automation.

The administrator must be able to create, edit, reorder and hide skills.

### 4.3 Projects and Case Studies

Display projects in a filterable gallery. Each preview contains a title, short description, cover image and category.

Each project opens a detailed case study containing:
- Problem addressed.
- Approach taken.
- Technologies used.
- Implementation.
- Results and outcomes.
- Screenshots or visual demonstrations.
- Live project link, where available.

Projects without public live links must remain presentable through approved case studies and visuals.

Project administration must support creation, editing, drafts, publishing, archiving, categories, images and SEO configuration.

### 4.4 Insights

Use one chronological feed with filters: **All, Articles, Short Posts and Videos.**

Articles and short posts are created and published on the website, each with its own URL.

Videos are externally hosted. Store their URLs and display information, not video files. Retrieve available thumbnails/previews or allow manual thumbnail configuration. Clicking a video opens its original platform.

### 4.5 Free Resources

Three resources are already available for initial publication. Supported resource types include:
- Explanatory videos.
- GitHub repositories and downloadable code.
- Downloadable materials.
- Externally hosted applications and tools.

Each resource supports a title, description, category, type, preview, access URL, optional instructions and publication status.

Visitors access resources through their configured destinations without mandatory newsletter subscription.

### 4.6 Mentorship and Organizational Engagements

**Personal mentorship: ₦100,000 per person.**

The offering includes personal guidance, weekly live teaching and mentorship meetings, guidance tailored to participants' individual fields and development goals, and access to a designated communication group/platform after payment confirmation.

Workflow: visitor submits mentorship enquiry → administrator receives notification and reviews submission → administrator contacts the individual → payment is discussed and confirmed → participant is onboarded.

The website collects enquiries; payment processing and onboarding are currently handled manually. Do not introduce a separate group mentorship class offering.

Schools, companies and other organizations can enquire about staff training, organizational mentorship, AI implementation, software development and other professional engagements. No fixed organizational pricing is displayed; requirements and pricing are discussed privately.

Courses remain a possible future offering, not a confirmed launch feature.

### 4.7 Testimonials, Contact and Search

Testimonials may come from individuals, companies, organizations, clients and collaborators. Each supports the person's name, role, organization, testimonial, optional image/logo and publication status.

Provide separate enquiry forms for:
- Personal mentorship.
- Organizational engagements.
- General contact.

Submissions must be stored and generate email notifications.

Global search must cover projects, case studies, articles, short posts, resources and videos. Results must identify content type and link to the relevant page.

### 4.8 Newsletter

Provide optional email subscription, subscriber management, newsletter publishing and unsubscribe functionality. Newsletters may announce articles, resources, projects and other updates. Subscription must not be required to access public content.

## 5. Content Publishing and Social Distribution

### 5.1 Website-first publishing

The website is the primary publishing destination. The administrator can create, edit, preview, save drafts, publish immediately, schedule future publication and archive content.

Content can remain exclusive to the website or be distributed to selected connected accounts.

### 5.2 Social platforms

Target integrations:
- LinkedIn.
- Facebook.
- X.
- YouTube.
- Instagram.
- TikTok.

For supported text and image content, the administrator selects destination accounts and publishes immediately or schedules distribution. Account connections, publishing status and platform-specific formatting must be managed through the dashboard.

**Video publishing is manual:** publish videos directly on their external platforms, then add the URL to the website for thumbnail/preview display. No website video storage or automated video distribution is required.

All integrations must respect official API permissions, account requirements, publishing restrictions and platform-specific capabilities. Where automation is unavailable, communicate the limitation clearly.

## 6. Private Administration Dashboard

### 6.1 Access and Profile

Initially support one private administrator account, with architecture extensible to additional administrators. Public visitors do not need accounts.

The administrator manages professional information, profile images, skills, experience, achievements, visibility settings and social links.

### 6.2 CV Import

Allow private CV upload and extraction of experience, education, skills and project information. Present extracted data for review, editing and explicit approval before updating the public profile.

Uploaded CV files and unapproved information remain private. **Public CV downloads are excluded.**

### 6.3 Management Modules

The dashboard must provide:
- **Projects:** Create, edit, categorize, publish, archive and manage case studies and images.
- **Content:** Manage articles, short posts and video entries, drafts, previews, scheduling and SEO.
- **Resources:** Add, edit, publish and hide external resources.
- **Social accounts:** Connect/disconnect supported accounts, select destinations and review publishing status.
- **Enquiries:** View submissions, contact details, enquiry type and date; track as New, Contacted or Completed.
- **Testimonials:** Create, edit, publish, hide and delete.
- **Newsletter:** Manage subscribers and publications.
- **SEO:** Configure metadata and visibility.
- **Analytics:** Review website, content, enquiry and video performance.

## 7. Analytics and Reporting

Provide a consolidated dashboard covering:

| Area | Metrics |
|---|---|
| Website | Visitors, page views, popular pages and traffic trends |
| Projects | Views, popularity and performance over time |
| Content | Article views and popular content |
| Resources | Access activity and popular resources |
| Enquiries | Total, new, categorized and status distribution |
| Videos | Platform, views and other available performance metrics |

**Initial video analytics:** allow manual entry of video title, platform, URL, view count, other useful metrics and recording date. Aggregate entries and enable performance comparisons.

**Future enhancement:** retrieve available metrics automatically through supported platform APIs. Manual editing must remain available.

## 8. SEO and Technical Requirements

SEO controls must support page titles, meta descriptions, URL slugs, social-sharing images and indexing controls for pages, projects, articles, short posts and resources. Include automatic sitemap generation and structured metadata where appropriate.

Initial deployment uses Vercel Free Tier and its provided subdomain. Support future custom-domain connection without major application reconstruction.

The final technology stack, database, storage, email provider and analytics solution remain subject to technical evaluation. Prefer suitable free or low-cost services while assessing usage limits, reliability, security, migration and future costs.

Keep the architecture modular across public website, administration, authentication, database, storage, content management, integrations and analytics.

## 9. Security, Privacy and Experience

Requirements:
- Secure administrator authentication and authorization on all administrative operations.
- Private CV storage and protected enquiry information.
- Secure API credentials and social tokens.
- Input validation, content sanitization and public-form spam protection.
- No public access to unpublished drafts or administrative information.
- Appropriate error handling and reliable data handling.
- Responsive, accessible and performant mobile and desktop experiences.

Prioritize clear information and simple workflows over excessive animation or unnecessary interface complexity.

## 10. MVP and Future Scope

**Initial product scope:**
- Homepage, About, skills and capabilities.
- Project gallery, categories and case studies.
- Insights, external video previews and free resources.
- Testimonials and separate enquiry forms.
- Private admin dashboard and profile management.
- CV extraction with approval and no public downloads.
- Content management, SEO and initial Vercel deployment.

**Additional planned capabilities:**
- Social account integrations and supported text/image publishing.
- Immediate and scheduled distribution.
- Newsletter and subscriber management.
- Global search.
- Website, content and enquiry analytics.
- Manual video metrics.
- Mentorship and organizational enquiry management.

**Future enhancements:** automated video analytics, expanded social integrations, custom domain, additional administrators, more advanced reporting and possible course pages/products.

Final implementation phases and MVP boundaries must be validated against feasibility, cost and integration restrictions.

## 11. Acceptance Criteria

The product must demonstrate that:

1. Visitors can understand the professional positioning and explore the About page.
2. Projects can be browsed, filtered and opened as detailed case studies.
3. Insights display articles, short posts and external videos with working previews/links.
4. Visitors can access published resources through their configured destinations.
5. Separate enquiry forms submit successfully, store records and trigger notifications.
6. The administrator can manage enquiries and statuses.
7. CV information can be extracted, reviewed and approved without exposing the original CV or enabling public downloads.
8. Content can be drafted, previewed, published and scheduled.
9. Supported social accounts can receive selected text/image content, immediately or on schedule.
10. Video entries can be managed through external URLs without video uploads.
11. Testimonials, resources, projects, skills and social links can be administered.
12. Search covers all specified content types.
13. Newsletter subscription and unsubscribe workflows function.
14. Website and content analytics are available; manual video metrics can be entered and aggregated.
15. SEO metadata and indexing controls are configurable.
16. Unpublished and private information remains protected.
17. The website is responsive and usable on mobile and desktop.

## 12. Risks, Dependencies and Open Questions

**Risks/dependencies:** Social APIs differ in permissions and publishing capabilities; video preview availability varies; free-tier hosting, storage, email and analytics have limits; some video metrics may not be API-accessible; CV extraction can contain errors and requires approval.

**Open decisions before implementation:**
1. Final frontend, backend and database stack.
2. Storage and email providers.
3. Verified publishing capabilities for each target social platform.
4. Analytics provider or self-hosted approach.
5. Exact fields for each enquiry form.
6. Additional video metrics beyond views.
7. Default public-profile visibility rules.
8. Final navigation labels and page layouts.
9. Final MVP boundary after feasibility and cost evaluation.

## 13. Product Success

The platform should enable the owner to establish professional credibility, demonstrate practical work, attract relevant opportunities, publish and manage content without code changes, distribute supported content, share resources, manage enquiries and mentorship, grow an audience and understand website/content performance.

**Guiding principle:** Build a professional portfolio first, make publishing and administration manageable, and add automation and commercial capabilities without unnecessarily complicating the initial product.
