import { z } from "zod";

// Reject CR/LF control characters in single-line fields to prevent email header injection.
const singleLineString = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`)
    .refine((value) => !/[\r\n]/.test(value), `${label} cannot contain line breaks`);

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    "URL must start with http:// or https://",
  );

export const optionalSafeUrlSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  safeHttpUrlSchema.optional(),
);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters")
  .max(120, "Slug must be 120 characters or fewer")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only contain lowercase letters, numbers, and hyphens");

export const DEFAULT_SKILL_CATEGORIES = [
  { value: "ai_engineering", label: "AI Engineering" },
  { value: "ai_automation", label: "AI Automation" },
  { value: "product_development", label: "Product Development" },
  { value: "workflow_automation", label: "Workflow Automation" },
] as const;

export const DEFAULT_RESOURCE_CATEGORIES = [
  { value: "Starter Kit", label: "Starter Kit" },
  { value: "AI Workflow", label: "AI Workflow" },
  { value: "Checklist & Guide", label: "Checklist & Guide" },
  { value: "Developer Tool", label: "Developer Tool" },
] as const;

export const DEFAULT_PROJECT_CATEGORIES = [
  { value: "AI Engineering", label: "AI Engineering" },
  { value: "AI Automation", label: "AI Automation" },
  { value: "Product Development", label: "Product Development" },
  { value: "Workflow Automation", label: "Workflow Automation" },
] as const;

export const skillCategorySchema = singleLineString(2, 60, "Skill category");

export const skillInputSchema = z.object({
  name: singleLineString(1, 80, "Skill name"),
  category: skillCategorySchema,
  sortOrder: z.number().int().min(0).max(999).default(0),
  isVisible: z.boolean().default(true),
});

export interface Skill extends z.infer<typeof skillInputSchema> {
  id: string;
}

export const projectStatusSchema = z.enum(["draft", "published", "archived"]);
export const projectVisualModeSchema = z.enum(["auto", "image", "code_preview", "none"]);
export const projectVisualPresetSchema = z.enum([
  "pipeline_flow",
  "eval_matrix",
  "automation_grid",
  "product_ui",
]);

export const projectInputSchema = z.object({
  slug: slugSchema,
  title: singleLineString(2, 140, "Project title"),
  summary: z.string().trim().min(10, "Summary must be at least 10 characters").max(400),
  category: singleLineString(2, 60, "Category"),
  coverImage: z.string().trim().max(500).optional(),
  problem: z.string().trim().min(10, "Problem statement is required").max(4000),
  approach: z.string().trim().min(10, "Approach is required").max(4000),
  technologies: z.array(singleLineString(1, 50, "Technology")).min(1).max(20),
  implementation: z.string().trim().min(10, "Implementation details are required").max(6000),
  results: z.string().trim().min(10, "Results are required").max(4000),
  screenshots: z.array(z.string().trim().max(500)).max(12).default([]),
  liveUrl: optionalSafeUrlSchema,
  featured: z.boolean().default(false),
  visualMode: projectVisualModeSchema.optional(),
  visualPreset: projectVisualPresetSchema.optional(),
  status: projectStatusSchema.default("draft"),
  publishedAt: z.string().datetime().optional(),
  seoTitle: z.string().trim().max(120).optional(),
  seoDescription: z.string().trim().max(300).optional(),
});

export interface Project extends z.infer<typeof projectInputSchema> {
  id: string;
}

export const insightTypeSchema = z.enum(["article", "short_post", "video"]);
export const insightStatusSchema = z.enum(["draft", "published", "scheduled", "archived"]);

export const insightBaseObjectSchema = z.object({
  slug: slugSchema,
  type: insightTypeSchema,
  title: singleLineString(2, 160, "Title"),
  summary: z.string().trim().min(10, "Summary must be at least 10 characters").max(400),
  body: z.string().trim().max(25000).optional(),
  externalUrl: optionalSafeUrlSchema,
  thumbnailUrl: z.string().trim().max(500).optional(),
  platform: z.string().trim().max(40).optional(),
  tags: z.array(singleLineString(1, 40, "Tag")).max(10).default([]),
  status: insightStatusSchema.default("draft"),
  publishedAt: z.string().datetime().optional(),
});

export const insightInputSchema = insightBaseObjectSchema.superRefine((data, ctx) => {
    if (data.type === "video" && !data.externalUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["externalUrl"],
        message: "External video entries require an http(s) externalUrl",
      });
    }
    if (data.type !== "video" && (!data.body || data.body.length < 10)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["body"],
        message: "Articles and short posts require body content",
      });
    }
  });

export interface Insight extends z.infer<typeof insightInputSchema> {
  id: string;
}

export const resourceTypeSchema = z.enum(["video", "repository", "download", "tool"]);
export const resourceStatusSchema = z.enum(["draft", "published", "hidden"]);

export const resourceInputSchema = z.object({
  title: singleLineString(2, 140, "Resource title"),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(500),
  category: singleLineString(2, 60, "Category"),
  type: resourceTypeSchema,
  previewImage: z.string().trim().max(500).optional(),
  accessUrl: safeHttpUrlSchema,
  instructions: z.string().trim().max(1500).optional(),
  status: resourceStatusSchema.default("draft"),
});

export interface Resource extends z.infer<typeof resourceInputSchema> {
  id: string;
}

export const testimonialStatusSchema = z.enum(["draft", "published", "hidden"]);

export const testimonialInputSchema = z.object({
  authorName: singleLineString(2, 100, "Author name"),
  role: singleLineString(2, 100, "Role"),
  organization: singleLineString(2, 120, "Organization"),
  quote: z.string().trim().min(10, "Quote must be at least 10 characters").max(1200),
  avatarUrl: z.string().trim().max(500).optional(),
  status: testimonialStatusSchema.default("draft"),
});

export interface Testimonial extends z.infer<typeof testimonialInputSchema> {
  id: string;
}

export const enquiryTypeSchema = z.enum(["mentorship", "organization", "general"]);
export const enquiryStatusSchema = z.enum(["new", "contacted", "completed"]);

export const enquirySubmissionSchema = z.object({
  type: enquiryTypeSchema,
  fullName: singleLineString(2, 100, "Full name"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address")
    .refine((value) => !/[\r\n]/.test(value), "Email cannot contain line breaks"),
  organizationName: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    singleLineString(1, 120, "Organization").optional(),
  ),
  roleOrGoal: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    singleLineString(1, 160, "Role or goal").optional(),
  ),
  message: z
    .string()
    .trim()
    .min(10, "Please share a bit more detail (at least 10 characters)")
    .max(3000, "Message must be 3000 characters or fewer"),
  // Hidden honeypot field: real humans leave it empty; bots auto-fill it.
  website: z.string().max(200).optional(),
});

export type EnquirySubmissionInput = z.infer<typeof enquirySubmissionSchema>;

export interface Enquiry {
  id: string;
  type: z.infer<typeof enquiryTypeSchema>;
  fullName: string;
  email: string;
  organizationName?: string;
  roleOrGoal?: string;
  message: string;
  status: z.infer<typeof enquiryStatusSchema>;
  createdAt: string;
}
