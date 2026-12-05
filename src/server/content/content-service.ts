import { randomBytes, randomUUID } from "node:crypto";
import type { z } from "zod";
import {
  sendEnquiryNotification,
  sendNewsletterBroadcast,
  sendNewsletterWelcomeEmail,
  type EmailNotificationResult,
} from "@/lib/email";
import { getSiteUrl } from "@/lib/env";
import { HttpError } from "@/lib/http-error";
import { OWNER_PROFILE } from "@/lib/site-profile";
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
import { extractCvDataFromBuffer, validateCvUploadInput } from "@/server/cv/cv-extractor";
import {
  getDefaultContentRepository,
  type ContentRepository,
} from "./content-repository";

export interface ContentServiceDeps extends AuthServiceDeps {
  repository?: ContentRepository;
  enquiryRateLimiter?: LoginRateLimiter;
  searchRateLimiter?: LoginRateLimiter;
  newsletterRateLimiter?: LoginRateLimiter;
  now?: () => Date;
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

export function getDefaultSiteProfile(): SiteProfile {
  return {
    name: OWNER_PROFILE.name,
    role: OWNER_PROFILE.role,
    tagline: OWNER_PROFILE.tagline,
    availabilityLabel: OWNER_PROFILE.availabilityLabel,
    portraitPath: OWNER_PROFILE.portraitPath,
    location: OWNER_PROFILE.location,
    mentorshipFeeNgn: OWNER_PROFILE.mentorshipFeeNgn,
    aboutStory: [...OWNER_PROFILE.aboutStory],
    highlights: OWNER_PROFILE.highlights.map((item) => ({ ...item })),
    socialLinks: OWNER_PROFILE.socialLinks.map((item) => ({ ...item })),
  };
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
    return stored ?? getDefaultSiteProfile();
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
  return projects
    .filter((project) => project.status === "published")
    .filter((project) => (options.featuredOnly ? project.featured : true))
    .filter((project) =>
      options.category && options.category !== "all"
        ? project.category.toLowerCase() === options.category.toLowerCase()
        : true,
    )
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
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
  return insights
    .filter((insight) => isInsightPubliclyVisible(insight, now))
    .filter((insight) =>
      options.type && options.type !== "all" ? insight.type === options.type : true,
    )
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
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
  return resources
    .filter((resource) => resource.status === "published")
    .filter((resource) =>
      options.type && options.type !== "all" ? resource.type === options.type : true,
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
  return resolveRepo(deps).listProjects();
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

  const updates = {
    ...parsed,
    publishedAt:
      parsed.status === "published" && !parsed.publishedAt
        ? resolveNow(deps).toISOString()
        : parsed.publishedAt,
  };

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
  return resolveRepo(deps).listInsights();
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

  const updates = {
    ...parsed,
    publishedAt:
      parsed.status === "published" && !parsed.publishedAt
        ? resolveNow(deps).toISOString()
        : parsed.publishedAt,
  };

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
  return resolveRepo(deps).listResources();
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
  return stored ?? getDefaultSiteProfile();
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

// --- Private CV Upload, Extraction & Approval ---

export async function listCvUploadsAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<CvUploadRecord[]> {
  await requireAdminSession(accessToken, deps);
  return resolveRepo(deps).listCvUploads();
}

export async function uploadCvAsAdmin(
  accessToken: string | null | undefined,
  fileInput: { fileName: string; mimeType: string; bytes: Uint8Array },
  deps?: ContentServiceDeps,
): Promise<CvUploadRecord> {
  await requireAdminSession(accessToken, deps);
  const { normalizedMimeType } = validateCvUploadInput(fileInput);
  const extractedData = extractCvDataFromBuffer(
    fileInput.bytes,
    normalizedMimeType,
    fileInput.fileName,
  );

  const record: CvUploadRecord = {
    id: `cv-${randomUUID()}`,
    fileName: fileInput.fileName.trim(),
    mimeType: normalizedMimeType,
    fileSizeBytes: fileInput.bytes.byteLength,
    status: "pending",
    extractedData,
    uploadedAt: resolveNow(deps).toISOString(),
  };

  return resolveRepo(deps).createCvUpload(record, fileInput.bytes);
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

  if (parsed.aboutHighlight) {
    const currentProfile = (await repo.getSiteProfile()) ?? getDefaultSiteProfile();
    if (!currentProfile.aboutStory.includes(parsed.aboutHighlight)) {
      const updatedStory = [...currentProfile.aboutStory, parsed.aboutHighlight].slice(0, 8);
      await repo.upsertSiteProfile({
        name: currentProfile.name,
        role: currentProfile.role,
        tagline: currentProfile.tagline,
        availabilityLabel: currentProfile.availabilityLabel,
        location: currentProfile.location,
        mentorshipFeeNgn: currentProfile.mentorshipFeeNgn,
        aboutStory: updatedStory,
        highlights: currentProfile.highlights,
        socialLinks: currentProfile.socialLinks,
        updatedAt: resolveNow(deps).toISOString(),
      });
    }
  }

  const updatedUpload = await repo.updateCvUpload(id, {
    status: "approved",
    reviewedAt: resolveNow(deps).toISOString(),
  });

  if (!updatedUpload) {
    throw new HttpError(404, "CV_UPLOAD_NOT_FOUND", "CV upload record not found");
  }

  return {
    upload: updatedUpload,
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
