import type { CvUploadRecord, SiteProfile } from "@/lib/schemas/admin";
import type {
  Enquiry,
  Insight,
  Project,
  Resource,
  Skill,
  Testimonial,
} from "@/lib/schemas/content";
import type { PublicNewsletterSubscriber } from "@/lib/schemas/phase4";
import type {
  AnalyticsSummary,
  IntegrationSettingsPublic,
  SocialPost,
} from "@/lib/schemas/studio";

export type AdminSection =
  | "overview"
  | "analytics"
  | "planner"
  | "projects"
  | "insights"
  | "resources"
  | "skills"
  | "testimonials"
  | "social"
  | "enquiries"
  | "newsletter"
  | "cv"
  | "profile"
  | "settings";

export interface AdminOverviewPayload {
  projects: Project[];
  insights: Insight[];
  resources: Resource[];
  skills: Skill[];
  testimonials: Testimonial[];
  enquiries: Enquiry[];
  cvUploads: CvUploadRecord[];
  profile: SiteProfile;
  analytics?: AnalyticsSummary;
  socialPosts?: SocialPost[];
  newsletterSubscribers?: PublicNewsletterSubscriber[];
  integrationStatus?: IntegrationSettingsPublic;
}

export const INPUT_CLASSES =
  "min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:text-sm";

export const TEXTAREA_CLASSES =
  "w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:text-sm";

export function formatAdminError(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const err = (body as { error?: { message?: string; details?: Array<{ field: string; message: string }> } })
    .error;
  if (!err) return fallback;
  if (Array.isArray(err.details) && err.details.length > 0) {
    return `${err.message ?? fallback}: ${err.details.map((d) => `${d.field} — ${d.message}`).join("; ")}`;
  }
  return err.message ?? fallback;
}
