import { mutationGeneric, queryGeneric, type GenericMutationCtx } from "convex/server";
import type { DataModel, Doc } from "./_generated/dataModel";
import { v } from "convex/values";

function constantTimeEqualStrings(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

// Every Convex query and mutation enforces CONVEX_SERVER_SECRET inside Convex so
// direct calls to NEXT_PUBLIC_CONVEX_URL can never bypass Next.js auth or leak drafts.
function assertServerSecret(provided: string): void {
  const expected = process.env.CONVEX_SERVER_SECRET;
  if (!expected || !constantTimeEqualStrings(provided, expected)) {
    throw new Error("UNAUTHORIZED_SERVER_CALL");
  }
}

type MutableTable =
  | "skills"
  | "projects"
  | "insights"
  | "resources"
  | "testimonials"
  | "enquiries"
  | "cvUploads"
  | "newsletterSubscribers"
  | "socialAccounts"
  | "socialPosts"
  | "videoMetrics";

async function findByExternalId<T extends MutableTable>(
  ctx: GenericMutationCtx<DataModel>,
  table: T,
  externalId: string,
): Promise<Doc<T> | null> {
  switch (table) {
    case "skills":
      return (await ctx.db
        .query("skills")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "projects":
      return (await ctx.db
        .query("projects")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "insights":
      return (await ctx.db
        .query("insights")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "resources":
      return (await ctx.db
        .query("resources")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "testimonials":
      return (await ctx.db
        .query("testimonials")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "enquiries":
      return (await ctx.db
        .query("enquiries")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "cvUploads":
      return (await ctx.db
        .query("cvUploads")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "newsletterSubscribers":
      return (await ctx.db
        .query("newsletterSubscribers")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "socialAccounts":
      return (await ctx.db
        .query("socialAccounts")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "socialPosts":
      return (await ctx.db
        .query("socialPosts")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
    case "videoMetrics":
      return (await ctx.db
        .query("videoMetrics")
        .withIndex("by_external_id", (q) => q.eq("externalId", externalId))
        .unique()) as Doc<T> | null;
  }
}

export const listSkills = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("skills").withIndex("by_sort_order").collect();
  },
});

export const createSkill = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    name: v.string(),
    category: v.string(),
    sortOrder: v.number(),
    isVisible: v.boolean(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("skills", doc);
    return doc;
  },
});

export const updateSkill = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    name: v.optional(v.string()),
    category: v.optional(v.string()),
    sortOrder: v.optional(v.number()),
    isVisible: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "skills", args.externalId);
    if (!existing) return null;
    const { serverSecret: _, externalId: __, ...updates } = args;
    void _;
    void __;
    await ctx.db.patch(existing._id, updates);
    return await ctx.db.get(existing._id);
  },
});

export const deleteSkill = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "skills", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

export const listProjects = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("projects").collect();
  },
});

export const getProjectBySlug = queryGeneric({
  args: { serverSecret: v.string(), slug: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db
      .query("projects")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
  },
});

export const createProject = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    slug: v.string(),
    title: v.string(),
    summary: v.string(),
    category: v.string(),
    coverImage: v.optional(v.string()),
    problem: v.string(),
    approach: v.string(),
    technologies: v.array(v.string()),
    implementation: v.string(),
    results: v.string(),
    screenshots: v.array(v.string()),
    liveUrl: v.optional(v.string()),
    featured: v.boolean(),
    sortOrder: v.optional(v.number()),
    visualMode: v.optional(v.string()),
    visualPreset: v.optional(v.string()),
    status: v.union(v.literal("draft"), v.literal("published"), v.literal("archived")),
    publishedAt: v.optional(v.string()),
    seoTitle: v.optional(v.string()),
    seoDescription: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("projects", doc);
    return doc;
  },
});

export const updateProject = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    slug: v.optional(v.string()),
    title: v.optional(v.string()),
    summary: v.optional(v.string()),
    category: v.optional(v.string()),
    coverImage: v.optional(v.string()),
    problem: v.optional(v.string()),
    approach: v.optional(v.string()),
    technologies: v.optional(v.array(v.string())),
    implementation: v.optional(v.string()),
    results: v.optional(v.string()),
    screenshots: v.optional(v.array(v.string())),
    liveUrl: v.optional(v.string()),
    featured: v.optional(v.boolean()),
    sortOrder: v.optional(v.number()),
    visualMode: v.optional(v.string()),
    visualPreset: v.optional(v.string()),
    status: v.optional(v.union(v.literal("draft"), v.literal("published"), v.literal("archived"))),
    publishedAt: v.optional(v.string()),
    seoTitle: v.optional(v.string()),
    seoDescription: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "projects", args.externalId);
    if (!existing) return null;
    const { serverSecret: _, externalId: __, ...updates } = args;
    void _;
    void __;
    await ctx.db.patch(existing._id, updates);
    return await ctx.db.get(existing._id);
  },
});

export const deleteProject = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "projects", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

export const listInsights = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("insights").collect();
  },
});

export const getInsightBySlug = queryGeneric({
  args: { serverSecret: v.string(), slug: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db
      .query("insights")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
  },
});

export const createInsight = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    slug: v.string(),
    type: v.union(v.literal("article"), v.literal("short_post"), v.literal("video")),
    title: v.string(),
    summary: v.string(),
    body: v.optional(v.string()),
    externalUrl: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    platform: v.optional(v.string()),
    tags: v.array(v.string()),
    sortOrder: v.optional(v.number()),
    status: v.union(
      v.literal("draft"),
      v.literal("published"),
      v.literal("scheduled"),
      v.literal("archived"),
    ),
    publishedAt: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("insights", doc);
    return doc;
  },
});

export const updateInsight = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    slug: v.optional(v.string()),
    type: v.optional(v.union(v.literal("article"), v.literal("short_post"), v.literal("video"))),
    title: v.optional(v.string()),
    summary: v.optional(v.string()),
    body: v.optional(v.string()),
    externalUrl: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    platform: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    sortOrder: v.optional(v.number()),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("published"),
        v.literal("scheduled"),
        v.literal("archived"),
      ),
    ),
    publishedAt: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "insights", args.externalId);
    if (!existing) return null;
    const { serverSecret: _, externalId: __, ...updates } = args;
    void _;
    void __;
    await ctx.db.patch(existing._id, updates);
    return await ctx.db.get(existing._id);
  },
});

export const deleteInsight = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "insights", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

export const listResources = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("resources").collect();
  },
});

export const createResource = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    title: v.string(),
    description: v.string(),
    category: v.string(),
    type: v.union(
      v.literal("video"),
      v.literal("repository"),
      v.literal("download"),
      v.literal("tool"),
    ),
    previewImage: v.optional(v.string()),
    accessUrl: v.string(),
    instructions: v.optional(v.string()),
    sortOrder: v.optional(v.number()),
    status: v.union(v.literal("draft"), v.literal("published"), v.literal("hidden")),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("resources", doc);
    return doc;
  },
});

export const updateResource = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    type: v.optional(
      v.union(
        v.literal("video"),
        v.literal("repository"),
        v.literal("download"),
        v.literal("tool"),
      ),
    ),
    previewImage: v.optional(v.string()),
    accessUrl: v.optional(v.string()),
    instructions: v.optional(v.string()),
    sortOrder: v.optional(v.number()),
    status: v.optional(v.union(v.literal("draft"), v.literal("published"), v.literal("hidden"))),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "resources", args.externalId);
    if (!existing) return null;
    const { serverSecret: _, externalId: __, ...updates } = args;
    void _;
    void __;
    await ctx.db.patch(existing._id, updates);
    return await ctx.db.get(existing._id);
  },
});

export const deleteResource = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "resources", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

export const listTestimonials = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("testimonials").collect();
  },
});

export const createTestimonial = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    authorName: v.string(),
    role: v.string(),
    organization: v.string(),
    quote: v.string(),
    avatarUrl: v.optional(v.string()),
    status: v.union(v.literal("draft"), v.literal("published"), v.literal("hidden")),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("testimonials", doc);
    return doc;
  },
});

export const updateTestimonial = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    authorName: v.optional(v.string()),
    role: v.optional(v.string()),
    organization: v.optional(v.string()),
    quote: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    status: v.optional(v.union(v.literal("draft"), v.literal("published"), v.literal("hidden"))),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "testimonials", args.externalId);
    if (!existing) return null;
    const { serverSecret: _, externalId: __, ...updates } = args;
    void _;
    void __;
    await ctx.db.patch(existing._id, updates);
    return await ctx.db.get(existing._id);
  },
});

export const deleteTestimonial = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "testimonials", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

export const listEnquiries = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("enquiries").collect();
  },
});

export const createEnquiry = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    type: v.union(v.literal("mentorship"), v.literal("organization"), v.literal("general")),
    fullName: v.string(),
    email: v.string(),
    organizationName: v.optional(v.string()),
    roleOrGoal: v.optional(v.string()),
    message: v.string(),
    status: v.union(v.literal("new"), v.literal("contacted"), v.literal("completed")),
    createdAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("enquiries", doc);
    return doc;
  },
});

export const updateEnquiryStatus = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    status: v.union(v.literal("new"), v.literal("contacted"), v.literal("completed")),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "enquiries", args.externalId);
    if (!existing) return null;
    await ctx.db.patch(existing._id, { status: args.status });
    return await ctx.db.get(existing._id);
  },
});

export const deleteEnquiry = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "enquiries", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

export const getSiteProfile = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db
      .query("siteProfile")
      .withIndex("by_external_id", (q) => q.eq("externalId", "primary"))
      .unique();
  },
});

export const upsertSiteProfile = mutationGeneric({
  args: {
    serverSecret: v.string(),
    name: v.string(),
    role: v.string(),
    tagline: v.string(),
    availabilityLabel: v.string(),
    location: v.string(),
    mentorshipFeeNgn: v.string(),
    portraitUrl: v.optional(v.string()),
    defaultSeoDescription: v.optional(v.string()),
    showTestimonialsOnHome: v.optional(v.boolean()),
    aboutStory: v.array(v.string()),
    highlights: v.array(
      v.object({
        label: v.string(),
        value: v.string(),
      }),
    ),
    mentorshipIncludes: v.optional(v.array(v.string())),
    mentorshipSteps: v.optional(
      v.array(
        v.object({
          step: v.string(),
          title: v.string(),
          text: v.string(),
        }),
      ),
    ),
    experienceEntries: v.optional(
      v.array(
        v.object({
          role: v.string(),
          organization: v.string(),
          period: v.string(),
          summary: v.string(),
        }),
      ),
    ),
    educationEntries: v.optional(
      v.array(
        v.object({
          credential: v.string(),
          institution: v.string(),
          period: v.string(),
          details: v.optional(v.string()),
        }),
      ),
    ),
    careerJourney: v.optional(
      v.array(
        v.object({
          year: v.string(),
          stage: v.string(),
          title: v.string(),
          summary: v.string(),
          tools: v.array(v.string()),
        }),
      ),
    ),
    socialLinks: v.array(
      v.object({
        label: v.string(),
        href: v.string(),
      }),
    ),
    updatedAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    const existing = await ctx.db
      .query("siteProfile")
      .withIndex("by_external_id", (q) => q.eq("externalId", "primary"))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, doc);
      return await ctx.db.get(existing._id);
    }

    await ctx.db.insert("siteProfile", {
      externalId: "primary",
      ...doc,
    });
    return { externalId: "primary", ...doc };
  },
});

export const generateCvUploadUrl = mutationGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.storage.generateUploadUrl();
  },
});

export const listCvUploads = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("cvUploads").collect();
  },
});

export const createCvUpload = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    storageId: v.id("_storage"),
    fileName: v.string(),
    mimeType: v.string(),
    fileSizeBytes: v.optional(v.number()),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
    extractedData: v.optional(v.string()),
    rawText: v.optional(v.string()),
    uploadedAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("cvUploads", doc);
    return doc;
  },
});

export const updateCvUpload = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    status: v.optional(v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected"))),
    extractedData: v.optional(v.string()),
    reviewedAt: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "cvUploads", args.externalId);
    if (!existing) return null;
    const { serverSecret: _, externalId: __, ...updates } = args;
    void _;
    void __;
    await ctx.db.patch(existing._id, updates);
    return await ctx.db.get(existing._id);
  },
});

export const deleteCvUpload = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "cvUploads", args.externalId);
    if (!existing) return { deleted: false };
    // Remove the underlying private Convex File Storage blob alongside the metadata record.
    await ctx.storage.delete(existing.storageId);
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

export const searchPublicContent = queryGeneric({
  args: {
    serverSecret: v.string(),
    query: v.string(),
    nowIso: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const needle = args.query.trim().toLowerCase();
    if (needle.length < 2) {
      return { projects: [], insights: [], resources: [] };
    }

    const [indexedProjects, allPublishedProjects, indexedInsights, publishedInsights, scheduledInsights, indexedResources, allPublishedResources] =
      await Promise.all([
        ctx.db
          .query("projects")
          .withSearchIndex("search_projects", (q) =>
            q.search("title", args.query).eq("status", "published"),
          )
          .take(15),
        ctx.db
          .query("projects")
          .withIndex("by_status", (q) => q.eq("status", "published"))
          .collect(),
        ctx.db
          .query("insights")
          .withSearchIndex("search_insights", (q) =>
            q.search("title", args.query).eq("status", "published"),
          )
          .take(15),
        ctx.db
          .query("insights")
          .withIndex("by_status", (q) => q.eq("status", "published"))
          .collect(),
        ctx.db
          .query("insights")
          .withIndex("by_status", (q) => q.eq("status", "scheduled"))
          .collect(),
        ctx.db
          .query("resources")
          .withSearchIndex("search_resources", (q) =>
            q.search("title", args.query).eq("status", "published"),
          )
          .take(15),
        ctx.db
          .query("resources")
          .withIndex("by_status", (q) => q.eq("status", "published"))
          .collect(),
      ]);

    const projectMap = new Map<string, (typeof indexedProjects)[number]>();
    for (const item of indexedProjects) {
      projectMap.set(item.externalId, item);
    }
    for (const item of allPublishedProjects) {
      if (
        !projectMap.has(item.externalId) &&
        `${item.title} ${item.summary} ${item.category} ${item.technologies.join(" ")}`
          .toLowerCase()
          .includes(needle)
      ) {
        projectMap.set(item.externalId, item);
      }
    }

    const nowMs = new Date(args.nowIso).getTime();
    const insightMap = new Map<string, (typeof indexedInsights)[number]>();
    for (const item of indexedInsights) {
      insightMap.set(item.externalId, item);
    }
    for (const item of publishedInsights) {
      if (
        !insightMap.has(item.externalId) &&
        `${item.title} ${item.summary} ${item.tags.join(" ")}`.toLowerCase().includes(needle)
      ) {
        insightMap.set(item.externalId, item);
      }
    }
    for (const item of scheduledInsights) {
      if (
        item.publishedAt &&
        new Date(item.publishedAt).getTime() <= nowMs &&
        !insightMap.has(item.externalId) &&
        `${item.title} ${item.summary} ${item.tags.join(" ")}`.toLowerCase().includes(needle)
      ) {
        insightMap.set(item.externalId, item);
      }
    }

    const resourceMap = new Map<string, (typeof indexedResources)[number]>();
    for (const item of indexedResources) {
      resourceMap.set(item.externalId, item);
    }
    for (const item of allPublishedResources) {
      if (
        !resourceMap.has(item.externalId) &&
        `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(needle)
      ) {
        resourceMap.set(item.externalId, item);
      }
    }

    return {
      projects: Array.from(projectMap.values()).slice(0, 12),
      insights: Array.from(insightMap.values()).slice(0, 12),
      resources: Array.from(resourceMap.values()).slice(0, 12),
    };
  },
});

export const listNewsletterSubscribers = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("newsletterSubscribers").collect();
  },
});

export const getNewsletterSubscriberByEmail = queryGeneric({
  args: { serverSecret: v.string(), email: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db
      .query("newsletterSubscribers")
      .withIndex("by_email", (q) => q.eq("email", args.email.toLowerCase()))
      .unique();
  },
});

export const getNewsletterSubscriberByToken = queryGeneric({
  args: { serverSecret: v.string(), token: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db
      .query("newsletterSubscribers")
      .withIndex("by_unsubscribe_token", (q) => q.eq("unsubscribeToken", args.token))
      .unique();
  },
});

export const upsertNewsletterSubscriber = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    email: v.string(),
    status: v.union(v.literal("active"), v.literal("unsubscribed")),
    unsubscribeToken: v.string(),
    subscribedAt: v.string(),
    unsubscribedAt: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const normalizedEmail = args.email.toLowerCase();
    const existing = await ctx.db
      .query("newsletterSubscribers")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.status,
        unsubscribeToken: args.unsubscribeToken,
        subscribedAt: args.subscribedAt,
        unsubscribedAt: args.unsubscribedAt,
      });
      return await ctx.db.get(existing._id);
    }

    const doc = {
      externalId: args.externalId,
      email: normalizedEmail,
      status: args.status,
      unsubscribeToken: args.unsubscribeToken,
      subscribedAt: args.subscribedAt,
      unsubscribedAt: args.unsubscribedAt,
    };
    await ctx.db.insert("newsletterSubscribers", doc);
    return doc;
  },
});

export const deleteNewsletterSubscriber = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "newsletterSubscribers", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

// Public portfolio image uploads only (strictly separate from private cvUploads).
export const generateMediaUploadUrl = mutationGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.storage.generateUploadUrl();
  },
});

export const resolveMediaUrl = queryGeneric({
  args: { serverSecret: v.string(), storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.storage.getUrl(args.storageId);
  },
});

export const getIntegrationSettings = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db
      .query("integrationSettings")
      .withIndex("by_external_id", (q) => q.eq("externalId", "primary"))
      .unique();
  },
});

export const upsertIntegrationSettings = mutationGeneric({
  args: {
    serverSecret: v.string(),
    groqApiKeyEncrypted: v.optional(v.string()),
    groqKeyHint: v.optional(v.string()),
    groqModel: v.string(),
    clearGroqKey: v.optional(v.boolean()),
    deepgramApiKeyEncrypted: v.optional(v.string()),
    deepgramKeyHint: v.optional(v.string()),
    clearDeepgramKey: v.optional(v.boolean()),
    updatedAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await ctx.db
      .query("integrationSettings")
      .withIndex("by_external_id", (q) => q.eq("externalId", "primary"))
      .unique();

    const nextGroqEncrypted = args.clearGroqKey
      ? undefined
      : (args.groqApiKeyEncrypted ?? existing?.groqApiKeyEncrypted);
    const nextGroqHint = args.clearGroqKey
      ? undefined
      : (args.groqKeyHint ?? existing?.groqKeyHint);

    const nextDeepgramEncrypted = args.clearDeepgramKey
      ? undefined
      : (args.deepgramApiKeyEncrypted ?? existing?.deepgramApiKeyEncrypted);
    const nextDeepgramHint = args.clearDeepgramKey
      ? undefined
      : (args.deepgramKeyHint ?? existing?.deepgramKeyHint);

    const doc = {
      externalId: "primary",
      groqApiKeyEncrypted: nextGroqEncrypted,
      groqKeyHint: nextGroqHint,
      groqModel: args.groqModel,
      deepgramApiKeyEncrypted: nextDeepgramEncrypted,
      deepgramKeyHint: nextDeepgramHint,
      updatedAt: args.updatedAt,
    };

    if (existing) {
      await ctx.db.patch(existing._id, doc);
      return await ctx.db.get(existing._id);
    }

    await ctx.db.insert("integrationSettings", doc);
    return doc;
  },
});

export const listSocialAccounts = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("socialAccounts").collect();
  },
});

export const upsertSocialAccount = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    platform: v.union(
      v.literal("linkedin"),
      v.literal("x"),
      v.literal("facebook"),
      v.literal("instagram"),
      v.literal("youtube"),
      v.literal("tiktok"),
    ),
    handle: v.string(),
    profileUrl: v.string(),
    connected: v.boolean(),
    automationMode: v.union(v.literal("manual_handoff"), v.literal("webhook_bridge")),
    webhookUrlEncrypted: v.optional(v.string()),
    clearWebhook: v.optional(v.boolean()),
    notes: v.optional(v.string()),
    updatedAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "socialAccounts", args.externalId);
    const webhookUrlEncrypted = args.clearWebhook
      ? undefined
      : (args.webhookUrlEncrypted ?? existing?.webhookUrlEncrypted);
    const doc = {
      externalId: args.externalId,
      platform: args.platform,
      handle: args.handle,
      profileUrl: args.profileUrl,
      connected: args.connected,
      automationMode: args.automationMode,
      webhookUrlEncrypted,
      notes: args.notes,
      updatedAt: args.updatedAt,
    };
    if (existing) {
      await ctx.db.patch(existing._id, doc);
      return await ctx.db.get(existing._id);
    }
    await ctx.db.insert("socialAccounts", doc);
    return doc;
  },
});

export const deleteSocialAccount = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "socialAccounts", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

export const listSocialPosts = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("socialPosts").collect();
  },
});

export const createSocialPost = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    platform: v.union(
      v.literal("linkedin"),
      v.literal("x"),
      v.literal("facebook"),
      v.literal("instagram"),
      v.literal("youtube"),
      v.literal("tiktok"),
    ),
    sourceType: v.union(v.literal("project"), v.literal("insight"), v.literal("custom")),
    sourceId: v.optional(v.string()),
    content: v.string(),
    mediaUrl: v.optional(v.string()),
    status: v.union(
      v.literal("draft"),
      v.literal("scheduled"),
      v.literal("published"),
      v.literal("manual_ready"),
      v.literal("failed"),
    ),
    scheduledFor: v.optional(v.string()),
    publishedAt: v.optional(v.string()),
    externalPostUrl: v.optional(v.string()),
    statusNote: v.optional(v.string()),
    createdAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("socialPosts", doc);
    return doc;
  },
});

export const updateSocialPost = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    content: v.optional(v.string()),
    mediaUrl: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("scheduled"),
        v.literal("published"),
        v.literal("manual_ready"),
        v.literal("failed"),
      ),
    ),
    scheduledFor: v.optional(v.string()),
    publishedAt: v.optional(v.string()),
    externalPostUrl: v.optional(v.string()),
    statusNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "socialPosts", args.externalId);
    if (!existing) return null;
    const { serverSecret: _, externalId: __, ...updates } = args;
    void _;
    void __;
    await ctx.db.patch(existing._id, updates);
    return await ctx.db.get(existing._id);
  },
});

export const deleteSocialPost = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "socialPosts", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});

export const recordAnalyticsEvent = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    eventType: v.union(
      v.literal("page_view"),
      v.literal("project_view"),
      v.literal("insight_view"),
      v.literal("resource_click"),
    ),
    path: v.string(),
    entitySlug: v.optional(v.string()),
    entityTitle: v.optional(v.string()),
    sessionKey: v.string(),
    createdAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("analyticsEvents", doc);
    return doc;
  },
});

export const listAnalyticsEvents = queryGeneric({
  args: { serverSecret: v.string(), sinceIso: v.optional(v.string()) },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    if (args.sinceIso) {
      return await ctx.db
        .query("analyticsEvents")
        .withIndex("by_created_at", (q) => q.gte("createdAt", args.sinceIso!))
        .collect();
    }
    return await ctx.db.query("analyticsEvents").collect();
  },
});

export const listVideoMetrics = queryGeneric({
  args: { serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db.query("videoMetrics").collect();
  },
});

export const createVideoMetric = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    title: v.string(),
    platform: v.union(
      v.literal("youtube"),
      v.literal("linkedin"),
      v.literal("x"),
      v.literal("tiktok"),
      v.literal("instagram"),
      v.literal("other"),
    ),
    url: v.string(),
    views: v.number(),
    likes: v.number(),
    comments: v.number(),
    recordedAt: v.string(),
    notes: v.optional(v.string()),
    createdAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const { serverSecret: _, ...doc } = args;
    void _;
    await ctx.db.insert("videoMetrics", doc);
    return doc;
  },
});

export const updateVideoMetric = mutationGeneric({
  args: {
    serverSecret: v.string(),
    externalId: v.string(),
    title: v.optional(v.string()),
    platform: v.optional(
      v.union(
        v.literal("youtube"),
        v.literal("linkedin"),
        v.literal("x"),
        v.literal("tiktok"),
        v.literal("instagram"),
        v.literal("other"),
      ),
    ),
    url: v.optional(v.string()),
    views: v.optional(v.number()),
    likes: v.optional(v.number()),
    comments: v.optional(v.number()),
    recordedAt: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "videoMetrics", args.externalId);
    if (!existing) return null;
    const { serverSecret: _, externalId: __, ...updates } = args;
    void _;
    void __;
    await ctx.db.patch(existing._id, updates);
    return await ctx.db.get(existing._id);
  },
});

export const deleteVideoMetric = mutationGeneric({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await findByExternalId(ctx, "videoMetrics", args.externalId);
    if (!existing) return { deleted: false };
    await ctx.db.delete(existing._id);
    return { deleted: true };
  },
});
