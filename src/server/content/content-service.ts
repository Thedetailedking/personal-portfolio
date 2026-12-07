import { randomBytes, randomUUID } from "node:crypto";
import type { z } from "zod";
import {
  DEFAULT_GROQ_MODEL,
  deriveYouTubeThumbnail,
  draftSocialPostsWithGroq,
  type GroqClientOptions,
} from "@/lib/ai-cv";
import {
  transcribeAudioWithDeepgram,
  type DeepgramTranscriptionResult,
} from "@/lib/deepgram";
import { formatRouteDisplay, normalizeAnalyticsPath } from "@/lib/skill-groups";
import {
  sendEnquiryNotification,
  sendNewsletterBroadcast,
  sendNewsletterWelcomeEmail,
  type EmailNotificationResult,
} from "@/lib/email";
import { getResendEnv, parseEnv } from "@/lib/env";
import { getSiteUrl } from "@/lib/env";
import { HttpError } from "@/lib/http-error";
import { createConvexAuthProvider } from "@/lib/convex";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/secret-box";
import { isSafePublicWebhookUrl } from "@/lib/schemas/content";
import { OWNER_PROFILE } from "@/lib/site-profile";
import {
  analyticsEventInputSchema,
  integrationSettingsInputSchema,
  socialAccountInputSchema,
  socialDraftGenerationInputSchema,
  socialPostInputSchema,
  socialPostUpdateSchema,
  videoMetricInputSchema,
  videoMetricUpdateSchema,
  type AnalyticsSummary,
  type IntegrationSettingsPublic,
  type SocialAccountPublic,
  type SocialAccountRecord,
  type SocialPlatform,
  type SocialPost,
  type VideoMetric,
} from "@/lib/schemas/studio";
import {
  cvApproveInputSchema,
  enquiryStatusUpdateSchema,
  insightUpdateSchema,
  projectUpdateSchema,
  resourceUpdateSchema,
  siteProfileInputSchema,
  skillUpdateSchema,
  testimonialUpdateSchema,
  type CvUploadRecord,
  type SiteProfile,
} from "@/lib/schemas/admin";
import {
  newsletterBroadcastSchema,
  newsletterSubscribeSchema,
  newsletterUnsubscribeSchema,
  sanitizeSearchQuery,
  type NewsletterBroadcastInput,
  type NewsletterBroadcastResult,
  type NewsletterSubscriber,
  type PublicNewsletterSubscriber,
  type SearchResponse,
  type SearchResultItem,
} from "@/lib/schemas/phase4";
import {
  enquirySubmissionSchema,
  insightInputSchema,
  projectInputSchema,
  resourceInputSchema,
  skillInputSchema,
  testimonialInputSchema,
  type Enquiry,
  type Insight,
  type Project,
  type Resource,
  type Skill,
  type Testimonial,
} from "@/lib/schemas/content";
import { requireAdminSession, type AuthServiceDeps } from "@/server/auth/auth-service";
import { LoginRateLimiter } from "@/server/auth/rate-limiter";
import {
  extractCvFromRawText,
  extractCvIntelligence,
  validateCvUploadInput,
} from "@/server/cv/cv-extractor";
import { seedPortfolioContent, type SeedSummary } from "./seed-runner";
import {
  getDefaultContentRepository,
  type ContentRepository,
} from "./content-repository";

export interface ContentServiceDeps extends AuthServiceDeps {
  repository?: ContentRepository;
  enquiryRateLimiter?: LoginRateLimiter;
  searchRateLimiter?: LoginRateLimiter;
  newsletterRateLimiter?: LoginRateLimiter;
  unsubscribeRateLimiter?: LoginRateLimiter;
  analyticsRateLimiter?: LoginRateLimiter;
  analyticsRateLimitChecked?: boolean;
  clientIp?: string;
  now?: () => Date;
  secretKey?: string;
  fetchImpl?: typeof fetch;
  sendEmail?: (enquiry: Enquiry) => Promise<EmailNotificationResult>;
  sendWelcomeEmail?: (email: string, unsubscribeUrl: string) => Promise<EmailNotificationResult>;
  sendBroadcastEmail?: (
    recipients: Array<{ email: string; unsubscribeUrl: string }>,
    input: NewsletterBroadcastInput,
  ) => Promise<NewsletterBroadcastResult>;
}

const defaultEnquiryRateLimiter = new LoginRateLimiter({
  maxFailures: 5,
  lockoutMs: 15 * 60 * 1000,
});

const defaultSearchRateLimiter = new LoginRateLimiter({
  maxFailures: 30,
  lockoutMs: 60 * 1000,
});

const defaultNewsletterRateLimiter = new LoginRateLimiter({
  maxFailures: 5,
  lockoutMs: 15 * 60 * 1000,
});

const defaultUnsubscribeRateLimiter = new LoginRateLimiter({
  maxFailures: 10,
  lockoutMs: 15 * 60 * 1000,
});

const defaultAnalyticsRateLimiter = new LoginRateLimiter({
  maxFailures: 60,
  lockoutMs: 60 * 1000,
});

export function enforceAnalyticsRateLimit(clientIp: string, deps?: ContentServiceDeps): void {
  const rateLimiter = deps?.analyticsRateLimiter ?? defaultAnalyticsRateLimiter;
  const rateKey = `analytics:${clientIp.trim().toLowerCase()}`;
  rateLimiter.assertAllowed(rateKey);
  rateLimiter.recordFailure(rateKey);
}

function resolveRepo(deps?: ContentServiceDeps): ContentRepository {
  return deps?.repository ?? getDefaultContentRepository();
}

function resolveNow(deps?: ContentServiceDeps): Date {
  return deps?.now ? deps.now() : new Date();
}

function parseOrThrow<T>(schema: z.ZodType<T>, raw: unknown, message: string): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", message, {
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    });
  }
  return parsed.data;
}

export const DEFAULT_MENTORSHIP_INCLUDES = [
  "1-on-1 personal training structured around your exact learning target and real outcomes",
  "Weekly live teaching, guided build sessions, and clear milestone check-ins",
  "Practical code, architecture, and portfolio deliverable reviews",
  "Access to the private communication group after payment confirmation",
];

export const DEFAULT_MENTORSHIP_STEPS = [
  { step: "01", title: "Submit enquiry", text: "Share your current background and the exact target you want to achieve." },
  { step: "02", title: "Review & reply", text: "Augustine reviews your goal and aligns a result-based training roadmap." },
  { step: "03", title: "Confirm payment", text: "Session schedule and the ₦100,000 training fee are confirmed." },
  { step: "04", title: "Start training", text: "Join the private communication group and begin target-focused weekly sessions." },
];

export function getDefaultSiteProfile(): SiteProfile {
  return {
    name: OWNER_PROFILE.name,
    role: OWNER_PROFILE.role,
    tagline: OWNER_PROFILE.tagline,
    availabilityLabel: OWNER_PROFILE.availabilityLabel,
    portraitPath: OWNER_PROFILE.portraitPath,
    location: OWNER_PROFILE.location,
    mentorshipFeeNgn: OWNER_PROFILE.mentorshipFeeNgn,
    showTestimonialsOnHome: true,
    aboutStory: [...OWNER_PROFILE.aboutStory],
    highlights: OWNER_PROFILE.highlights.map((item) => ({ ...item })),
    mentorshipIncludes: [...DEFAULT_MENTORSHIP_INCLUDES],
    mentorshipSteps: DEFAULT_MENTORSHIP_STEPS.map((item) => ({ ...item })),
    experienceEntries: OWNER_PROFILE.experienceEntries.map((item) => ({ ...item })),
    educationEntries: OWNER_PROFILE.educationEntries.map((item) => ({ ...item })),
    careerJourney: OWNER_PROFILE.careerJourney.map((item) => ({
      ...item,
      tools: [...item.tools],
    })),
    socialLinks: OWNER_PROFILE.socialLinks.map((item) => ({ ...item })),
  };
}

function hydrateSiteProfileDefaults(stored: SiteProfile | null): SiteProfile {
  const defaults = getDefaultSiteProfile();
  if (!stored) return defaults;
  return {
    ...stored,
    showTestimonialsOnHome: stored.showTestimonialsOnHome ?? true,
    mentorshipIncludes: stored.mentorshipIncludes ?? defaults.mentorshipIncludes,
    mentorshipSteps: stored.mentorshipSteps ?? defaults.mentorshipSteps,
    experienceEntries: stored.experienceEntries ?? defaults.experienceEntries,
    educationEntries: stored.educationEntries ?? defaults.educationEntries,
    careerJourney: stored.careerJourney ?? defaults.careerJourney,
  };
}

export function sortByDisplayOrder<T extends { sortOrder?: number; publishedAt?: string }>(
  items: T[],
): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const aHasOrder = typeof a.item.sortOrder === "number";
      const bHasOrder = typeof b.item.sortOrder === "number";
      if (aHasOrder && bHasOrder && a.item.sortOrder !== b.item.sortOrder) {
        return (a.item.sortOrder as number) - (b.item.sortOrder as number);
      }
      if (aHasOrder !== bHasOrder) {
        return aHasOrder ? -1 : 1;
      }
      const dateCompare = (b.item.publishedAt ?? "").localeCompare(a.item.publishedAt ?? "");
      if (dateCompare !== 0) return dateCompare;
      return a.index - b.index;
    })
    .map((entry) => entry.item);
}

function isInsightPubliclyVisible(insight: Insight, now: Date): boolean {
  if (insight.status === "published") {
    return true;
  }
  if (insight.status === "scheduled" && insight.publishedAt) {
    return new Date(insight.publishedAt).getTime() <= now.getTime();
  }
  return false;
}

export async function getPublicSiteProfile(deps?: ContentServiceDeps): Promise<SiteProfile> {
  try {
    const stored = await resolveRepo(deps).getSiteProfile();
    return hydrateSiteProfileDefaults(stored);
  } catch {
    return getDefaultSiteProfile();
  }
}

export async function listPublicSkills(deps?: ContentServiceDeps): Promise<Skill[]> {
  const skills = await resolveRepo(deps).listSkills();
  return skills
    .filter((skill) => skill.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function listPublicProjects(
  options: { category?: string; featuredOnly?: boolean } = {},
  deps?: ContentServiceDeps,
): Promise<Project[]> {
  const projects = await resolveRepo(deps).listProjects();
  return sortByDisplayOrder(
    projects
      .filter((project) => project.status === "published")
      .filter((project) => (options.featuredOnly ? project.featured : true))
      .filter((project) =>
        options.category && options.category !== "all"
          ? project.category.toLowerCase() === options.category.toLowerCase()
          : true,
      ),
  );
}

export async function getPublicProjectBySlug(
  slug: string,
  deps?: ContentServiceDeps,
): Promise<Project> {
  const project = await resolveRepo(deps).getProjectBySlug(slug);
  // Treat drafts and archived projects identically to missing slugs so unpublished work never leaks.
  if (!project || project.status !== "published") {
    throw new HttpError(404, "PROJECT_NOT_FOUND", "Project not found");
  }
  return project;
}

export async function listPublicInsights(
  options: { type?: Insight["type"] | "all" } = {},
  deps?: ContentServiceDeps,
): Promise<Insight[]> {
  const now = resolveNow(deps);
  const insights = await resolveRepo(deps).listInsights();
  return sortByDisplayOrder(
    insights
      .filter((insight) => isInsightPubliclyVisible(insight, now))
      .filter((insight) =>
        options.type && options.type !== "all" ? insight.type === options.type : true,
      ),
  );
}

export async function getPublicInsightBySlug(
  slug: string,
  deps?: ContentServiceDeps,
): Promise<Insight> {
  const now = resolveNow(deps);
  const insight = await resolveRepo(deps).getInsightBySlug(slug);
  if (!insight || !isInsightPubliclyVisible(insight, now)) {
    throw new HttpError(404, "INSIGHT_NOT_FOUND", "Insight not found");
  }
  return insight;
}

export async function listPublicResources(
  options: { type?: Resource["type"] | "all" } = {},
  deps?: ContentServiceDeps,
): Promise<Resource[]> {
  const resources = await resolveRepo(deps).listResources();
  return sortByDisplayOrder(
    resources
      .filter((resource) => resource.status === "published")
      .filter((resource) =>
        options.type && options.type !== "all" ? resource.type === options.type : true,
      ),
  );
}

export async function listPublicTestimonials(deps?: ContentServiceDeps): Promise<Testimonial[]> {
  const testimonials = await resolveRepo(deps).listTestimonials();
  return testimonials.filter((item) => item.status === "published");
}

export async function submitPublicEnquiry(
  rawInput: unknown,
  clientIp: string,
  deps?: ContentServiceDeps,
): Promise<Enquiry> {
  const rateLimiter = deps?.enquiryRateLimiter ?? defaultEnquiryRateLimiter;
  const rateKey = `enquiry:${clientIp.trim().toLowerCase()}`;
  rateLimiter.assertAllowed(rateKey);

  const parsed = parseOrThrow(
    enquirySubmissionSchema,
    rawInput,
    "Please check the highlighted enquiry fields",
  );

  // Reject automated bot submissions that fill the hidden honeypot field.
  if (parsed.website && parsed.website.trim().length > 0) {
    throw new HttpError(400, "SPAM_DETECTED", "Enquiry submission rejected");
  }

  rateLimiter.recordFailure(rateKey);

  const enquiry: Enquiry = {
    id: `enq-${randomUUID()}`,
    type: parsed.type,
    fullName: parsed.fullName,
    email: parsed.email,
    organizationName: parsed.organizationName,
    roleOrGoal: parsed.roleOrGoal,
    message: parsed.message,
    status: "new",
    createdAt: resolveNow(deps).toISOString(),
  };

  const saved = await resolveRepo(deps).createEnquiry(enquiry);
  // Persist first, then trigger non-blocking Resend notification so email outages never lose leads.
  const notify = deps?.sendEmail ?? ((item: Enquiry) => sendEnquiryNotification(item));
  await notify(saved);
  return saved;
}

// --- Admin Read & CRUD Workflows (Always Require Valid Admin Session) ---

export async function listSkillsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<Skill[]> {
  await requireAdminSession(accessToken, deps);
  const skills = await resolveRepo(deps).listSkills();
  return skills.sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function createSkillAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Skill> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(skillInputSchema, rawInput, "Invalid skill payload");
  return resolveRepo(deps).createSkill({
    ...parsed,
    id: `sk-${randomUUID()}`,
  });
}

export async function updateSkillAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Skill> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(skillUpdateSchema, rawInput, "Invalid skill update payload");
  const updated = await resolveRepo(deps).updateSkill(id, parsed);
  if (!updated) {
    throw new HttpError(404, "SKILL_NOT_FOUND", "Skill not found");
  }
  return updated;
}

export async function deleteSkillAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteSkill(id);
  if (!deleted) {
    throw new HttpError(404, "SKILL_NOT_FOUND", "Skill not found");
  }
}

export async function listProjectsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<Project[]> {
  await requireAdminSession(accessToken, deps);
  return sortByDisplayOrder(await resolveRepo(deps).listProjects());
}

export async function createProjectAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Project> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(projectInputSchema, rawInput, "Invalid project payload");
  const repo = resolveRepo(deps);

  const existing = await repo.getProjectBySlug(parsed.slug);
  if (existing) {
    throw new HttpError(409, "DUPLICATE_SLUG", "A project with this slug already exists");
  }

  return repo.createProject({
    ...parsed,
    id: `proj-${randomUUID()}`,
    publishedAt:
      parsed.status === "published"
        ? (parsed.publishedAt ?? resolveNow(deps).toISOString())
        : parsed.publishedAt,
  });
}

export async function updateProjectAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Project> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(projectUpdateSchema, rawInput, "Invalid project update payload");
  const repo = resolveRepo(deps);

  if (parsed.slug) {
    const existingBySlug = await repo.getProjectBySlug(parsed.slug);
    if (existingBySlug && existingBySlug.id !== id) {
      throw new HttpError(409, "DUPLICATE_SLUG", "A project with this slug already exists");
    }
  }

  const updates: Partial<Project> = { ...parsed };
  if (parsed.status === "published" && !parsed.publishedAt) {
    updates.publishedAt = resolveNow(deps).toISOString();
  } else if (parsed.publishedAt === undefined) {
    delete updates.publishedAt;
  }

  const updated = await repo.updateProject(id, updates);
  if (!updated) {
    throw new HttpError(404, "PROJECT_NOT_FOUND", "Project not found");
  }
  return updated;
}

export async function deleteProjectAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteProject(id);
  if (!deleted) {
    throw new HttpError(404, "PROJECT_NOT_FOUND", "Project not found");
  }
}

export async function listInsightsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<Insight[]> {
  await requireAdminSession(accessToken, deps);
  return sortByDisplayOrder(await resolveRepo(deps).listInsights());
}

export async function createInsightAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Insight> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(insightInputSchema, rawInput, "Invalid insight payload");
  const repo = resolveRepo(deps);

  const existing = await repo.getInsightBySlug(parsed.slug);
  if (existing) {
    throw new HttpError(409, "DUPLICATE_SLUG", "An insight with this slug already exists");
  }

  return repo.createInsight({
    ...parsed,
    thumbnailUrl:
      parsed.thumbnailUrl ||
      (parsed.type === "video" ? deriveYouTubeThumbnail(parsed.externalUrl) : undefined),
    id: `ins-${randomUUID()}`,
    publishedAt:
      parsed.status === "published"
        ? (parsed.publishedAt ?? resolveNow(deps).toISOString())
        : parsed.publishedAt,
  });
}

export async function updateInsightAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Insight> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(insightUpdateSchema, rawInput, "Invalid insight update payload");
  const repo = resolveRepo(deps);

  if (parsed.slug) {
    const existingBySlug = await repo.getInsightBySlug(parsed.slug);
    if (existingBySlug && existingBySlug.id !== id) {
      throw new HttpError(409, "DUPLICATE_SLUG", "An insight with this slug already exists");
    }
  }

  const updates: Partial<Insight> = { ...parsed };
  const derivedThumb =
    parsed.thumbnailUrl ||
    (parsed.type === "video" ? deriveYouTubeThumbnail(parsed.externalUrl) : undefined);
  if (derivedThumb) {
    updates.thumbnailUrl = derivedThumb;
  } else if (parsed.thumbnailUrl === undefined) {
    delete updates.thumbnailUrl;
  }

  if (parsed.status === "published" && !parsed.publishedAt) {
    updates.publishedAt = resolveNow(deps).toISOString();
  } else if (parsed.publishedAt === undefined) {
    delete updates.publishedAt;
  }

  const updated = await repo.updateInsight(id, updates);
  if (!updated) {
    throw new HttpError(404, "INSIGHT_NOT_FOUND", "Insight not found");
  }
  return updated;
}

export async function deleteInsightAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteInsight(id);
  if (!deleted) {
    throw new HttpError(404, "INSIGHT_NOT_FOUND", "Insight not found");
  }
}

export async function listResourcesAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<Resource[]> {
  await requireAdminSession(accessToken, deps);
  return sortByDisplayOrder(await resolveRepo(deps).listResources());
}

export async function createResourceAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Resource> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(resourceInputSchema, rawInput, "Invalid resource payload");
  return resolveRepo(deps).createResource({
    ...parsed,
    id: `res-${randomUUID()}`,
  });
}

export async function updateResourceAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Resource> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(resourceUpdateSchema, rawInput, "Invalid resource update payload");
  const updated = await resolveRepo(deps).updateResource(id, parsed);
  if (!updated) {
    throw new HttpError(404, "RESOURCE_NOT_FOUND", "Resource not found");
  }
  return updated;
}

export async function deleteResourceAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteResource(id);
  if (!deleted) {
    throw new HttpError(404, "RESOURCE_NOT_FOUND", "Resource not found");
  }
}

export async function listTestimonialsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<Testimonial[]> {
  await requireAdminSession(accessToken, deps);
  return resolveRepo(deps).listTestimonials();
}

export async function createTestimonialAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Testimonial> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(testimonialInputSchema, rawInput, "Invalid testimonial payload");
  return resolveRepo(deps).createTestimonial({
    ...parsed,
    id: `test-${randomUUID()}`,
  });
}

export async function updateTestimonialAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Testimonial> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(
    testimonialUpdateSchema,
    rawInput,
    "Invalid testimonial update payload",
  );
  const updated = await resolveRepo(deps).updateTestimonial(id, parsed);
  if (!updated) {
    throw new HttpError(404, "TESTIMONIAL_NOT_FOUND", "Testimonial not found");
  }
  return updated;
}

export async function deleteTestimonialAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteTestimonial(id);
  if (!deleted) {
    throw new HttpError(404, "TESTIMONIAL_NOT_FOUND", "Testimonial not found");
  }
}

export async function listEnquiriesAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<Enquiry[]> {
  await requireAdminSession(accessToken, deps);
  return resolveRepo(deps).listEnquiries();
}

export async function updateEnquiryStatusAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<Enquiry> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(
    enquiryStatusUpdateSchema,
    rawInput,
    "Invalid enquiry status payload",
  );
  const updated = await resolveRepo(deps).updateEnquiryStatus(id, parsed.status);
  if (!updated) {
    throw new HttpError(404, "ENQUIRY_NOT_FOUND", "Enquiry not found");
  }
  return updated;
}

export async function deleteEnquiryAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteEnquiry(id);
  if (!deleted) {
    throw new HttpError(404, "ENQUIRY_NOT_FOUND", "Enquiry not found");
  }
}

export async function getSiteProfileAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<SiteProfile> {
  await requireAdminSession(accessToken, deps);
  const stored = await resolveRepo(deps).getSiteProfile();
  return hydrateSiteProfileDefaults(stored);
}

export async function updateSiteProfileAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<SiteProfile> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(siteProfileInputSchema, rawInput, "Invalid site profile payload");
  return resolveRepo(deps).upsertSiteProfile({
    ...parsed,
    updatedAt: resolveNow(deps).toISOString(),
  });
}

export function resolveEncryptionSecret(deps?: ContentServiceDeps): string {
  const configured = deps?.secretKey ?? parseEnv().CONVEX_SERVER_SECRET;
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new HttpError(
      503,
      "SERVER_CONFIG_ERROR",
      "Server encryption key is not configured",
    );
  }
  return "local-offline-dev-encryption-key";
}

async function resolveGroqConfig(
  repo: ContentRepository,
  deps?: ContentServiceDeps,
): Promise<GroqClientOptions | undefined> {
  const settings = await repo.getIntegrationSettings();
  const model = settings?.groqModel || DEFAULT_GROQ_MODEL;
  if (settings?.groqApiKeyEncrypted) {
    const decrypted = decryptSecret(settings.groqApiKeyEncrypted, resolveEncryptionSecret(deps));
    if (decrypted) {
      return { apiKey: decrypted, model, fetchImpl: deps?.fetchImpl };
    }
  }
  const envKey = parseEnv().GROQ_API_KEY;
  if (envKey) {
    return { apiKey: envKey, model, fetchImpl: deps?.fetchImpl };
  }
  return undefined;
}

function toClientCvUpload(record: CvUploadRecord): CvUploadRecord {
  const { rawText: _, ...safe } = record;
  void _;
  return safe;
}

// --- Private CV Upload, Extraction & Approval ---

export async function listCvUploadsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<CvUploadRecord[]> {
  await requireAdminSession(accessToken, deps);
  const items = await resolveRepo(deps).listCvUploads();
  return items.map(toClientCvUpload);
}

export async function uploadCvAsAdmin(
  accessToken: string | null | undefined,
  fileInput: { fileName: string; mimeType: string; bytes: Uint8Array },
  deps?: ContentServiceDeps,
): Promise<CvUploadRecord> {
  await requireAdminSession(accessToken, deps);
  const { normalizedMimeType } = validateCvUploadInput(fileInput);
  const repo = resolveRepo(deps);
  const groqOpts = await resolveGroqConfig(repo, deps);
  const { extractedData, rawText } = await extractCvIntelligence({
    bytes: fileInput.bytes,
    mimeType: normalizedMimeType,
    fileName: fileInput.fileName,
    groqOpts,
  });

  const record: CvUploadRecord = {
    id: `cv-${randomUUID()}`,
    fileName: fileInput.fileName.trim(),
    mimeType: normalizedMimeType,
    fileSizeBytes: fileInput.bytes.byteLength,
    status: "pending",
    extractedData,
    rawText,
    uploadedAt: resolveNow(deps).toISOString(),
  };

  const saved = await repo.createCvUpload(record, fileInput.bytes);
  return toClientCvUpload(saved);
}

export async function reextractCvUploadAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<CvUploadRecord> {
  await requireAdminSession(accessToken, deps);
  const repo = resolveRepo(deps);
  const uploads = await repo.listCvUploads();
  const target = uploads.find((item) => item.id === id);
  if (!target) {
    throw new HttpError(404, "CV_UPLOAD_NOT_FOUND", "CV upload record not found");
  }

  const rawText = target.rawText ?? target.extractedData?.rawTextPreview ?? "";
  const groqOpts = await resolveGroqConfig(repo, deps);
  const extractedData = await extractCvFromRawText(rawText, groqOpts);
  const updated = await repo.updateCvUpload(id, { extractedData });
  if (!updated) {
    throw new HttpError(404, "CV_UPLOAD_NOT_FOUND", "CV upload record not found");
  }
  return toClientCvUpload(updated);
}

export async function approveCvUploadAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<{ upload: CvUploadRecord; addedSkills: number; addedProjects: number }> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(cvApproveInputSchema, rawInput, "Invalid CV approval payload");
  const repo = resolveRepo(deps);

  const existingUploads = await repo.listCvUploads();
  const target = existingUploads.find((item) => item.id === id);
  if (!target) {
    throw new HttpError(404, "CV_UPLOAD_NOT_FOUND", "CV upload record not found");
  }

  const existingSkills = await repo.listSkills();
  const existingSkillNames = new Set(existingSkills.map((s) => s.name.toLowerCase()));
  let nextSortOrder =
    existingSkills.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1;

  let addedSkills = 0;
  for (const candidateSkill of parsed.skills) {
    if (!existingSkillNames.has(candidateSkill.name.toLowerCase())) {
      existingSkillNames.add(candidateSkill.name.toLowerCase());
      await repo.createSkill({
        id: `sk-${randomUUID()}`,
        name: candidateSkill.name,
        category: candidateSkill.category,
        sortOrder: nextSortOrder++,
        isVisible: true,
      });
      addedSkills++;
    }
  }

  let addedProjects = 0;
  for (const draft of parsed.projectDrafts) {
    const existingSlug = await repo.getProjectBySlug(draft.slug);
    if (!existingSlug) {
      await repo.createProject({
        id: `proj-${randomUUID()}`,
        slug: draft.slug,
        title: draft.title,
        summary: draft.summary,
        category: draft.category,
        problem: "Imported from CV draft — refine problem statement before publishing.",
        approach: "Imported from CV draft — refine architecture approach before publishing.",
        technologies: draft.technologies,
        implementation: "Imported from CV draft — add implementation details before publishing.",
        results: "Imported from CV draft — verify metrics and outcomes before publishing.",
        screenshots: [],
        featured: false,
        status: "draft",
      });
      addedProjects++;
    }
  }

  const hasProfileAdditions =
    Boolean(parsed.aboutHighlight) ||
    (parsed.experienceHighlights?.length ?? 0) > 0 ||
    (parsed.educationHighlights?.length ?? 0) > 0;

  if (hasProfileAdditions) {
    const currentProfile = hydrateSiteProfileDefaults(await repo.getSiteProfile());
    const updatedStory =
      parsed.aboutHighlight && !currentProfile.aboutStory.includes(parsed.aboutHighlight)
        ? [...currentProfile.aboutStory, parsed.aboutHighlight].slice(0, 8)
        : currentProfile.aboutStory;

    const existingExpKeys = new Set(
      (currentProfile.experienceEntries ?? []).map((item) =>
        `${item.role.toLowerCase()}::${item.organization.toLowerCase()}`,
      ),
    );
    const incomingExperience = (parsed.experienceHighlights ?? [])
      .map((line) => line.trim())
      .filter((line) => line.length >= 4)
      .map((line) => {
        const dashSplit = line.split(/\s+[—–-]\s+/);
        const rawHeadline = dashSplit[0]?.trim() ?? "";
        const rolePart = (rawHeadline.length >= 2 ? rawHeadline : line).slice(0, 110);
        return {
          role: rolePart,
          organization: "CV Import",
          period: "Verified from CV",
          summary: line.slice(0, 390),
        };
      })
      .filter((entry) => {
        const key = `${entry.role.toLowerCase()}::${entry.organization.toLowerCase()}`;
        if (existingExpKeys.has(key)) return false;
        existingExpKeys.add(key);
        return true;
      });

    const existingEduKeys = new Set(
      (currentProfile.educationEntries ?? []).map((item) => item.credential.toLowerCase()),
    );
    const incomingEducation = (parsed.educationHighlights ?? [])
      .map((line) => line.trim())
      .filter((line) => line.length >= 3)
      .map((line) => ({
        credential: line.slice(0, 130),
        institution: "CV Import",
        period: "Academic / Certification",
        details: line.length > 130 ? line.slice(0, 280) : undefined,
      }))
      .filter((entry) => {
        const key = entry.credential.toLowerCase();
        if (existingEduKeys.has(key)) return false;
        existingEduKeys.add(key);
        return true;
      });

    const updatedExperience = [
      ...(currentProfile.experienceEntries ?? []),
      ...incomingExperience,
    ].slice(0, 12);
    const updatedEducation = [
      ...(currentProfile.educationEntries ?? []),
      ...incomingEducation,
    ].slice(0, 10);

    await repo.upsertSiteProfile({
      name: currentProfile.name,
      role: currentProfile.role,
      tagline: currentProfile.tagline,
      availabilityLabel: currentProfile.availabilityLabel,
      location: currentProfile.location,
      mentorshipFeeNgn: currentProfile.mentorshipFeeNgn,
      portraitUrl: currentProfile.portraitUrl,
      defaultSeoDescription: currentProfile.defaultSeoDescription,
      showTestimonialsOnHome: currentProfile.showTestimonialsOnHome,
      aboutStory: updatedStory,
      highlights: currentProfile.highlights,
      mentorshipIncludes: currentProfile.mentorshipIncludes,
      mentorshipSteps: currentProfile.mentorshipSteps,
      experienceEntries: updatedExperience,
      educationEntries: updatedEducation,
      careerJourney: currentProfile.careerJourney,
      socialLinks: currentProfile.socialLinks,
      updatedAt: resolveNow(deps).toISOString(),
    });
  }

  const updatedUpload = await repo.updateCvUpload(id, {
    status: "approved",
    reviewedAt: resolveNow(deps).toISOString(),
  });

  if (!updatedUpload) {
    throw new HttpError(404, "CV_UPLOAD_NOT_FOUND", "CV upload record not found");
  }

  return {
    upload: toClientCvUpload(updatedUpload),
    addedSkills,
    addedProjects,
  };
}

export async function rejectCvUploadAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteCvUpload(id);
  if (!deleted) {
    throw new HttpError(404, "CV_UPLOAD_NOT_FOUND", "CV upload record not found");
  }
}

// --- Phase 4: Global Search & Newsletter Workflows ---

const INSIGHT_SEARCH_LABELS: Record<Insight["type"], string> = {
  article: "Article",
  short_post: "Short post",
  video: "Video",
};

export async function searchPublicContent(
  rawQuery: string,
  clientIp: string,
  deps?: ContentServiceDeps,
): Promise<SearchResponse> {
  const rateLimiter = deps?.searchRateLimiter ?? defaultSearchRateLimiter;
  const rateKey = `search:${clientIp.trim().toLowerCase()}`;
  rateLimiter.assertAllowed(rateKey);
  rateLimiter.recordFailure(rateKey);

  const query = sanitizeSearchQuery(rawQuery);
  if (query.length < 2) {
    return { query, results: [] };
  }

  const now = resolveNow(deps);
  const raw = await resolveRepo(deps).searchPublishedContent(query, now.toISOString());

  const results: SearchResultItem[] = [
    ...raw.projects
      .filter((project) => project.status === "published")
      .map((project) => ({
        id: project.id,
        type: "project" as const,
        typeLabel: "Project",
        title: project.title,
        summary: project.summary,
        href: `/work/${project.slug}`,
        meta: project.category,
      })),
    ...raw.insights
      .filter((insight) => isInsightPubliclyVisible(insight, now))
      .map((insight) => ({
        id: insight.id,
        type: "insight" as const,
        typeLabel: INSIGHT_SEARCH_LABELS[insight.type],
        title: insight.title,
        summary: insight.summary,
        href:
          insight.type === "video" && insight.externalUrl
            ? insight.externalUrl
            : `/insights/${insight.slug}`,
        external: insight.type === "video" && Boolean(insight.externalUrl),
        meta: insight.platform ?? insight.tags[0],
      })),
    ...raw.resources
      .filter((resource) => resource.status === "published")
      .map((resource) => ({
        id: resource.id,
        type: "resource" as const,
        typeLabel: "Resource",
        title: resource.title,
        summary: resource.description,
        href: resource.accessUrl,
        external: true,
        meta: resource.category,
      })),
  ];

  return { query, results };
}

function buildUnsubscribeUrl(token: string): string {
  return `${getSiteUrl()}/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
}

function toPublicSubscriber(item: NewsletterSubscriber): PublicNewsletterSubscriber {
  const { unsubscribeToken: _, ...rest } = item;
  void _;
  return rest;
}

export async function subscribeNewsletter(
  rawInput: unknown,
  clientIp: string,
  deps?: ContentServiceDeps,
): Promise<{ subscribed: boolean; status: "active" }> {
  const rateLimiter = deps?.newsletterRateLimiter ?? defaultNewsletterRateLimiter;
  const rateKey = `newsletter:${clientIp.trim().toLowerCase()}`;
  rateLimiter.assertAllowed(rateKey);

  const parsed = parseOrThrow(
    newsletterSubscribeSchema,
    rawInput,
    "Please enter a valid email address",
  );

  if (parsed.website && parsed.website.trim().length > 0) {
    throw new HttpError(400, "SPAM_DETECTED", "Newsletter submission rejected");
  }

  rateLimiter.recordFailure(rateKey);

  const repo = resolveRepo(deps);
  const existing = await repo.getNewsletterSubscriberByEmail(parsed.email);
  if (existing && existing.status === "active") {
    // Idempotent duplicate handling: stay silent without leaking or sending repeat emails.
    return { subscribed: true, status: "active" };
  }

  const token = randomBytes(24).toString("hex");
  const saved = await repo.upsertNewsletterSubscriber({
    id: existing?.id ?? `sub-${randomUUID()}`,
    email: parsed.email,
    status: "active",
    unsubscribeToken: token,
    subscribedAt: resolveNow(deps).toISOString(),
    unsubscribedAt: undefined,
  });

  const sendWelcome =
    deps?.sendWelcomeEmail ??
    ((email: string, unsubscribeUrl: string) => sendNewsletterWelcomeEmail(email, unsubscribeUrl));
  await sendWelcome(saved.email, buildUnsubscribeUrl(saved.unsubscribeToken));

  return { subscribed: true, status: "active" };
}

export async function unsubscribeNewsletter(
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<{ unsubscribed: boolean }> {
  const rateLimiter = deps?.unsubscribeRateLimiter ?? defaultUnsubscribeRateLimiter;
  const rateKey = `unsubscribe:${(deps?.clientIp ?? "unknown").trim().toLowerCase()}`;
  rateLimiter.assertAllowed(rateKey);
  rateLimiter.recordFailure(rateKey);

  const parsed = parseOrThrow(
    newsletterUnsubscribeSchema,
    rawInput,
    "Invalid unsubscribe token",
  );
  const repo = resolveRepo(deps);
  const existing = await repo.getNewsletterSubscriberByToken(parsed.token);
  if (!existing) {
    throw new HttpError(404, "SUBSCRIBER_NOT_FOUND", "Subscription link not found or expired");
  }

  if (existing.status !== "unsubscribed") {
    await repo.upsertNewsletterSubscriber({
      ...existing,
      status: "unsubscribed",
      unsubscribedAt: resolveNow(deps).toISOString(),
    });
  }

  return { unsubscribed: true };
}

export async function listNewsletterSubscribersAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<PublicNewsletterSubscriber[]> {
  await requireAdminSession(accessToken, deps);
  const items = await resolveRepo(deps).listNewsletterSubscribers();
  return items.map(toPublicSubscriber);
}

export async function deleteNewsletterSubscriberAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteNewsletterSubscriber(id);
  if (!deleted) {
    throw new HttpError(404, "SUBSCRIBER_NOT_FOUND", "Subscriber not found");
  }
}

export async function sendNewsletterBroadcastAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<NewsletterBroadcastResult> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(
    newsletterBroadcastSchema,
    rawInput,
    "Please check the newsletter subject and body",
  );

  const subscribers = await resolveRepo(deps).listNewsletterSubscribers();
  const activeRecipients = subscribers
    .filter((item) => item.status === "active")
    .map((item) => ({
      email: item.email,
      unsubscribeUrl: buildUnsubscribeUrl(item.unsubscribeToken),
    }));

  const sendBroadcast =
    deps?.sendBroadcastEmail ??
    ((recipients, input) => sendNewsletterBroadcast(recipients, input));
  return sendBroadcast(activeRecipients, parsed);
}

// --- Studio Rework: Media Uploads, Starter Seed, AI Settings, Socials & Analytics ---

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export async function getAdminOverviewAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
) {
  const admin = await requireAdminSession(accessToken, deps);
  const baseAuth = deps?.authProvider ?? createConvexAuthProvider();
  // Validate the session once for the entire overview bundle instead of 12 redundant Convex queries.
  const singleSessionDeps: ContentServiceDeps = {
    ...deps,
    authProvider: {
      ...baseAuth,
      async getSessionUser(token: string) {
        return token === accessToken ? admin : baseAuth.getSessionUser(token);
      },
    },
  };

  const [
    projects,
    insights,
    resources,
    skills,
    testimonials,
    enquiries,
    cvUploads,
    profile,
    analytics,
    socialPosts,
    newsletterSubscribers,
    integrationStatus,
  ] = await Promise.all([
    listProjectsAsAdmin(accessToken, singleSessionDeps),
    listInsightsAsAdmin(accessToken, singleSessionDeps),
    listResourcesAsAdmin(accessToken, singleSessionDeps),
    listSkillsAsAdmin(accessToken, singleSessionDeps),
    listTestimonialsAsAdmin(accessToken, singleSessionDeps),
    listEnquiriesAsAdmin(accessToken, singleSessionDeps),
    listCvUploadsAsAdmin(accessToken, singleSessionDeps),
    getSiteProfileAsAdmin(accessToken, singleSessionDeps),
    getAnalyticsSummaryAsAdmin(accessToken, singleSessionDeps),
    listSocialPostsAsAdmin(accessToken, singleSessionDeps),
    listNewsletterSubscribersAsAdmin(accessToken, singleSessionDeps),
    getIntegrationSettingsAsAdmin(accessToken, singleSessionDeps),
  ]);

  return {
    projects,
    insights,
    resources,
    skills,
    testimonials,
    enquiries,
    cvUploads,
    profile,
    analytics,
    socialPosts,
    newsletterSubscribers,
    integrationStatus,
  };
}

function validatePublicImageUpload(input: {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
}): string {
  if (input.bytes.byteLength === 0) {
    throw new HttpError(400, "EMPTY_IMAGE_FILE", "Uploaded image file is empty");
  }
  if (input.bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new HttpError(400, "IMAGE_TOO_LARGE", "Image exceeds the 4 MB upload limit");
  }
  const b = input.bytes;
  const isPng =
    b.byteLength >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const isJpeg = b.byteLength >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const isWebp =
    b.byteLength >= 12 &&
    Buffer.from(b.subarray(0, 4)).toString("ascii") === "RIFF" &&
    Buffer.from(b.subarray(8, 12)).toString("ascii") === "WEBP";

  if (isPng) return "image/png";
  if (isJpeg) return "image/jpeg";
  if (isWebp) return "image/webp";

  throw new HttpError(
    400,
    "INVALID_IMAGE_FILE",
    "Image must be a valid PNG, JPEG, or WebP file",
  );
}

export async function uploadPublicMediaAsAdmin(
  accessToken: string | null | undefined,
  fileInput: { fileName: string; mimeType: string; bytes: Uint8Array },
  deps?: ContentServiceDeps,
): Promise<{ url: string }> {
  await requireAdminSession(accessToken, deps);
  const normalizedMime = validatePublicImageUpload(fileInput);
  return resolveRepo(deps).uploadPublicMedia(fileInput.bytes, normalizedMime);
}

export async function seedStarterContentAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<SeedSummary> {
  await requireAdminSession(accessToken, deps);
  return seedPortfolioContent(resolveRepo(deps));
}

export async function getIntegrationSettingsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<IntegrationSettingsPublic> {
  await requireAdminSession(accessToken, deps);
  const stored = await resolveRepo(deps).getIntegrationSettings();
  const env = parseEnv();
  const groqEnvFallback = Boolean(env.GROQ_API_KEY);
  const deepgramEnvFallback = Boolean(env.DEEPGRAM_API_KEY);
  return {
    groqConfigured: Boolean(stored?.groqApiKeyEncrypted) || groqEnvFallback,
    groqEnvFallback: !stored?.groqApiKeyEncrypted && groqEnvFallback,
    groqKeyHint: stored?.groqKeyHint,
    groqModel: stored?.groqModel ?? DEFAULT_GROQ_MODEL,
    deepgramConfigured: Boolean(stored?.deepgramApiKeyEncrypted) || deepgramEnvFallback,
    deepgramEnvFallback: !stored?.deepgramApiKeyEncrypted && deepgramEnvFallback,
    deepgramKeyHint: stored?.deepgramKeyHint,
    resendConfigured: Boolean(getResendEnv()),
    convexConfigured: Boolean(env.NEXT_PUBLIC_CONVEX_URL && env.CONVEX_SERVER_SECRET),
    updatedAt: stored?.updatedAt,
  };
}

export async function updateIntegrationSettingsAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<IntegrationSettingsPublic> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(
    integrationSettingsInputSchema,
    rawInput,
    "Invalid integration settings",
  );
  const repo = resolveRepo(deps);
  const secret = resolveEncryptionSecret(deps);

  const groqApiKeyEncrypted = parsed.groqApiKey
    ? encryptSecret(parsed.groqApiKey, secret)
    : undefined;
  const groqKeyHint = parsed.groqApiKey ? maskSecret(parsed.groqApiKey) : undefined;

  const deepgramApiKeyEncrypted = parsed.deepgramApiKey
    ? encryptSecret(parsed.deepgramApiKey, secret)
    : undefined;
  const deepgramKeyHint = parsed.deepgramApiKey ? maskSecret(parsed.deepgramApiKey) : undefined;

  await repo.upsertIntegrationSettings({
    groqApiKeyEncrypted,
    groqKeyHint,
    groqModel: parsed.groqModel,
    clearGroqKey: parsed.clearGroqKey,
    deepgramApiKeyEncrypted,
    deepgramKeyHint,
    clearDeepgramKey: parsed.clearDeepgramKey,
    updatedAt: resolveNow(deps).toISOString(),
  });

  return getIntegrationSettingsAsAdmin(accessToken, deps);
}

async function resolveDeepgramApiKey(
  repo: ContentRepository,
  deps?: ContentServiceDeps,
): Promise<string | undefined> {
  const stored = await repo.getIntegrationSettings();
  const secret = resolveEncryptionSecret(deps);
  const decrypted = stored?.deepgramApiKeyEncrypted
    ? decryptSecret(stored.deepgramApiKeyEncrypted, secret)
    : null;
  return decrypted ?? parseEnv().DEEPGRAM_API_KEY;
}

export async function transcribeAudioAsAdmin(
  accessToken: string | null | undefined,
  audioInput: { bytes: Uint8Array; mimeType: string; language?: string },
  deps?: ContentServiceDeps,
): Promise<DeepgramTranscriptionResult> {
  await requireAdminSession(accessToken, deps);
  const repo = resolveRepo(deps);
  const apiKey = await resolveDeepgramApiKey(repo, deps);
  return transcribeAudioWithDeepgram({
    bytes: audioInput.bytes,
    mimeType: audioInput.mimeType,
    language: audioInput.language,
    apiKey,
    fetchImpl: deps?.fetchImpl,
  });
}

function toPublicSocialAccount(account: SocialAccountRecord): SocialAccountPublic {
  const { webhookUrlEncrypted, ...rest } = account;
  return {
    ...rest,
    hasWebhook: Boolean(webhookUrlEncrypted),
  };
}

export async function listSocialAccountsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<SocialAccountPublic[]> {
  await requireAdminSession(accessToken, deps);
  const accounts = await resolveRepo(deps).listSocialAccounts();
  return accounts.map(toPublicSocialAccount);
}

export async function upsertSocialAccountAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<SocialAccountPublic> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(socialAccountInputSchema, rawInput, "Invalid social account details");
  const repo = resolveRepo(deps);
  const secret = resolveEncryptionSecret(deps);
  const existing = (await repo.listSocialAccounts()).find(
    (item) => item.platform === parsed.platform,
  );

  const saved = await repo.upsertSocialAccount({
    id: existing?.id ?? `soc-acc-${randomUUID()}`,
    platform: parsed.platform,
    handle: parsed.handle,
    profileUrl: parsed.profileUrl,
    connected: parsed.connected,
    automationMode: parsed.automationMode,
    webhookUrlEncrypted: parsed.webhookUrl
      ? encryptSecret(parsed.webhookUrl, secret)
      : undefined,
    clearWebhook: parsed.clearWebhook,
    notes: parsed.notes,
    updatedAt: resolveNow(deps).toISOString(),
  });

  return toPublicSocialAccount(saved);
}

export async function deleteSocialAccountAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteSocialAccount(id);
  if (!deleted) {
    throw new HttpError(404, "SOCIAL_ACCOUNT_NOT_FOUND", "Social account not found");
  }
}

export async function listSocialPostsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<SocialPost[]> {
  await requireAdminSession(accessToken, deps);
  const posts = await resolveRepo(deps).listSocialPosts();
  return posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createSocialPostAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<SocialPost> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(socialPostInputSchema, rawInput, "Invalid social post payload");
  return resolveRepo(deps).createSocialPost({
    ...parsed,
    id: `soc-post-${randomUUID()}`,
    createdAt: resolveNow(deps).toISOString(),
  });
}

export async function updateSocialPostAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<SocialPost> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(socialPostUpdateSchema, rawInput, "Invalid social post update");
  const updated = await resolveRepo(deps).updateSocialPost(id, parsed);
  if (!updated) {
    throw new HttpError(404, "SOCIAL_POST_NOT_FOUND", "Social post not found");
  }
  return updated;
}

export async function deleteSocialPostAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteSocialPost(id);
  if (!deleted) {
    throw new HttpError(404, "SOCIAL_POST_NOT_FOUND", "Social post not found");
  }
}

export async function draftSocialPostsAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<{ drafts: Record<SocialPlatform, string>; engine: "groq" | "template" }> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(
    socialDraftGenerationInputSchema,
    rawInput,
    "Invalid social post draft input",
  );
  const repo = resolveRepo(deps);
  const groqOpts = await resolveGroqConfig(repo, deps);
  return draftSocialPostsWithGroq(parsed, groqOpts);
}

export async function dispatchSocialPostAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<SocialPost> {
  await requireAdminSession(accessToken, deps);
  const repo = resolveRepo(deps);
  const post = (await repo.listSocialPosts()).find((item) => item.id === id);
  if (!post) {
    throw new HttpError(404, "SOCIAL_POST_NOT_FOUND", "Social post not found");
  }

  const account = (await repo.listSocialAccounts()).find(
    (item) => item.platform === post.platform && item.connected,
  );

  if (account?.automationMode === "webhook_bridge" && account.webhookUrlEncrypted) {
    const webhookUrl = decryptSecret(account.webhookUrlEncrypted, resolveEncryptionSecret(deps));
    if (webhookUrl && !isSafePublicWebhookUrl(webhookUrl)) {
      const failed = await repo.updateSocialPost(id, {
        status: "failed",
        statusNote: "Blocked unsafe webhook URL",
      });
      return failed ?? post;
    }
    if (webhookUrl) {
      const fetchFn = deps?.fetchImpl ?? fetch;
      try {
        const res = await fetchFn(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          redirect: "error",
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            platform: post.platform,
            handle: account.handle,
            content: post.content,
            mediaUrl: post.mediaUrl,
            scheduledFor: post.scheduledFor,
          }),
        });
        if (!res.ok) {
          const failed = await repo.updateSocialPost(id, {
            status: "failed",
            statusNote: `Webhook responded with HTTP ${res.status}`,
          });
          return failed ?? post;
        }
        const published = await repo.updateSocialPost(id, {
          status: "published",
          publishedAt: resolveNow(deps).toISOString(),
          statusNote: "Dispatched via configured social webhook bridge.",
        });
        return published ?? post;
      } catch (error) {
        const msg = error instanceof Error ? error.message : "Network error";
        const failed = await repo.updateSocialPost(id, {
          status: "failed",
          statusNote: `Webhook error: ${msg}`,
        });
        return failed ?? post;
      }
    }
  }

  const manualReady = await repo.updateSocialPost(id, {
    status: "manual_ready",
    statusNote:
      "Ready for manual posting — direct API publishing is unavailable without a connected webhook bridge.",
  });
  return manualReady ?? post;
}

export async function trackPublicAnalyticsEvent(
  rawInput: unknown,
  clientIp: string,
  deps?: ContentServiceDeps,
): Promise<{ tracked: boolean }> {
  if (!deps?.analyticsRateLimitChecked) {
    enforceAnalyticsRateLimit(clientIp, deps);
  }

  const parsed = parseOrThrow(analyticsEventInputSchema, rawInput, "Invalid analytics event");
  await resolveRepo(deps).recordAnalyticsEvent({
    ...parsed,
    path: normalizeAnalyticsPath(parsed.path),
    id: `evt-${randomUUID()}`,
    createdAt: resolveNow(deps).toISOString(),
  });
  return { tracked: true };
}

export async function getAnalyticsSummaryAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<AnalyticsSummary> {
  await requireAdminSession(accessToken, deps);
  const repo = resolveRepo(deps);
  const now = resolveNow(deps);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [events, enquiries, videoMetrics] = await Promise.all([
    repo.listAnalyticsEvents(thirtyDaysAgo),
    repo.listEnquiries(),
    repo.listVideoMetrics(),
  ]);

  const sessions = new Set<string>();
  let totalPageViews30d = 0;
  let viewsLast7Days = 0;
  let viewsPrevious7Days = 0;
  const pageCounts = new Map<string, number>();
  const projectCounts = new Map<string, { slug: string; title: string; views: number }>();
  const insightCounts = new Map<string, { slug: string; title: string; views: number }>();
  const resourceCounts = new Map<string, number>();
  const dayBuckets30 = new Map<string, number>();

  for (let offset = 29; offset >= 0; offset--) {
    const d = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    dayBuckets30.set(key, 0);
  }

  for (const evt of events) {
    sessions.add(evt.sessionKey);

    if (evt.eventType === "page_view") {
      totalPageViews30d++;
      if (evt.createdAt >= sevenDaysAgo) {
        viewsLast7Days++;
      } else if (evt.createdAt >= fourteenDaysAgo) {
        viewsPrevious7Days++;
      }
      const dayKey = evt.createdAt.slice(0, 10);
      if (dayBuckets30.has(dayKey)) {
        dayBuckets30.set(dayKey, (dayBuckets30.get(dayKey) ?? 0) + 1);
      }
      const normalizedPath = normalizeAnalyticsPath(evt.path);
      pageCounts.set(normalizedPath, (pageCounts.get(normalizedPath) ?? 0) + 1);
    } else if (evt.eventType === "project_view" && evt.entitySlug) {
      const prev = projectCounts.get(evt.entitySlug);
      projectCounts.set(evt.entitySlug, {
        slug: evt.entitySlug,
        title: evt.entityTitle ?? evt.entitySlug,
        views: (prev?.views ?? 0) + 1,
      });
    } else if (evt.eventType === "insight_view" && evt.entitySlug) {
      const prev = insightCounts.get(evt.entitySlug);
      insightCounts.set(evt.entitySlug, {
        slug: evt.entitySlug,
        title: evt.entityTitle ?? evt.entitySlug,
        views: (prev?.views ?? 0) + 1,
      });
    } else if (evt.eventType === "resource_click") {
      const key = evt.entityTitle ?? evt.path;
      resourceCounts.set(key, (resourceCounts.get(key) ?? 0) + 1);
    }
  }

  const dailyTrend30Days = Array.from(dayBuckets30.entries()).map(([date, views]) => ({
    date,
    label: date.slice(5),
    views,
  }));
  const dailyTrend = dailyTrend30Days.slice(-7);

  const uniqueSessions = sessions.size;
  const pagesPerSession =
    uniqueSessions > 0 ? Number((totalPageViews30d / uniqueSessions).toFixed(1)) : 0;
  const enquiriesLast30Days = enquiries.filter((e) => e.createdAt >= thirtyDaysAgo).length;
  const enquiryConversionRatePct =
    uniqueSessions > 0
      ? Number(((enquiriesLast30Days / uniqueSessions) * 100).toFixed(1))
      : 0;

  const byPlatformMap = new Map<string, { views: number; count: number }>();
  let totalVideoViews = 0;
  let totalVideoLikes = 0;
  let totalVideoComments = 0;
  for (const vm of videoMetrics) {
    totalVideoViews += vm.views;
    totalVideoLikes += vm.likes;
    totalVideoComments += vm.comments;
    const prev = byPlatformMap.get(vm.platform) ?? { views: 0, count: 0 };
    byPlatformMap.set(vm.platform, {
      views: prev.views + vm.views,
      count: prev.count + 1,
    });
  }

  return {
    totalViews: totalPageViews30d,
    uniqueSessions,
    viewsLast7Days,
    viewsPrevious7Days,
    viewsLast30Days: totalPageViews30d,
    pagesPerSession,
    enquiryConversionRatePct,
    dailyTrend,
    dailyTrend30Days,
    topPages: Array.from(pageCounts.entries())
      .map(([rawPath, views]) => {
        const display = formatRouteDisplay(rawPath);
        return { path: display.path, label: display.label, views };
      })
      .sort((a, b) => b.views - a.views)
      .slice(0, 6),
    topProjects: Array.from(projectCounts.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, 5),
    topInsights: Array.from(insightCounts.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, 5),
    topResources: Array.from(resourceCounts.entries())
      .map(([title, clicks]) => ({ title, clicks }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 5),
    enquiryBreakdown: {
      total: enquiries.length,
      byStatus: {
        new: enquiries.filter((e) => e.status === "new").length,
        contacted: enquiries.filter((e) => e.status === "contacted").length,
        completed: enquiries.filter((e) => e.status === "completed").length,
      },
      byType: {
        mentorship: enquiries.filter((e) => e.type === "mentorship").length,
        organization: enquiries.filter((e) => e.type === "organization").length,
        general: enquiries.filter((e) => e.type === "general").length,
      },
    },
    videoSummary: {
      totalEntries: videoMetrics.length,
      totalViews: totalVideoViews,
      totalLikes: totalVideoLikes,
      totalComments: totalVideoComments,
      byPlatform: Array.from(byPlatformMap.entries()).map(([platform, stats]) => ({
        platform,
        views: stats.views,
        count: stats.count,
      })),
    },
  };
}

export async function listVideoMetricsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<VideoMetric[]> {
  await requireAdminSession(accessToken, deps);
  const items = await resolveRepo(deps).listVideoMetrics();
  return items.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

export async function createVideoMetricAsAdmin(
  accessToken: string | null | undefined,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<VideoMetric> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(videoMetricInputSchema, rawInput, "Invalid video metric payload");
  return resolveRepo(deps).createVideoMetric({
    ...parsed,
    id: `vm-${randomUUID()}`,
    createdAt: resolveNow(deps).toISOString(),
  });
}

export async function updateVideoMetricAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  rawInput: unknown,
  deps?: ContentServiceDeps,
): Promise<VideoMetric> {
  await requireAdminSession(accessToken, deps);
  const parsed = parseOrThrow(videoMetricUpdateSchema, rawInput, "Invalid video metric update");
  const updated = await resolveRepo(deps).updateVideoMetric(id, parsed);
  if (!updated) {
    throw new HttpError(404, "VIDEO_METRIC_NOT_FOUND", "Video metric entry not found");
  }
  return updated;
}

export async function deleteVideoMetricAsAdmin(
  accessToken: string | null | undefined,
  id: string,
  deps?: ContentServiceDeps,
): Promise<void> {
  await requireAdminSession(accessToken, deps);
  const deleted = await resolveRepo(deps).deleteVideoMetric(id);
  if (!deleted) {
    throw new HttpError(404, "VIDEO_METRIC_NOT_FOUND", "Video metric entry not found");
  }
}
