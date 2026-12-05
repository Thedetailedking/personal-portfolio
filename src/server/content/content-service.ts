import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { HttpError } from "@/lib/http-error";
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
  getDefaultContentRepository,
  type ContentRepository,
} from "./content-repository";

export interface ContentServiceDeps extends AuthServiceDeps {
  repository?: ContentRepository;
  enquiryRateLimiter?: LoginRateLimiter;
  now?: () => Date;
}

const defaultEnquiryRateLimiter = new LoginRateLimiter({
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

function isInsightPubliclyVisible(insight: Insight, now: Date): boolean {
  if (insight.status === "published") {
    return true;
  }
  if (insight.status === "scheduled" && insight.publishedAt) {
    return new Date(insight.publishedAt).getTime() <= now.getTime();
  }
  return false;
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

  return resolveRepo(deps).createEnquiry(enquiry);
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

export async function listEnquiriesAsAdmin(
  accessToken: string | null | undefined,
  deps?: ContentServiceDeps,
): Promise<Enquiry[]> {
  await requireAdminSession(accessToken, deps);
  return resolveRepo(deps).listEnquiries();
}
