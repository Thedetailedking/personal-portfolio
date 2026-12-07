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
    coverImage: "/images/covers/regi-church.svg",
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
    coverImage: "/images/covers/graphflow.png",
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
    liveUrl: "https://graphflow-lake.vercel.app/",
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
    coverImage: "/images/covers/trajectory.svg",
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
    coverImage: "/images/covers/statustore.svg",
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
    coverImage: "/images/covers/easzy-os.svg",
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
    coverImage: "/images/covers/icebreaker-ai.svg",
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
    liveUrl: "https://icebreaker-generator-six.vercel.app/register",
    featured: false,
    status: "published",
    publishedAt: "2026-09-05T10:00:00.000Z",
    seoTitle: "Icebreaker AI | B2B Outreach Personalization | Augustine Ezekiel",
    seoDescription:
      "Website crawling and two-stage AI personalization for LinkedIn openers and cold emails.",
  },
  {
    id: "proj-7",
    slug: "ai-content-auto-publishing-engine",
    title: "AI Content & Auto-Publishing Engine (n8n)",
    summary:
      "A 3-stage n8n automation pipeline that researches live industry trends, drafts platform-native posts for Instagram, LinkedIn, X, and Facebook, generates matching AI visuals, and auto-publishes on schedule.",
    category: "Workflow Automation",
    coverImage: "/images/covers/n8n-content-engine.svg",
    problem:
      "Consistent social media publishing across four platforms normally takes hours every week: researching timely topics, rewriting hooks for each platform's tone, generating branded visuals, and manually scheduling every post.",
    approach:
      "I broke the publishing workflow into three clean, connected n8n pipelines sharing a single Google Sheets content queue. Stage 1 researches live market news via Tavily and writes platform-specific copy + image prompts. Stage 2 generates matching visuals via Kie.ai (Nano Banana Pro). Stage 3 checks for ready rows on a schedule, publishes them via Late API, and marks each item as Posted.",
    technologies: ["n8n", "OpenRouter", "Tavily Search", "Google Sheets", "Kie.ai / Nano Banana Pro", "Late API"],
    implementation:
      "Built modular n8n workflows (Search Agent Writer, The Visual Creator, and Late Auto-Poster) using structured JSON parsing in Code nodes, multi-agent research-to-brief-to-copy chaining, asynchronous image generation polling with Switch state guards, and idempotent Google Sheets status tracking (ready -> Generated -> Posted) so posts never double-publish.",
    results:
      "Cuts weekly multi-platform content preparation and scheduling down to a quick review inside Google Sheets. A sanitized, bug-checked 3-workflow starter bundle is available for free download on the Resources page.",
    screenshots: [],
    featured: false,
    visualMode: "image",
    visualPreset: "automation_grid",
    status: "published",
    publishedAt: "2026-12-03T10:00:00.000Z",
    seoTitle: "AI Content & Auto-Publishing Engine (n8n) | Augustine Ezekiel",
    seoDescription:
      "Three-stage n8n automation pipeline for live topic research, multi-platform copywriting, AI visual creation, and scheduled publishing.",
  },
  {
    id: "proj-8",
    slug: "multi-agent-sales-operations-suite",
    title: "Multi-Agent Sales & Operations Suite (n8n)",
    summary:
      "A modular suite of n8n AI agents for construction and real estate teams—automating lead scoring, personalized email follow-ups, Telegram sales alerts, and a 24/7 WhatsApp front-desk assistant.",
    category: "AI Automation",
    coverImage: "/images/covers/n8n-sales-suite.svg",
    problem:
      "Service and construction businesses lose high-intent leads when survey submissions sit unread in spreadsheets, sales reps forget follow-ups, and staff juggle WhatsApp inquiries, attendance logs, and visitor records manually.",
    approach:
      "Instead of cramming every task into one fragile prompt, I architected a hub-and-spoke multi-agent system in n8n. Specialized sub-agents (Email, Schedule, Project Manager, and Admin) plug into front-line agents (Sale Director, Follow-Up Analyzer, and WhatsApp Customer Care) backed by one shared Google Sheets + Google Docs knowledge base.",
    technologies: ["n8n", "AI Agents", "WhatsApp Cloud API", "Telegram", "Google Sheets", "Gmail & Calendar"],
    implementation:
      "Built a lead analyzer that classifies incoming Google Sheets survey rows into Hot, Warm, or Cold leads, drafts tailored follow-up emails, logs outreach timestamps, and sends real-time Telegram alerts. Paired it with a WhatsApp Customer Care agent wired to Google Docs FAQs, Google Calendar bookings, lead capture sheets, and staff check-in logging.",
    results:
      "Turns scattered spreadsheets and WhatsApp messages into a structured, always-on operations backbone. Sanitized starter templates for both the Lead Follow-Up Agent and WhatsApp Customer Care Agent are available for free download on the Resources page.",
    screenshots: [],
    featured: false,
    visualMode: "image",
    visualPreset: "pipeline_flow",
    status: "published",
    publishedAt: "2026-12-04T10:00:00.000Z",
    seoTitle: "Multi-Agent Sales & Operations Suite (n8n) | Augustine Ezekiel",
    seoDescription:
      "Modular n8n AI agents for lead scoring, automated follow-ups, Telegram alerts, and WhatsApp customer care.",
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
    title: "Why Practical AI Products Start With Deterministic Checks",
    summary:
      "What building Regi Church, GraphFlow, and Trajectory taught me: never judge an AI feature by three lucky prompts—build a fast check loop first.",
    body: [
      "When I first started building with AI, I made the same mistake almost every builder makes: I would tweak a prompt, test two or three clean examples in the browser, see a nice response, and convince myself the feature was ready.",
      "Then real users—or even my own messy test data—would break it five minutes later. A missing field in a CSV, an unexpected date format, or a model returning markdown fences around JSON would quietly wreck the entire flow.",
      "Building products like GraphFlow, Trajectory, and Regi Church completely changed how I work. Before I trust any AI step in production, I build a small, deterministic wall around it:",
      "1. Strict schemas first: Every AI response has to pass a Zod schema before it touches my database or UI. In GraphFlow, I added a 7-check static validator so the compiler catches broken structure before a user ever downloads a ZIP.",
      "2. Zero-cost rules before the model: In Trajectory, I stopped burning AI tokens on jobs a candidate doesn't even qualify for. Simple deterministic filtering handles the obvious rules first, and the AI only steps in where judgment actually matters.",
      "3. Repeatable CLI checks: Instead of clicking through the app ten times after every prompt edit, I run a fast test suite from the terminal (110+ test files on Regi Church alone). In a few seconds, I know for a fact whether a change fixed an edge case or quietly broke something else.",
      "AI models are probabilistic by nature—they will always surprise you if you leave them unchecked. Pairing them with boring, deterministic checks is what turns an impressive weekend demo into software a business can actually depend on.",
    ].join("\n\n"),
    tags: ["AI Engineering", "Evals", "Reliability"],
    sortOrder: 1,
    status: "published",
    publishedAt: "2026-12-06T09:00:00.000Z",
  },
  {
    id: "ins-2",
    slug: "human-in-the-loop-beats-full-autonomy",
    type: "short_post",
    title: "Self-Healing Agent Loops Beat Fragile Full Autonomy",
    summary:
      "Give AI agents narrow rules and a self-verification loop so they catch their own bugs—freeing humans to focus on architecture, boundaries, and final calls.",
    body: [
      "The best way to work with AI agents isn't handing them the keys to everything—and it isn't babysitting every single line they write either.",
      "What actually works in practice is bounded autonomy paired with a self-healing verification loop. Give the agent a clear, narrow job, wire up real checks (typechecks, tests, and front-end/UI verification) so the agent has to prove its own work before saying 'done,' and let it repair its own mistakes automatically.",
      "When the agent verifies its own output against real constraints, the repetitive grunt work drops dramatically. That leaves you—the human builder—focused on the decisions that actually matter: what to build, where the guardrails sit, and what gets shipped.",
    ].join("\n\n"),
    tags: ["AI Agents", "Product", "Verification"],
    sortOrder: 2,
    status: "published",
    publishedAt: "2026-12-06T14:00:00.000Z",
  },
  {
    id: "ins-3",
    slug: "building-reliable-ai-workflows-video",
    type: "video",
    title: "Turn Any n8n Workflow into a Custom AI App (Using Claude & Anti-Gravity)",
    summary:
      "A step-by-step walkthrough showing how I reverse-engineered an n8n cold-outreach workflow into a standalone custom AI web app using Claude, Google Anti-Gravity, GitHub, and Vercel.",
    externalUrl: "https://youtu.be/nIHzu1bwrfs",
    thumbnailUrl: "https://i.ytimg.com/vi/nIHzu1bwrfs/hqdefault.jpg",
    platform: "YouTube",
    tags: ["n8n", "Claude", "Anti-Gravity", "Video"],
    sortOrder: 3,
    status: "published",
    publishedAt: "2026-12-07T10:00:00.000Z",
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
    id: "res-tool-graphflow",
    title: "GraphFlow — AI Coding Workspace Compiler",
    description:
      "Turn a rough app idea or product spec into a clean, validated starter workspace (AGENTS.md, context docs, and custom workflow skills) for AI coding tools.",
    category: "Developer Tool",
    type: "tool",
    previewImage: "/images/covers/graphflow.png",
    accessUrl: "https://graphflow-lake.vercel.app/",
    instructions: "Open the live web app, try the 6-preset playground, or bring your own API key to compile a starter workspace ZIP.",
    sortOrder: 1,
    status: "published",
  },
  {
    id: "res-tool-icebreaker",
    title: "Icebreaker AI — Cold Outreach Personalizer",
    description:
      "Crawl prospect websites and turn CSV or Apollo lead lists into tailored LinkedIn openers and personalized cold emails using a two-stage AI pipeline.",
    category: "AI Workflow",
    type: "tool",
    previewImage: "/images/covers/icebreaker-ai.svg",
    accessUrl: "https://icebreaker-generator-six.vercel.app/register",
    instructions: "Create a free account, connect your own OpenRouter/OpenAI/Anthropic and Firecrawl keys, and upload a CSV lead list.",
    sortOrder: 2,
    status: "published",
  },
  {
    id: "res-video-n8n-to-app",
    title: "Turn Any n8n Workflow into a Custom AI App (Using Claude & Anti-Gravity)",
    description:
      "Step-by-step YouTube walkthrough showing how to reverse-engineer an n8n JSON workflow into a standalone custom AI web app—prompting Claude for a product build guide, building the app with Google Anti-Gravity, pushing to GitHub, and deploying free on Vercel.",
    category: "AI Workflow",
    type: "video",
    previewImage: "https://i.ytimg.com/vi/nIHzu1bwrfs/hqdefault.jpg",
    accessUrl: "https://youtu.be/nIHzu1bwrfs",
    instructions: "Watch free on YouTube—covers the exact build process behind Icebreaker AI using OpenRouter and Firecrawl.",
    sortOrder: 3,
    status: "published",
  },
  {
    id: "res-dl-content-bundle",
    title: "AI Content & Auto-Poster Pipeline (3-Workflow n8n Bundle)",
    description:
      "Complete 3-stage n8n automation bundle: live topic research & 4-platform copywriting (Search Agent Writer), AI image generation (Visual Creator), and scheduled publishing via Late API.",
    category: "AI Workflow",
    type: "download",
    previewImage: "/images/covers/res-n8n-content-bundle.svg",
    accessUrl: "/downloads/n8n/ai-content-auto-poster-bundle.zip",
    instructions: "Unzip the bundle, import all 3 JSON files into n8n, connect Google Sheets/OpenRouter, and replace YOUR_API_KEY & YOUR_GOOGLE_SHEET_ID placeholders.",
    sortOrder: 4,
    status: "published",
  },
  {
    id: "res-dl-lead-followup",
    title: "AI Lead Analyzer & Follow-Up Agent (n8n Template)",
    description:
      "Sanitized, bug-fixed n8n workflow that reads new Google Sheets lead surveys, scores each lead (Hot/Warm/Cold), drafts tailored follow-up emails, and sends real-time Telegram alerts.",
    category: "AI Workflow",
    type: "download",
    previewImage: "/images/covers/res-n8n-lead-followup.svg",
    accessUrl: "/downloads/n8n/ai-lead-followup-agent.json",
    instructions: "In n8n, click Menu -> Import from File, connect your Google Sheets, Email sub-workflow, and Telegram bot, then replace the placeholder IDs.",
    sortOrder: 5,
    status: "published",
  },
  {
    id: "res-dl-whatsapp-care",
    title: "WhatsApp Front-Desk & Customer Care AI Agent (n8n Template)",
    description:
      "Sanitized, bug-fixed WhatsApp AI assistant wired to Google Docs FAQs, lead capture sheets, Google Calendar bookings, and Gmail alerts for urgent requests.",
    category: "AI Workflow",
    type: "download",
    previewImage: "/images/covers/res-n8n-whatsapp-care.svg",
    accessUrl: "/downloads/n8n/whatsapp-customer-care-agent.json",
    instructions: "Import into n8n, connect WhatsApp Cloud API, Google Docs/Sheets/Calendar, and Gmail, then replace YOUR_WHATSAPP_PHONE_NUMBER_ID and document IDs.",
    sortOrder: 6,
    status: "published",
  },
  {
    id: "res-dl-nano-banana",
    title: "Nano Banana Pro AI Image Generator (n8n Template)",
    description:
      "Ready-to-import n8n workflow demonstrating text-to-image and multi-reference product image generation using Kie.ai (Nano Banana Pro) with automatic status polling.",
    category: "AI Workflow",
    type: "download",
    previewImage: "/images/covers/res-n8n-nano-banana.svg",
    accessUrl: "/downloads/n8n/nano-banana-pro-image-generator.json",
    instructions: "Import into n8n, replace Bearer YOUR_API_KEY in the HTTP Request nodes with your Kie.ai key, and customize the prompt/image fields.",
    sortOrder: 7,
    status: "published",
  },
  {
    id: "res-repo-graphflow",
    title: "GraphFlow — Open-Source Repository",
    description:
      "Full source code for the GraphFlow hybrid AI + deterministic workspace compiler built with Next.js, TypeScript, Zod, AES-256-GCM key vaulting, and Vitest.",
    category: "Starter Kit",
    type: "repository",
    previewImage: "/images/covers/res-repo-graphflow.svg",
    accessUrl: "https://github.com/Thedetailedking/graphflow",
    instructions: "Clone from GitHub, configure your local environment variables, and run pnpm install to explore the compiler architecture.",
    sortOrder: 8,
    status: "published",
  },
  {
    id: "res-repo-icebreaker",
    title: "Icebreaker AI — Open-Source Repository",
    description:
      "Full source code for the Icebreaker AI outreach personalization app featured in the n8n-to-Custom-AI-App YouTube tutorial (Next.js, Convex, Firecrawl, and multi-provider LLMs).",
    category: "Starter Kit",
    type: "repository",
    previewImage: "/images/covers/res-repo-icebreaker.svg",
    accessUrl: "https://github.com/Thedetailedking/icebreaker-generator",
    instructions: "Clone the repository to see how an n8n workflow translates into a resilient Next.js + Convex web application.",
    sortOrder: 9,
    status: "published",
  },
  {
    id: "res-repo-easzy-os",
    title: "Easzy OS — Personal AI Content OS Repository",
    description:
      "Open-source codebase for Easzy OS combining Deepgram voice capture, SSRF-protected URL scraping, voice style calibration, TipTap editing, and campaign planning.",
    category: "AI Engineering",
    type: "repository",
    previewImage: "/images/covers/res-repo-easzy-os.svg",
    accessUrl: "https://github.com/Thedetailedking/easzy-os",
    instructions: "Browse or fork the repository on GitHub to study the voice-capture, repurposing, and campaign planner architecture.",
    sortOrder: 10,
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
