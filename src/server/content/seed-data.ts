import type {
  Enquiry,
  Insight,
  Project,
  Resource,
  Skill,
  Testimonial,
} from "@/lib/schemas/content";
export { OWNER_PROFILE } from "@/lib/site-profile";

export const SEED_SKILLS: Skill[] = [
  { id: "sk-1", name: "AI Product Architecture", category: "AI Products & Workflows", sortOrder: 1, isVisible: true },
  { id: "sk-2", name: "AI Guided Development", category: "AI Products & Workflows", sortOrder: 2, isVisible: true },
  { id: "sk-3", name: "Prompt Design & Testing", category: "AI Products & Workflows", sortOrder: 3, isVisible: true },
  { id: "sk-4", name: "Multiple AI Model Routing", category: "AI Products & Workflows", sortOrder: 4, isVisible: true },
  { id: "sk-5", name: "Voice & Document AI", category: "AI Products & Workflows", sortOrder: 5, isVisible: true },
  { id: "sk-6", name: "Practical AI Guardrails", category: "AI Products & Workflows", sortOrder: 6, isVisible: true },

  { id: "sk-7", name: "Product Conception & Planning", category: "Product & Web Development", sortOrder: 7, isVisible: true },
  { id: "sk-8", name: "Web Apps (Next.js & TypeScript)", category: "Product & Web Development", sortOrder: 8, isVisible: true },
  { id: "sk-9", name: "User Accounts & Access Control", category: "Product & Web Development", sortOrder: 9, isVisible: true },
  { id: "sk-10", name: "Offline Ready Web Apps", category: "Product & Web Development", sortOrder: 10, isVisible: true },
  { id: "sk-11", name: "Database & API Design", category: "Product & Web Development", sortOrder: 11, isVisible: true },
  { id: "sk-12", name: "Code Review & Quality Testing", category: "Product & Web Development", sortOrder: 12, isVisible: true },

  { id: "sk-13", name: "UI/UX & Interface Design", category: "UI/UX, Design & Positioning", sortOrder: 13, isVisible: true },
  { id: "sk-14", name: "Graphic Design & Visual Polish", category: "UI/UX, Design & Positioning", sortOrder: 14, isVisible: true },
  { id: "sk-15", name: "Mobile User Flows", category: "UI/UX, Design & Positioning", sortOrder: 15, isVisible: true },
  { id: "sk-16", name: "Product Messaging & Copywriting", category: "UI/UX, Design & Positioning", sortOrder: 16, isVisible: true },
  { id: "sk-17", name: "Digital Marketing Strategy", category: "UI/UX, Design & Positioning", sortOrder: 17, isVisible: true },
  { id: "sk-18", name: "Educational & Video Content", category: "UI/UX, Design & Positioning", sortOrder: 18, isVisible: true },

  { id: "sk-19", name: "Complete Workflow Automation", category: "Business Automation & Integrations", sortOrder: 19, isVisible: true },
  { id: "sk-20", name: "Online Payments & Billing (Paystack)", category: "Business Automation & Integrations", sortOrder: 20, isVisible: true },
  { id: "sk-21", name: "WhatsApp & Messaging Automation", category: "Business Automation & Integrations", sortOrder: 21, isVisible: true },
  { id: "sk-22", name: "Lead Research & Outreach Systems", category: "Business Automation & Integrations", sortOrder: 22, isVisible: true },
  { id: "sk-23", name: "Email & SMS Broadcast Pipelines", category: "Business Automation & Integrations", sortOrder: 23, isVisible: true },
  { id: "sk-24", name: "Third Party API Integrations", category: "Business Automation & Integrations", sortOrder: 24, isVisible: true },

  { id: "sk-hidden", name: "Internal Legacy Tool", category: "workflow_automation", sortOrder: 99, isVisible: false },
];

export const SEED_PROJECTS: Project[] = [
  {
    id: "proj-1",
    slug: "regi-church",
    title: "Regi Church",
    summary:
      "A church management and spiritual growth web app that brings attendance tracking, branch operations, online giving, and member messaging into one system that still works offline.",
    category: "Product Development",
    problem:
      "Churches and growing ministries often juggle messy spreadsheets, paper attendance sheets, disconnected messaging apps, and manual finance reports. That leads to missed member follow up and broken Sunday workflows whenever mobile data is weak. I built this from operational gaps I saw firsthand as a church member and ministry leader.",
    approach:
      "I conceived and architected a single Church OS that cleanly separates church administration (HQ, Regions, Branches, Departments, and Cells) from a private Personal Workspace for members. I designed it to keep working offline during Sunday services, enforce strict tenant isolation at the database level, and stay easy to use, directing AI coding agents through the build while personally reviewing code, testing features, and refining the interface.",
    technologies: ["Next.js", "TypeScript", "PostgreSQL / RLS", "InsForge", "Paystack", "IndexedDB / PWA"],
    implementation:
      "Built across 183 SQL migrations with 13 role presets, 58+ granular permissions, and strict PostgreSQL Row Level Security. Includes a custom Service Worker with a 7-domain IndexedDB offline sync engine, barcode and QR kiosk attendance, zero platform fee Paystack subaccount giving splits with AES-256-GCM encrypted credentials, email and SMS broadcasts (Amazon SES, Sendchamp, Resend), metered Deepgram Nova-2 voice transcription, and 110 Vitest/PGlite integration test files.",
    results:
      "Currently in active testing with 110 automated test files covering core workflows and database access rules, ready for live church onboarding.",
    screenshots: [],
    featured: true,
    status: "published",
    publishedAt: "2026-11-15T10:00:00.000Z",
    seoTitle: "Regi Church | Church OS Case Study | Augustine Ezekiel",
    seoDescription:
      "How Regi Church combines offline Sunday attendance, branch management, and Paystack giving in one web app.",
  },
  {
    id: "proj-2",
    slug: "graphflow",
    title: "GraphFlow",
    summary:
      "Turns a rough app idea or product document into a clean, validated starter workspace for AI coding tools so builders get structured, reliable code instead of messy output.",
    category: "AI Engineering",
    problem:
      "Builders and developers working with AI coding agents constantly run into messy code, forgotten rules across new chats, invented package names, and false done claims. Writing structured context files and workflow rules by hand for every new project takes hours and still misses edge cases.",
    approach:
      "I designed a 3-stage hybrid compiler instead of letting an AI freely generate 20+ files at once. Stage A asks a couple of focused clarifying questions and produces one Zod-validated project blueprint using the user's own AI keys. Stage B renders deterministic AGENTS.md rules, context docs, and 6 to 9 custom workflow skills. Stage C runs a 7-check static validator before exporting the ZIP workspace.",
    technologies: ["Next.js", "TypeScript", "Vercel AI SDK", "InsForge", "AES-256-GCM", "Vitest"],
    implementation:
      "Supports .docx, .pdf, and .md spec uploads, live model discovery and automatic failover across Groq, OpenAI, Anthropic, and custom gateways, automatic continuation for long JSON outputs, an encrypted server-side key vault (AES-256-GCM), saved workspaces with quick edits, a public 6-preset demo playground, and 8 Vitest test and evaluation suites.",
    results:
      "Built as a working product and technical showcase demonstrating how deterministic validation and structured agent workflows turn AI coding into a repeatable engineering process.",
    screenshots: [],
    featured: true,
    status: "published",
    publishedAt: "2026-11-28T10:00:00.000Z",
    seoTitle: "GraphFlow | AI Coding Workspace Compiler | Augustine Ezekiel",
    seoDescription:
      "Hybrid AI and deterministic compiler that generates validated starter workspaces for AI coding agents.",
  },
  {
    id: "proj-3",
    slug: "trajectory",
    title: "Trajectory",
    summary:
      "A career hub and living CV that searches for relevant jobs, uses those real listings to guide you on which portfolio projects to build next, and tailors clean PDF resumes with AI.",
    category: "AI Engineering",
    problem:
      "People breaking into tech or switching roles often build random portfolio projects that hiring managers ignore, while keeping their CVs, applications, and portfolio updates scattered across separate documents and wasting AI credits on job listings they do not qualify for.",
    approach:
      "I designed a 6-module Career Intelligence OS built around one evidence-backed profile. It searches across multiple job feeds daily, runs zero-cost eligibility filtering and skill matching first, and uses the real skills requested in those target jobs to recommend relevant projects you should build next. Gemini AI then handles tailored CV synthesis while keeping your public CV and portfolio continuously synced.",
    technologies: ["Next.js", "TypeScript", "Convex", "Gemini API", "React-PDF", "Vitest"],
    implementation:
      "Built a 24-hour Convex cron job radar polling 9 built-in job and ATS feeds plus custom URL and RSS sources, deterministic eligibility filtering across 24 skill groups, project recommendations tied directly to target job requirements, server-side ATS-safe Master and Tailored PDF CV generation (@react-pdf/renderer) with GitHub push auto-updates, live public CV and portfolio API endpoints, HMAC-SHA256 webhooks, SSRF protection, a privacy mode for screen sharing, and 6 Vitest suites.",
    results:
      "Built as a working career platform and capability showcase proving how deterministic rules and targeted AI work together to align your projects, CV, and job search.",
    screenshots: [],
    featured: true,
    status: "published",
    publishedAt: "2026-12-01T10:00:00.000Z",
    seoTitle: "Trajectory | Living CV & Career Intelligence OS | Augustine Ezekiel",
    seoDescription:
      "A career hub that searches real jobs, helps you build relevant projects for your target roles, and compiles tailored PDF CVs.",
  },
  {
    id: "proj-4",
    slug: "statustore",
    title: "Statustore",
    summary:
      "A WhatsApp storefront for status sellers giving merchants fast mobile catalogs, instant WhatsApp lead alerts, Paystack NGN billing, and an AI Sales Coach.",
    category: "Product Development",
    problem:
      "WhatsApp Status sellers across Nigeria and West Africa lose repeat buyers every 24 hours when status posts expire, have no permanent product catalog to share, and struggle to see which items actually attract buyer interest.",
    approach:
      "I designed a fast, single-page mobile storefront (/store/[slug]) built for everyday mobile networks that sends buyers straight into WhatsApp DMs to close sales. It pairs lightweight image delivery with real-time Meta WhatsApp Cloud API lead notifications and practical AI coaching.",
    technologies: ["Next.js", "TypeScript", "Supabase", "WhatsApp Cloud API", "Paystack", "OpenRouter"],
    implementation:
      "Implemented client-side Canvas image compression and dynamic Open Graph previews so WhatsApp link previews load cleanly, session stitching that triggers instant WhatsApp lead alerts, single-use verified review tokens, nightly analytics rollups, Paystack NGN billing tiers, and a streaming AI Sales Coach grounded in 30-day store metrics.",
    results:
      "Tested with an early group of merchants to validate the storefront to WhatsApp sales flow and gather real user feedback.",
    screenshots: [],
    featured: false,
    status: "published",
    publishedAt: "2026-10-12T10:00:00.000Z",
    seoTitle: "Statustore | WhatsApp Social Commerce SaaS | Augustine Ezekiel",
    seoDescription:
      "Fast mobile storefronts, instant WhatsApp lead alerts, Paystack billing, and an AI Sales Coach for status sellers.",
  },
  {
    id: "proj-5",
    slug: "easzy-os",
    title: "Easzy OS",
    summary:
      "A personal AI Content Operating System combining Deepgram voice capture, web research scraping, custom voice calibration, TipTap editing, and a launch campaign planner.",
    category: "AI Automation",
    problem:
      "Standard AI chats drift away from how you actually talk, repeat stale phrases, and force solo builders to jump between 4 or 5 separate tools just to capture ideas, draft posts for each platform, plan a launch, and keep a content calendar.",
    approach:
      "I built a personal Content OS around my own writing and content workflow, combining voice capture, guided AI interviews, adjustable tone and voice settings, and structured launch planning in one workspace.",
    technologies: ["Next.js", "Supabase", "Deepgram Nova-2", "OpenRouter", "TipTap", "Tailwind CSS"],
    implementation:
      "Implemented live browser audio capture transcribed with Deepgram Nova-2, SSRF-protected URL scraping, vision OCR style references, a voice style calibrator, repurposing for LinkedIn, YouTube Shorts, Instagram, and Substack with hook testing, a content calendar, a 5-tab campaign planner, and HMAC-SHA256 httpOnly session security.",
    results:
      "Working personal Content OS used as a daily workbench for voice-accurate drafting, platform repurposing, and campaign planning.",
    screenshots: [],
    featured: false,
    status: "published",
    publishedAt: "2026-09-20T10:00:00.000Z",
    seoTitle: "Easzy OS | Personal AI Content Operating System | Augustine Ezekiel",
    seoDescription:
      "Voice capture, style calibration, platform repurposing, and launch planning in one AI Content OS.",
  },
  {
    id: "proj-6",
    slug: "icebreaker-ai",
    title: "Icebreaker AI",
    summary:
      "Replaces fragile outreach automations with a website crawler and two-stage AI pipeline that turns CSV or Apollo lead lists into tailored LinkedIn openers and cold emails.",
    category: "Workflow Automation",
    problem:
      "Spreadsheet and no-code outreach workflows often miss key pages while crawling websites, fail silently on protected sites, waste API credits on duplicate leads, and offer no clean screen to review messages before sending.",
    approach:
      "I rebuilt the workflow as a Next.js and Convex web app where users bring their own AI keys, avoid duplicate emails across campaigns, rely on a 3-tier scraping fallback, and pair every prospect crawl with their offer profile to write natural LinkedIn openers and relevant cold emails.",
    technologies: ["Next.js", "TypeScript", "Convex", "Firecrawl", "Apify", "Multi-Provider LLMs"],
    implementation:
      "Built CSV column mapping and Apify Apollo imports, cross-campaign email deduplication, a Firecrawl to direct fetch to Scrape.do crawler with Markdown cleanup, a paced Convex background queue, two-stage research and copywriting across Anthropic, OpenAI, and OpenRouter, live progress tracking, and CSV export.",
    results:
      "Working outreach personalization app demonstrating resilient web scraping and reactive background processing.",
    screenshots: [],
    featured: false,
    status: "published",
    publishedAt: "2026-09-05T10:00:00.000Z",
    seoTitle: "Icebreaker AI | B2B Outreach Personalization | Augustine Ezekiel",
    seoDescription:
      "Website crawling and two-stage AI personalization for LinkedIn openers and cold emails.",
  },
  {
    id: "proj-draft",
    slug: "internal-draft-experiment",
    title: "Unpublished Draft Experiment",
    summary: "Internal draft project that must never appear to public visitors.",
    category: "AI Engineering",
    problem: "Draft problem statement for internal testing only.",
    approach: "Draft approach statement for internal testing only.",
    technologies: ["TypeScript"],
    implementation: "Draft implementation details.",
    results: "Draft results.",
    screenshots: [],
    featured: false,
    status: "draft",
  },
];

export const SEED_INSIGHTS: Insight[] = [
  {
    id: "ins-1",
    slug: "why-practical-ai-starts-with-evals",
    type: "article",
    title: "Why Practical AI Products Start With Deterministic Evals",
    summary:
      "Before tuning prompts or switching models, build a 20-case verification harness so every change is measured against real business edge cases.",
    body: [
      "Most AI prototypes fail in production for one simple reason: teams judge quality by eyeballing three happy-path prompts instead of measuring behavior across messy real-world inputs.",
      "When I build an AI feature for a business, the very first artifact is a small, repeatable evaluation suite—usually 15 to 30 real examples including malformed inputs, ambiguous requests, and policy edge cases.",
      "Once that suite runs in seconds from the command line, model upgrades, prompt edits, and schema changes stop being guesswork. You immediately know whether accuracy improved and whether latency or cost stayed inside budget.",
    ].join("\n\n"),
    tags: ["AI Engineering", "Evals", "Reliability"],
    status: "published",
    publishedAt: "2026-11-18T09:00:00.000Z",
  },
  {
    id: "ins-2",
    slug: "human-in-the-loop-beats-full-autonomy",
    type: "short_post",
    title: "Human-in-the-Loop Beats Fragile Full Autonomy",
    summary:
      "A 1-click approval step often delivers 90% of the time savings with 1% of the operational risk.",
    body: "Businesses rarely need an autonomous agent sending unreviewed emails or mutating financial records on day one. Give the team an AI system that prepares 95% of the work—extracted fields, structured summaries, or drafted replies—and let a human click Approve. Trust compounds fast when people stay in control.",
    tags: ["Product", "AI Automation"],
    status: "published",
    publishedAt: "2026-11-24T14:00:00.000Z",
  },
  {
    id: "ins-3",
    slug: "building-reliable-ai-workflows-video",
    type: "video",
    title: "Architecting Reliable AI Workflows With TypeScript & Zod",
    summary:
      "A concise walkthrough of validating LLM outputs, handling retries safely, and keeping external SDKs isolated behind clean adapters.",
    externalUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    platform: "YouTube",
    tags: ["TypeScript", "Zod", "Video"],
    status: "published",
    publishedAt: "2026-11-28T16:00:00.000Z",
  },
  {
    id: "ins-draft",
    slug: "unpublished-draft-note",
    type: "short_post",
    title: "Draft Note Never Shown Publicly",
    summary: "Draft summary that must stay hidden from visitors.",
    body: "Unpublished draft body content for testing server-side isolation.",
    tags: ["Draft"],
    status: "draft",
  },
];

export const SEED_RESOURCES: Resource[] = [
  {
    id: "res-1",
    title: "Structured AI Output Starter Kit (TypeScript + Zod)",
    description:
      "A clean, copy-ready repository demonstrating schema-validated LLM calls, retry logic, and deterministic Vitest evaluation tests.",
    category: "AI Engineering",
    type: "repository",
    accessUrl: "https://github.com",
    instructions: "Clone the repo, run pnpm install, and run pnpm test to see the evaluation harness in action.",
    status: "published",
  },
  {
    id: "res-2",
    title: "Practical AI Workflow Architecture Walkthrough",
    description:
      "Step-by-step video breakdown showing how to turn a repetitive manual business process into a dependable AI-assisted workflow.",
    category: "AI Automation",
    type: "video",
    accessUrl: "https://youtube.com",
    instructions: "Watch directly on YouTube—no signup required.",
    status: "published",
  },
  {
    id: "res-3",
    title: "AI Feature Readiness & Safety Checklist",
    description:
      "A practical pre-launch checklist covering input validation, fallback handling, latency budgets, and privacy boundaries for AI products.",
    category: "Product Development",
    type: "download",
    accessUrl: "https://github.com",
    instructions: "Open or download the checklist before shipping any AI-powered workflow to production.",
    status: "published",
  },
  {
    id: "res-hidden",
    title: "Hidden Internal Resource",
    description: "Must never be exposed on the public resources page.",
    category: "Internal",
    type: "tool",
    accessUrl: "https://example.com/private",
    status: "hidden",
  },
];

export const SEED_TESTIMONIALS: Testimonial[] = [];

export const SEED_ENQUIRIES: Enquiry[] = [];
