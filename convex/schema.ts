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

  loginRateLimits: defineTable({
    key: v.string(),
    failures: v.number(),
    lockedUntil: v.union(v.number(), v.null()),
    lastFailureAt: v.number(),
  }).index("by_key", ["key"]),

  skills: defineTable({
    externalId: v.string(),
    name: v.string(),
    category: v.string(),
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
    sortOrder: v.optional(v.number()),
    visualMode: v.optional(v.string()),
    visualPreset: v.optional(v.string()),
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
    sortOrder: v.optional(v.number()),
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
    sortOrder: v.optional(v.number()),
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
    rawText: v.optional(v.string()),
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

  integrationSettings: defineTable({
    externalId: v.string(),
    groqApiKeyEncrypted: v.optional(v.string()),
    groqKeyHint: v.optional(v.string()),
    groqModel: v.string(),
    deepgramApiKeyEncrypted: v.optional(v.string()),
    deepgramKeyHint: v.optional(v.string()),
    updatedAt: v.string(),
  }).index("by_external_id", ["externalId"]),

  socialAccounts: defineTable({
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
    notes: v.optional(v.string()),
    updatedAt: v.string(),
  }).index("by_external_id", ["externalId"]),

  socialPosts: defineTable({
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
  }).index("by_external_id", ["externalId"]),

  analyticsEvents: defineTable({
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
  })
    .index("by_created_at", ["createdAt"])
    .index("by_event_type", ["eventType"]),

  videoMetrics: defineTable({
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
  }).index("by_external_id", ["externalId"]),
});
