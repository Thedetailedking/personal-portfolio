import { makeFunctionReference } from "convex/server";
import { createConvexHttpClient, hashPassword, type ConvexProviderDeps } from "@/lib/convex";
import { requireConvexServerSecret } from "@/lib/env";
import type { ContentRepository } from "./content-repository";
import { getDefaultSiteProfile } from "./content-service";
import {
  SEED_INSIGHTS,
  SEED_PROJECTS,
  SEED_RESOURCES,
  SEED_SKILLS,
  SEED_TESTIMONIALS,
} from "./seed-data";

export interface SeedSummary {
  skillsAdded: number;
  projectsAdded: number;
  insightsAdded: number;
  resourcesAdded: number;
  testimonialsAdded: number;
  profileSeeded: boolean;
}

export async function seedPortfolioContent(repo: ContentRepository): Promise<SeedSummary> {
  const [existingSkills, existingProjects, existingInsights, existingResources, existingTestimonials, existingProfile] =
    await Promise.all([
      repo.listSkills(),
      repo.listProjects(),
      repo.listInsights(),
      repo.listResources(),
      repo.listTestimonials(),
      repo.getSiteProfile(),
    ]);

  const skillIds = new Set(existingSkills.map((item) => item.id));
  const projectSlugs = new Set(existingProjects.map((item) => item.slug));
  const insightSlugs = new Set(existingInsights.map((item) => item.slug));
  const resourceIds = new Set(existingResources.map((item) => item.id));
  const testimonialIds = new Set(existingTestimonials.map((item) => item.id));

  let skillsAdded = 0;
  for (const skill of SEED_SKILLS) {
    if (!skillIds.has(skill.id)) {
      await repo.createSkill(skill);
      skillsAdded++;
    }
  }

  let projectsAdded = 0;
  for (const project of SEED_PROJECTS) {
    if (!projectSlugs.has(project.slug)) {
      await repo.createProject(project);
      projectsAdded++;
    }
  }

  let insightsAdded = 0;
  for (const insight of SEED_INSIGHTS) {
    if (!insightSlugs.has(insight.slug)) {
      await repo.createInsight(insight);
      insightsAdded++;
    }
  }

  let resourcesAdded = 0;
  for (const resource of SEED_RESOURCES) {
    if (!resourceIds.has(resource.id)) {
      await repo.createResource(resource);
      resourcesAdded++;
    }
  }

  let testimonialsAdded = 0;
  for (const testimonial of SEED_TESTIMONIALS) {
    if (!testimonialIds.has(testimonial.id)) {
      await repo.createTestimonial(testimonial);
      testimonialsAdded++;
    }
  }

  let profileSeeded = false;
  if (!existingProfile) {
    const defaults = getDefaultSiteProfile();
    await repo.upsertSiteProfile({
      name: defaults.name,
      role: defaults.role,
      tagline: defaults.tagline,
      availabilityLabel: defaults.availabilityLabel,
      location: defaults.location,
      mentorshipFeeNgn: defaults.mentorshipFeeNgn,
      aboutStory: defaults.aboutStory,
      highlights: defaults.highlights,
      socialLinks: defaults.socialLinks,
      updatedAt: new Date().toISOString(),
    });
    profileSeeded = true;
  }

  return {
    skillsAdded,
    projectsAdded,
    insightsAdded,
    resourcesAdded,
    testimonialsAdded,
    profileSeeded,
  };
}

const upsertAdminUserRef = makeFunctionReference<"mutation">("auth:upsertAdminUser");

export async function upsertAdminCredentials(
  email: string,
  password: string,
  deps: ConvexProviderDeps = {},
): Promise<{ id: string; email: string; created: boolean }> {
  if (!email.trim() || password.length < 8) {
    throw new Error("Admin email and a password of at least 8 characters are required.");
  }
  const client = (deps.createClient ?? (() => createConvexHttpClient()))();
  const serverSecret = (deps.getServerSecret ?? (() => requireConvexServerSecret()))();
  return (await client.mutation(upsertAdminUserRef, {
    serverSecret,
    email: email.trim().toLowerCase(),
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  })) as { id: string; email: string; created: boolean };
}
