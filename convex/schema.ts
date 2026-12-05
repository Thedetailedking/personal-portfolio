import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  adminUsers: defineTable({
    email: v.string(),
    passwordHash: v.string(),
    createdAt: v.string(),
  }).index("by_email", ["email"]),

  adminSessions: defineTable({
    tokenHash: v.string(),
    adminUserId: v.id("adminUsers"),
    email: v.string(),
    expiresAt: v.number(),
    createdAt: v.string(),
  }).index("by_token_hash", ["tokenHash"]),

  skills: defineTable({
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
  })
    .index("by_sort_order", ["sortOrder"])
    .index("by_external_id", ["externalId"]),

  projects: defineTable({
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
  })
    .index("by_external_id", ["externalId"])
    .index("by_slug", ["slug"])
    .index("by_status", ["status"])
    .searchIndex("search_projects", {
      searchField: "title",
      filterFields: ["status", "category"],
    }),

  insights: defineTable({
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
  })
    .index("by_external_id", ["externalId"])
    .index("by_slug", ["slug"])
    .index("by_status", ["status"])
    .searchIndex("search_insights", {
      searchField: "title",
      filterFields: ["status", "type"],
    }),

  resources: defineTable({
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
  })
    .index("by_external_id", ["externalId"])
    .index("by_status", ["status"])
    .searchIndex("search_resources", {
      searchField: "title",
      filterFields: ["status", "type"],
    }),

  testimonials: defineTable({
    externalId: v.string(),
    authorName: v.string(),
    role: v.string(),
    organization: v.string(),
    quote: v.string(),
    avatarUrl: v.optional(v.string()),
    status: v.union(v.literal("draft"), v.literal("published"), v.literal("hidden")),
  })
    .index("by_external_id", ["externalId"])
    .index("by_status", ["status"]),

  enquiries: defineTable({
    externalId: v.string(),
    type: v.union(v.literal("mentorship"), v.literal("organization"), v.literal("general")),
    fullName: v.string(),
    email: v.string(),
    organizationName: v.optional(v.string()),
    roleOrGoal: v.optional(v.string()),
    message: v.string(),
    status: v.union(v.literal("new"), v.literal("contacted"), v.literal("completed")),
    createdAt: v.string(),
  })
    .index("by_external_id", ["externalId"])
    .index("by_status", ["status"]),

  siteProfile: defineTable({
    externalId: v.string(),
    name: v.string(),
    role: v.string(),
    tagline: v.string(),
    availabilityLabel: v.string(),
    location: v.string(),
    mentorshipFeeNgn: v.string(),
    aboutStory: v.array(v.string()),
    highlights: v.array(
      v.object({
        label: v.string(),
        value: v.string(),
      }),
    ),
    socialLinks: v.array(
      v.object({
        label: v.string(),
        href: v.string(),
      }),
    ),
    updatedAt: v.string(),
  }).index("by_external_id", ["externalId"]),

  // Private CV uploads stored via Convex built-in File Storage; never exposed publicly.
  cvUploads: defineTable({
    externalId: v.string(),
    storageId: v.id("_storage"),
    fileName: v.string(),
    mimeType: v.string(),
    fileSizeBytes: v.optional(v.number()),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
    extractedData: v.optional(v.string()),
    uploadedAt: v.string(),
    reviewedAt: v.optional(v.string()),
  }).index("by_external_id", ["externalId"]),

  newsletterSubscribers: defineTable({
    externalId: v.string(),
    email: v.string(),
    status: v.union(v.literal("active"), v.literal("unsubscribed")),
    unsubscribeToken: v.string(),
    subscribedAt: v.string(),
    unsubscribedAt: v.optional(v.string()),
  })
    .index("by_external_id", ["externalId"])
    .index("by_email", ["email"])
    .index("by_unsubscribe_token", ["unsubscribeToken"]),
});
