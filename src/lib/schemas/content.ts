import { z } from "zod";

// Reject CR/LF control characters in single-line fields to prevent email header injection.
const singleLineString = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`)
    .refine((value) => !/[\r\n]/.test(value), `${label} cannot contain line breaks`);

export function normalizeHttpUrlInput(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed) || trimmed.startsWith("/") || trimmed.startsWith("\\")) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  // Never auto-prefix inputs that already carry a non-HTTP scheme (javascript:, data:, mailto:, ftp:, etc.).
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    return trimmed;
  }
  const hostPart = trimmed.split(/[/?#]/, 1)[0] ?? "";
  if (/^[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+(?::\d{1,5})?$/.test(hostPart)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export const safeHttpUrlSchema = z.preprocess(
  normalizeHttpUrlInput,
  z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "URL must start with http:// or https://",
          });
        }
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Must be a valid URL (e.g. https://linkedin.com/in/your-name)",
        });
      }
    }),
);

export const optionalSafeUrlSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  safeHttpUrlSchema.optional(),
);

export function isSafeMediaUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /[\r\n\t]/.test(trimmed)) return false;
  // Allow same-origin relative paths like /images/avatar.jpg, while blocking //host and /\host protocol-relative paths.
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !trimmed.includes("\\");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const safeMediaUrlSchema = z
  .string()
  .trim()
  .min(1, "Media URL is required")
  .max(500, "Media URL must be 500 characters or fewer")
  .refine(
    isSafeMediaUrl,
    "Media URL must be a relative /path or start with http:// or https://",
  );

export const optionalSafeMediaUrlSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  safeMediaUrlSchema.optional(),
);

export function isSafeDownloadPath(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed.startsWith("/downloads/")) return false;
  if (/[\r\n\t\\]/.test(trimmed) || trimmed.includes("..")) return false;
  return isSafeMediaUrl(trimmed);
}

export const safeResourceAccessUrlSchema = z.preprocess(
  normalizeHttpUrlInput,
  z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (isSafeDownloadPath(value)) {
        return;
      }
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "URL must start with http://, https://, or /downloads/",
          });
        }
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Must be a valid URL or /downloads/ file path",
        });
      }
    }),
);

function isBlockedIpv4Tuple(octets: readonly [number, number, number, number]): boolean {
  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224) return true;
  return false;
}

function parseIpv4Octets(host: string): [number, number, number, number] | null {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!match) return null;
  const parts = [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4])];
  if (parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return null;
  }
  return [parts[0], parts[1], parts[2], parts[3]];
}

function isBlockedIpv6Host(rawHost: string): boolean {
  const host = rawHost.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "::" || host === "::1" || host === "0:0:0:0:0:0:0:1" || host === "0:0:0:0:0:0:0:0") {
    return true;
  }

  // WHATWG URL normalizes ::ffff:127.0.0.1 to ::ffff:7f00:1, so inspect both dotted and hex forms.
  if (host.startsWith("::ffff:")) {
    const suffix = host.slice("::ffff:".length);
    const dotted = parseIpv4Octets(suffix);
    if (dotted) {
      return isBlockedIpv4Tuple(dotted);
    }
    const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(suffix);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      return isBlockedIpv4Tuple([(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff]);
    }
    return true;
  }

  // Block unspecified, loopback, IPv4-compatible (::/96), and NAT64 (64:ff9b::/96, 64:ff9b:1::/48) ranges.
  if (host.startsWith("::") || host.startsWith("64:ff9b:")) {
    return true;
  }

  const firstSegment = host.split(":")[0];
  if (firstSegment) {
    const firstWord = parseInt(firstSegment, 16);
    if (!Number.isNaN(firstWord)) {
      if (firstWord === 0) return true; // 0000::/16 unspecified, loopback, IPv4-compatible
      if ((firstWord & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
      if ((firstWord & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
      if ((firstWord & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    }
  }

  return false;
}

export function isSafePublicWebhookUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;

    const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    if (!host) return false;

    if (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }

    if (host.startsWith("[") || host.includes(":")) {
      return !isBlockedIpv6Host(host);
    }

    const ipv4 = parseIpv4Octets(host);
    if (ipv4) {
      return !isBlockedIpv4Tuple(ipv4);
    }

    // Require at least one dot to reject bare internal hostnames and integer literals.
    return host.includes(".") && !/^\d+$/.test(host);
  } catch {
    return false;
  }
}

export const safePublicWebhookUrlSchema = safeHttpUrlSchema.refine(
  isSafePublicWebhookUrl,
  "Webhook URL must use https:// and target a public host",
);

export const optionalSafePublicWebhookUrlSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  safePublicWebhookUrlSchema.optional(),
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
  coverImage: optionalSafeMediaUrlSchema,
  problem: z.string().trim().min(10, "Problem statement is required").max(4000),
  approach: z.string().trim().min(10, "Approach is required").max(4000),
  technologies: z.array(singleLineString(1, 50, "Technology")).min(1).max(20),
  implementation: z.string().trim().min(10, "Implementation details are required").max(6000),
  results: z.string().trim().min(10, "Results are required").max(4000),
  screenshots: z.array(safeMediaUrlSchema).max(12).default([]),
  liveUrl: optionalSafeUrlSchema,
  featured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(999).optional(),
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
  thumbnailUrl: optionalSafeMediaUrlSchema,
  platform: z.string().trim().max(40).optional(),
  tags: z.array(singleLineString(1, 40, "Tag")).max(10).default([]),
  sortOrder: z.number().int().min(0).max(999).optional(),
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
  previewImage: optionalSafeMediaUrlSchema,
  accessUrl: safeResourceAccessUrlSchema,
  instructions: z.string().trim().max(1500).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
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
  avatarUrl: optionalSafeMediaUrlSchema,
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
