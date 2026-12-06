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
  { id: "sk-1", name: "LLM Application Architecture", category: "ai_engineering", sortOrder: 1, isVisible: true },
  { id: "sk-2", name: "RAG & Semantic Search", category: "ai_engineering", sortOrder: 2, isVisible: true },
  { id: "sk-3", name: "Prompt & Agent Evaluation", category: "ai_engineering", sortOrder: 3, isVisible: true },
  { id: "sk-4", name: "Structured Output Pipelines", category: "ai_engineering", sortOrder: 4, isVisible: true },
  { id: "sk-5", name: "AI Document Extraction", category: "ai_automation", sortOrder: 5, isVisible: true },
  { id: "sk-6", name: "Customer Support Triage Bots", category: "ai_automation", sortOrder: 6, isVisible: true },
  { id: "sk-7", name: "Internal Knowledge Assistants", category: "ai_automation", sortOrder: 7, isVisible: true },
  { id: "sk-8", name: "Next.js & TypeScript", category: "product_development", sortOrder: 8, isVisible: true },
  { id: "sk-9", name: "API & Database Architecture", category: "product_development", sortOrder: 9, isVisible: true },
  { id: "sk-10", name: "Mobile-First UI Engineering", category: "product_development", sortOrder: 10, isVisible: true },
  { id: "sk-11", name: "End-to-End Business Automation", category: "workflow_automation", sortOrder: 11, isVisible: true },
  { id: "sk-12", name: "Webhook & CRM Orchestration", category: "workflow_automation", sortOrder: 12, isVisible: true },
  { id: "sk-hidden", name: "Internal Legacy Tool", category: "workflow_automation", sortOrder: 99, isVisible: false },
];

export const SEED_PROJECTS: Project[] = [
  {
    id: "proj-1",
    slug: "ai-operations-triage-engine",
    title: "AI Operations Triage Engine",
    summary:
      "Automated incoming support and operations classification system with grounded draft replies and human-in-the-loop approval.",
    category: "AI Automation",
    problem:
      "A growing fintech operations team processed over 600 inbound customer requests daily across email and forms, leading to 4-hour first-response delays and inconsistent routing.",
    approach:
      "Designed a deterministic two-stage pipeline: strict Zod-validated intent classification followed by retrieval-augmented response drafting with mandatory source citations and confidence thresholds.",
    technologies: ["TypeScript", "Next.js", "OpenAI API", "PostgreSQL", "Zod"],
    implementation:
      "Built an asynchronous ingestion queue, structured prompt evaluation suite covering 120 historical tickets, and a lightweight review dashboard where agents approve or edit AI drafts in one click.",
    results:
      "Reduced median first-response time by 62%, cut misrouted escalations by 48%, and maintained 96% agent approval rate without exposing unverified responses to customers.",
    screenshots: [],
    liveUrl: "https://example.com/ai-operations-triage",
    featured: true,
    status: "published",
    publishedAt: "2026-09-12T10:00:00.000Z",
    seoTitle: "AI Operations Triage Engine — Case Study | Augustine Ezekiel",
    seoDescription: "How a structured AI triage pipeline cut response delays by 62%.",
  },
  {
    id: "proj-2",
    slug: "document-intelligence-extractor",
    title: "Document Intelligence & Compliance Extractor",
    summary:
      "Private document ingestion workflow that extracts structured records from PDFs and invoices with human verification before commit.",
    category: "AI Engineering",
    problem:
      "Analysts spent 15+ hours each week manually copying line items, dates, and vendor metadata from inconsistent PDF attachments into internal spreadsheets.",
    approach:
      "Paired private object storage with schema-enforced extraction and side-by-side field verification so no raw file is exposed publicly and no unapproved extraction writes to production records.",
    technologies: ["Next.js", "TypeScript", "Structured Outputs", "Private Storage", "Vitest"],
    implementation:
      "Implemented MIME-verified private uploads, deterministic field normalization, confidence highlighting on ambiguous values, and idempotent approval commits.",
    results:
      "Saved over 12 analyst hours per week, eliminated manual copy-paste formatting errors, and established a full audit trail for every approved record.",
    screenshots: [],
    featured: true,
    status: "published",
    publishedAt: "2026-10-04T10:00:00.000Z",
    seoTitle: "Document Intelligence Extractor — Case Study | Augustine Ezekiel",
    seoDescription: "Private AI document extraction with human-in-the-loop approval.",
  },
  {
    id: "proj-3",
    slug: "workflow-lead-qualifier",
    title: "B2B Lead Qualification & CRM Automator",
    summary:
      "End-to-end enquiry enrichment and CRM sync workflow turning raw website leads into prioritized sales briefs in under 30 seconds.",
    category: "Workflow Automation",
    problem:
      "Inbound partnership enquiries arrived with sparse context, forcing founders to manually research prospects before deciding who should follow up.",
    approach:
      "Created a lightweight webhook orchestrator that validates enquiries, enriches public company context, scores project fit against clear criteria, and posts a concise brief to the team.",
    technologies: ["TypeScript", "Serverless Functions", "Resend", "Webhooks", "Tailwind CSS"],
    implementation:
      "Combined spam-resistant enquiry forms, rate limiting, structured scoring prompts, and instant transactional email summaries.",
    results:
      "Cut lead triage time from 20 minutes per enquiry to under 30 seconds and doubled response speed for qualified organizational leads.",
    screenshots: [],
    liveUrl: "https://example.com/lead-qualifier",
    featured: true,
    status: "published",
    publishedAt: "2026-11-01T10:00:00.000Z",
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

export const SEED_TESTIMONIALS: Testimonial[] = [
  {
    id: "test-1",
    authorName: "Tunde Balogun",
    role: "Head of Operations",
    organization: "PayBridge Systems",
    quote:
      "Augustine translated a messy support bottleneck into a dependable AI triage workflow in weeks. What stood out most was his discipline around testing and keeping our team in control.",
    status: "published",
  },
  {
    id: "test-2",
    authorName: "Amaka Nwosu",
    role: "Product Lead",
    organization: "Veritas Digital",
    quote:
      "Rarely do you find an engineer who understands both LLM architecture and clean product UX. Augustine thinks clearly about business outcomes from day one.",
    status: "published",
  },
  {
    id: "test-3",
    authorName: "Daniel Osei",
    role: "Software Developer",
    organization: "1-on-1 Training Learner",
    quote:
      "The weekly 1-on-1 training sessions gave me a clear roadmap to move from basic web apps to shipping real AI-powered tools. Practical, direct, and aligned with my target.",
    status: "published",
  },
];

export const SEED_ENQUIRIES: Enquiry[] = [];
