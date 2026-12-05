import { mutationGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";

// Every Convex query and mutation enforces CONVEX_SERVER_SECRET inside Convex so
// direct calls to NEXT_PUBLIC_CONVEX_URL can never bypass Next.js auth or leak drafts.
function assertServerSecret(provided: string): void {
  const expected = process.env.CONVEX_SERVER_SECRET;
  if (!expected || provided !== expected) {
    throw new Error("UNAUTHORIZED_SERVER_CALL");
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
    category: v.union(
      v.literal("ai_engineering"),
      v.literal("ai_automation"),
      v.literal("product_development"),
      v.literal("workflow_automation"),
    ),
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
