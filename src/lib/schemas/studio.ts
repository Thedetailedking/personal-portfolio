import { z } from "zod";
import {
  optionalSafePublicWebhookUrlSchema,
  optionalSafeUrlSchema,
  safeHttpUrlSchema,
} from "./content";

const singleLineText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`)
    .refine((value) => !/[\r\n]/.test(value), `${label} cannot contain line breaks`);

export const integrationSettingsInputSchema = z.object({
  groqApiKey: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().min(10, "Groq API key looks too short").max(300).optional(),
  ),
  groqModel: singleLineText(3, 80, "Groq model").default("openai/gpt-oss-120b"),
  clearGroqKey: z.boolean().optional(),
  deepgramApiKey: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().min(10, "Deepgram API key looks too short").max(300).optional(),
  ),
  clearDeepgramKey: z.boolean().optional(),
});

export interface IntegrationSettingsRecord {
  id: string;
  groqApiKeyEncrypted?: string;
  groqKeyHint?: string;
  groqModel: string;
  deepgramApiKeyEncrypted?: string;
  deepgramKeyHint?: string;
  updatedAt: string;
}

export interface IntegrationSettingsPublic {
  groqConfigured: boolean;
  groqEnvFallback: boolean;
  groqKeyHint?: string;
  groqModel: string;
  deepgramConfigured: boolean;
  deepgramEnvFallback: boolean;
  deepgramKeyHint?: string;
  resendConfigured: boolean;
  convexConfigured: boolean;
  updatedAt?: string;
}

export const socialPlatformSchema = z.enum([
  "linkedin",
  "x",
  "facebook",
  "instagram",
  "youtube",
  "tiktok",
]);

export type SocialPlatform = z.infer<typeof socialPlatformSchema>;

export const socialAutomationModeSchema = z.enum(["manual_handoff", "webhook_bridge"]);

export const socialAccountInputSchema = z.object({
  platform: socialPlatformSchema,
  handle: singleLineText(1, 100, "Handle"),
  profileUrl: safeHttpUrlSchema,
  connected: z.boolean().default(true),
  automationMode: socialAutomationModeSchema.default("manual_handoff"),
  webhookUrl: optionalSafePublicWebhookUrlSchema,
  clearWebhook: z.boolean().optional(),
  notes: z.string().trim().max(400).optional(),
});

export interface SocialAccountRecord {
  id: string;
  platform: SocialPlatform;
  handle: string;
  profileUrl: string;
  connected: boolean;
  automationMode: z.infer<typeof socialAutomationModeSchema>;
  webhookUrlEncrypted?: string;
  notes?: string;
  updatedAt: string;
}

export interface SocialAccountPublic {
  id: string;
  platform: SocialPlatform;
  handle: string;
  profileUrl: string;
  connected: boolean;
  automationMode: z.infer<typeof socialAutomationModeSchema>;
  hasWebhook: boolean;
  notes?: string;
  updatedAt: string;
}

export const socialPostStatusSchema = z.enum([
  "draft",
  "scheduled",
  "published",
  "manual_ready",
  "failed",
]);

export const socialPostSourceTypeSchema = z.enum(["project", "insight", "custom"]);

export const socialPostInputSchema = z.object({
  platform: socialPlatformSchema,
  sourceType: socialPostSourceTypeSchema.default("custom"),
  sourceId: z.string().trim().max(120).optional(),
  content: z.string().trim().min(5, "Post copy must be at least 5 characters").max(3000),
  mediaUrl: optionalSafeUrlSchema,
  status: socialPostStatusSchema.default("draft"),
  scheduledFor: z.string().datetime().optional(),
  externalPostUrl: optionalSafeUrlSchema,
});

export const socialPostUpdateSchema = socialPostInputSchema
  .extend({
    sourceType: socialPostSourceTypeSchema,
    status: socialPostStatusSchema,
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one social post field");

export interface SocialPost {
  id: string;
  platform: SocialPlatform;
  sourceType: z.infer<typeof socialPostSourceTypeSchema>;
  sourceId?: string;
  content: string;
  mediaUrl?: string;
  status: z.infer<typeof socialPostStatusSchema>;
  scheduledFor?: string;
  publishedAt?: string;
  externalPostUrl?: string;
  statusNote?: string;
  createdAt: string;
}

export const socialDraftGenerationInputSchema = z.object({
  title: singleLineText(2, 160, "Title"),
  summary: z.string().trim().min(10).max(1200),
  kind: z.enum(["project", "insight", "resource", "custom"]).default("insight"),
  url: optionalSafeUrlSchema,
  platforms: z.array(socialPlatformSchema).min(1).max(6),
});

export const analyticsEventTypeSchema = z.enum([
  "page_view",
  "project_view",
  "insight_view",
  "resource_click",
]);

export const analyticsEventInputSchema = z.object({
  eventType: analyticsEventTypeSchema,
  path: singleLineText(1, 200, "Path").refine(
    (value) => value.startsWith("/"),
    "Path must start with /",
  ),
  entitySlug: singleLineText(1, 120, "Entity slug").optional(),
  entityTitle: singleLineText(1, 160, "Entity title").optional(),
  sessionKey: singleLineText(6, 80, "Session key"),
});

export interface AnalyticsEvent {
  id: string;
  eventType: z.infer<typeof analyticsEventTypeSchema>;
  path: string;
  entitySlug?: string;
  entityTitle?: string;
  sessionKey: string;
  createdAt: string;
}

export const videoMetricPlatformSchema = z.enum([
  "youtube",
  "linkedin",
  "x",
  "tiktok",
  "instagram",
  "other",
]);

export const videoMetricInputSchema = z.object({
  title: singleLineText(2, 160, "Video title"),
  platform: videoMetricPlatformSchema,
  url: safeHttpUrlSchema,
  views: z.number().int().min(0).max(1_000_000_000),
  likes: z.number().int().min(0).max(1_000_000_000).default(0),
  comments: z.number().int().min(0).max(1_000_000_000).default(0),
  recordedAt: singleLineText(4, 40, "Recorded date"),
  notes: z.string().trim().max(400).optional(),
});

export const videoMetricUpdateSchema = videoMetricInputSchema
  .extend({
    likes: z.number().int().min(0).max(1_000_000_000),
    comments: z.number().int().min(0).max(1_000_000_000),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one video metric field");

export interface VideoMetric {
  id: string;
  title: string;
  platform: z.infer<typeof videoMetricPlatformSchema>;
  url: string;
  views: number;
  likes: number;
  comments: number;
  recordedAt: string;
  notes?: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalViews: number;
  uniqueSessions: number;
  viewsLast7Days: number;
  viewsPrevious7Days: number;
  viewsLast30Days: number;
  pagesPerSession: number;
  enquiryConversionRatePct: number;
  dailyTrend: Array<{ date: string; label: string; views: number }>;
  dailyTrend30Days: Array<{ date: string; label: string; views: number }>;
  topPages: Array<{ path: string; label: string; views: number }>;
  topProjects: Array<{ slug: string; title: string; views: number }>;
  topInsights: Array<{ slug: string; title: string; views: number }>;
  topResources: Array<{ title: string; clicks: number }>;
  enquiryBreakdown: {
    total: number;
    byStatus: { new: number; contacted: number; completed: number };
    byType: { mentorship: number; organization: number; general: number };
  };
  videoSummary: {
    totalEntries: number;
    totalViews: number;
    totalLikes: number;
    totalComments: number;
    byPlatform: Array<{ platform: string; views: number; count: number }>;
  };
}
