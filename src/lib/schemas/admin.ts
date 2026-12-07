import { z } from "zod";
import {
  enquiryStatusSchema,
  insightBaseObjectSchema,
  insightStatusSchema,
  projectInputSchema,
  projectStatusSchema,
  projectVisualModeSchema,
  projectVisualPresetSchema,
  resourceInputSchema,
  resourceStatusSchema,
  safeHttpUrlSchema,
  safeMediaUrlSchema,
  optionalSafeMediaUrlSchema,
  skillCategorySchema,
  skillInputSchema,
  slugSchema,
  testimonialInputSchema,
  testimonialStatusSchema,
} from "./content";

const singleLineText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`)
    .refine((value) => !/[\r\n]/.test(value), `${label} cannot contain line breaks`);

// Partial update schemas must never apply creation `.default(...)` values, or a partial
// PATCH (e.g. editing a title) would silently reset published status/featured flags to defaults.
export const skillUpdateSchema = skillInputSchema
  .extend({
    sortOrder: z.number().int().min(0).max(999),
    isVisible: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one skill field to update");

export const projectUpdateSchema = projectInputSchema
  .extend({
    screenshots: z.array(safeMediaUrlSchema).max(12),
    featured: z.boolean(),
    visualMode: projectVisualModeSchema,
    visualPreset: projectVisualPresetSchema,
    status: projectStatusSchema,
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one project field to update");

export const insightUpdateSchema = insightBaseObjectSchema
  .extend({
    tags: z.array(singleLineText(1, 40, "Tag")).max(10),
    status: insightStatusSchema,
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one insight field to update")
  .superRefine((data, ctx) => {
    if (data.type === "video" && data.externalUrl === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["externalUrl"],
        message: "Video insights require an http(s) externalUrl",
      });
    }
    if ((data.type === "article" || data.type === "short_post") && data.body !== undefined && data.body.length < 10) {
      ctx.addIssue({
        code: "custom",
        path: ["body"],
        message: "Articles and short posts require at least 10 characters in body",
      });
    }
  });

export const resourceUpdateSchema = resourceInputSchema
  .extend({
    status: resourceStatusSchema,
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one resource field to update");

export const testimonialUpdateSchema = testimonialInputSchema
  .extend({
    status: testimonialStatusSchema,
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one testimonial field to update");

export const enquiryStatusUpdateSchema = z.object({
  status: enquiryStatusSchema,
});

export const profileHighlightSchema = z.object({
  label: singleLineText(1, 60, "Highlight label"),
  value: singleLineText(2, 220, "Highlight value"),
});

export const profileSocialLinkSchema = z.object({
  label: singleLineText(1, 40, "Social platform label"),
  href: safeHttpUrlSchema,
});

export const mentorshipStepSchema = z.object({
  step: singleLineText(1, 10, "Step number"),
  title: singleLineText(2, 80, "Step title"),
  text: singleLineText(4, 240, "Step description"),
});

export const profileExperienceSchema = z.object({
  role: singleLineText(2, 120, "Role title"),
  organization: singleLineText(1, 120, "Organization"),
  period: singleLineText(2, 60, "Time period"),
  summary: z.string().trim().min(4, "Summary is required").max(400),
});

export const profileEducationSchema = z.object({
  credential: singleLineText(2, 140, "Degree or credential"),
  institution: singleLineText(2, 140, "Institution"),
  period: singleLineText(2, 60, "Time period"),
  details: z.string().trim().max(300).optional(),
});

export const careerJourneyStageSchema = z.object({
  year: singleLineText(2, 30, "Year or timeframe"),
  stage: singleLineText(2, 40, "Stage tag"),
  title: singleLineText(2, 120, "Stage title"),
  summary: z.string().trim().min(6, "Stage summary is required").max(400),
  tools: z.array(singleLineText(1, 40, "Tool")).max(8).default([]),
});

export const siteProfileInputSchema = z.object({
  name: singleLineText(2, 100, "Name"),
  role: singleLineText(2, 120, "Role"),
  tagline: z.string().trim().min(10, "Tagline must be at least 10 characters").max(400),
  availabilityLabel: singleLineText(2, 140, "Availability label"),
  location: singleLineText(2, 100, "Location"),
  mentorshipFeeNgn: singleLineText(1, 40, "Training fee"),
  portraitUrl: optionalSafeMediaUrlSchema,
  defaultSeoDescription: z.string().trim().max(320).optional(),
  showTestimonialsOnHome: z.boolean().optional(),
  aboutStory: z.array(z.string().trim().min(10).max(2000)).min(1).max(8),
  highlights: z.array(profileHighlightSchema).min(1).max(6),
  mentorshipIncludes: z.array(singleLineText(3, 240, "Training item")).min(1).max(8).optional(),
  mentorshipSteps: z.array(mentorshipStepSchema).min(1).max(6).optional(),
  experienceEntries: z.array(profileExperienceSchema).max(12).optional(),
  educationEntries: z.array(profileEducationSchema).max(10).optional(),
  careerJourney: z.array(careerJourneyStageSchema).max(8).optional(),
  socialLinks: z.array(profileSocialLinkSchema).max(10),
});

export interface SiteProfile extends z.infer<typeof siteProfileInputSchema> {
  portraitPath: string;
  updatedAt?: string;
}

export const cvUploadStatusSchema = z.enum(["pending", "approved", "rejected"]);

export const cvExtractedProjectDraftSchema = z.object({
  slug: slugSchema,
  title: singleLineText(2, 140, "Project title"),
  summary: z.string().trim().min(10).max(400),
  category: singleLineText(2, 60, "Category"),
  technologies: z.array(singleLineText(1, 50, "Technology")).min(1).max(20),
});

export const cvExtractionDraftSchema = z.object({
  skills: z
    .array(
      z.object({
        name: singleLineText(1, 80, "Skill name"),
        category: skillCategorySchema,
      }),
    )
    .max(40),
  experienceHighlights: z.array(z.string().trim().min(3).max(400)).max(20),
  educationHighlights: z.array(z.string().trim().min(3).max(400)).max(10),
  projectDrafts: z.array(cvExtractedProjectDraftSchema).max(10),
  rawTextPreview: z.string().max(4000),
  warnings: z.array(z.string().max(240)).max(10),
  extractorEngine: z.enum(["groq", "local"]).optional(),
  aboutSuggestion: z.string().trim().max(2000).optional(),
});

export type CvExtractionDraft = z.infer<typeof cvExtractionDraftSchema>;

export const cvApproveInputSchema = z.object({
  skills: z
    .array(
      z.object({
        name: singleLineText(1, 80, "Skill name"),
        category: skillCategorySchema,
      }),
    )
    .max(40)
    .default([]),
  projectDrafts: z.array(cvExtractedProjectDraftSchema).max(10).default([]),
  experienceHighlights: z.array(z.string().trim().min(3).max(400)).max(20).optional(),
  educationHighlights: z.array(z.string().trim().min(3).max(400)).max(10).optional(),
  aboutHighlight: z.string().trim().min(10).max(2000).optional(),
});

export interface CvUploadRecord {
  id: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes?: number;
  status: z.infer<typeof cvUploadStatusSchema>;
  extractedData?: CvExtractionDraft;
  rawText?: string;
  uploadedAt: string;
  reviewedAt?: string;
}
