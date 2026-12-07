import { makeFunctionReference } from "convex/server";
import {
  createConvexHttpClient,
  type ConvexClientLike,
  type ConvexProviderDeps,
} from "@/lib/convex";
import { parseEnv, requireConvexServerSecret } from "@/lib/env";
import { HttpError } from "@/lib/http-error";
import type { CvExtractionDraft, CvUploadRecord, SiteProfile } from "@/lib/schemas/admin";
import type { NewsletterSubscriber } from "@/lib/schemas/phase4";
import type {
  AnalyticsEvent,
  IntegrationSettingsRecord,
  SocialAccountRecord,
  SocialPost,
  VideoMetric,
} from "@/lib/schemas/studio";
import type {
  Enquiry,
  Insight,
  Project,
  Resource,
  Skill,
  Testimonial,
} from "@/lib/schemas/content";
import {
  SEED_ENQUIRIES,
  SEED_INSIGHTS,
  SEED_PROJECTS,
  SEED_RESOURCES,
  SEED_SKILLS,
  SEED_TESTIMONIALS,
} from "./seed-data";

export interface ContentRepository {
  listSkills(): Promise<Skill[]>;
  createSkill(skill: Skill): Promise<Skill>;
  updateSkill(id: string, updates: Partial<Omit<Skill, "id">>): Promise<Skill | null>;
  deleteSkill(id: string): Promise<boolean>;

  listProjects(): Promise<Project[]>;
  getProjectBySlug(slug: string): Promise<Project | null>;
  createProject(project: Project): Promise<Project>;
  updateProject(id: string, updates: Partial<Omit<Project, "id">>): Promise<Project | null>;
  deleteProject(id: string): Promise<boolean>;

  listInsights(): Promise<Insight[]>;
  getInsightBySlug(slug: string): Promise<Insight | null>;
  createInsight(insight: Insight): Promise<Insight>;
  updateInsight(id: string, updates: Partial<Omit<Insight, "id">>): Promise<Insight | null>;
  deleteInsight(id: string): Promise<boolean>;

  listResources(): Promise<Resource[]>;
  createResource(resource: Resource): Promise<Resource>;
  updateResource(id: string, updates: Partial<Omit<Resource, "id">>): Promise<Resource | null>;
  deleteResource(id: string): Promise<boolean>;

  listTestimonials(): Promise<Testimonial[]>;
  createTestimonial(testimonial: Testimonial): Promise<Testimonial>;
  updateTestimonial(
    id: string,
    updates: Partial<Omit<Testimonial, "id">>,
  ): Promise<Testimonial | null>;
  deleteTestimonial(id: string): Promise<boolean>;

  listEnquiries(): Promise<Enquiry[]>;
  createEnquiry(enquiry: Enquiry): Promise<Enquiry>;
  updateEnquiryStatus(id: string, status: Enquiry["status"]): Promise<Enquiry | null>;
  deleteEnquiry(id: string): Promise<boolean>;

  getSiteProfile(): Promise<SiteProfile | null>;
  upsertSiteProfile(profile: Omit<SiteProfile, "portraitPath">): Promise<SiteProfile>;

  listCvUploads(): Promise<CvUploadRecord[]>;
  createCvUpload(record: CvUploadRecord, fileBytes: Uint8Array): Promise<CvUploadRecord>;
  updateCvUpload(
    id: string,
    updates: Partial<Pick<CvUploadRecord, "status" | "extractedData" | "reviewedAt">>,
  ): Promise<CvUploadRecord | null>;
  deleteCvUpload(id: string): Promise<boolean>;

  searchPublishedContent(
    query: string,
    nowIso: string,
  ): Promise<{ projects: Project[]; insights: Insight[]; resources: Resource[] }>;

  listNewsletterSubscribers(): Promise<NewsletterSubscriber[]>;
  getNewsletterSubscriberByEmail(email: string): Promise<NewsletterSubscriber | null>;
  getNewsletterSubscriberByToken(token: string): Promise<NewsletterSubscriber | null>;
  upsertNewsletterSubscriber(subscriber: NewsletterSubscriber): Promise<NewsletterSubscriber>;
  deleteNewsletterSubscriber(id: string): Promise<boolean>;

  uploadPublicMedia(fileBytes: Uint8Array, mimeType: string): Promise<{ url: string }>;

  getIntegrationSettings(): Promise<IntegrationSettingsRecord | null>;
  upsertIntegrationSettings(settings: {
    groqApiKeyEncrypted?: string;
    groqKeyHint?: string;
    groqModel: string;
    clearGroqKey?: boolean;
    deepgramApiKeyEncrypted?: string;
    deepgramKeyHint?: string;
    clearDeepgramKey?: boolean;
    updatedAt: string;
  }): Promise<IntegrationSettingsRecord>;

  listSocialAccounts(): Promise<SocialAccountRecord[]>;
  upsertSocialAccount(
    account: SocialAccountRecord & { clearWebhook?: boolean },
  ): Promise<SocialAccountRecord>;
  deleteSocialAccount(id: string): Promise<boolean>;

  listSocialPosts(): Promise<SocialPost[]>;
  createSocialPost(post: SocialPost): Promise<SocialPost>;
  updateSocialPost(id: string, updates: Partial<Omit<SocialPost, "id" | "createdAt">>): Promise<SocialPost | null>;
  deleteSocialPost(id: string): Promise<boolean>;

  recordAnalyticsEvent(event: AnalyticsEvent): Promise<AnalyticsEvent>;
  listAnalyticsEvents(sinceIso?: string): Promise<AnalyticsEvent[]>;

  listVideoMetrics(): Promise<VideoMetric[]>;
  createVideoMetric(metric: VideoMetric): Promise<VideoMetric>;
  updateVideoMetric(
    id: string,
    updates: Partial<Omit<VideoMetric, "id" | "createdAt">>,
  ): Promise<VideoMetric | null>;
  deleteVideoMetric(id: string): Promise<boolean>;
}

export class InMemoryContentRepository implements ContentRepository {
  private readonly skills: Skill[];
  private readonly projects: Project[];
  private readonly insights: Insight[];
  private readonly resources: Resource[];
  private readonly testimonials: Testimonial[];
  private readonly enquiries: Enquiry[];
  private siteProfile: SiteProfile | null = null;
  private readonly cvUploads: CvUploadRecord[] = [];
  private readonly newsletterSubscribers: NewsletterSubscriber[] = [];
  private integrationSettings: IntegrationSettingsRecord | null = null;
  private readonly socialAccounts: SocialAccountRecord[] = [];
  private readonly socialPosts: SocialPost[] = [];
  private readonly analyticsEvents: AnalyticsEvent[] = [];
  private readonly videoMetrics: VideoMetric[] = [];

  constructor() {
    this.skills = SEED_SKILLS.map((item) => ({ ...item }));
    this.projects = SEED_PROJECTS.map((item) => ({
      ...item,
      technologies: [...item.technologies],
      screenshots: [...item.screenshots],
    }));
    this.insights = SEED_INSIGHTS.map((item) => ({ ...item, tags: [...item.tags] }));
    this.resources = SEED_RESOURCES.map((item) => ({ ...item }));
    this.testimonials = SEED_TESTIMONIALS.map((item) => ({ ...item }));
    this.enquiries = SEED_ENQUIRIES.map((item) => ({ ...item }));
  }

  async listSkills(): Promise<Skill[]> {
    return this.skills.map((item) => ({ ...item }));
  }

  async createSkill(skill: Skill): Promise<Skill> {
    this.skills.push({ ...skill });
    return { ...skill };
  }

  async updateSkill(id: string, updates: Partial<Omit<Skill, "id">>): Promise<Skill | null> {
    const idx = this.skills.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    this.skills[idx] = { ...this.skills[idx], ...updates };
    return { ...this.skills[idx] };
  }

  async deleteSkill(id: string): Promise<boolean> {
    const idx = this.skills.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.skills.splice(idx, 1);
    return true;
  }

  async listProjects(): Promise<Project[]> {
    return this.projects.map((item) => ({
      ...item,
      technologies: [...item.technologies],
      screenshots: [...item.screenshots],
    }));
  }

  async getProjectBySlug(slug: string): Promise<Project | null> {
    const found = this.projects.find((item) => item.slug === slug);
    if (!found) return null;
    return {
      ...found,
      technologies: [...found.technologies],
      screenshots: [...found.screenshots],
    };
  }

  async createProject(project: Project): Promise<Project> {
    this.projects.unshift({
      ...project,
      technologies: [...project.technologies],
      screenshots: [...project.screenshots],
    });
    return { ...project };
  }

  async updateProject(id: string, updates: Partial<Omit<Project, "id">>): Promise<Project | null> {
    const idx = this.projects.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    const current = this.projects[idx];
    const next: Project = {
      ...current,
      ...updates,
      technologies: updates.technologies ? [...updates.technologies] : [...current.technologies],
      screenshots: updates.screenshots ? [...updates.screenshots] : [...current.screenshots],
    };
    this.projects[idx] = next;
    return {
      ...next,
      technologies: [...next.technologies],
      screenshots: [...next.screenshots],
    };
  }

  async deleteProject(id: string): Promise<boolean> {
    const idx = this.projects.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.projects.splice(idx, 1);
    return true;
  }

  async listInsights(): Promise<Insight[]> {
    return this.insights.map((item) => ({ ...item, tags: [...item.tags] }));
  }

  async getInsightBySlug(slug: string): Promise<Insight | null> {
    const found = this.insights.find((item) => item.slug === slug);
    return found ? { ...found, tags: [...found.tags] } : null;
  }

  async createInsight(insight: Insight): Promise<Insight> {
    this.insights.unshift({ ...insight, tags: [...insight.tags] });
    return { ...insight };
  }

  async updateInsight(id: string, updates: Partial<Omit<Insight, "id">>): Promise<Insight | null> {
    const idx = this.insights.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    const current = this.insights[idx];
    const next: Insight = {
      ...current,
      ...updates,
      tags: updates.tags ? [...updates.tags] : [...current.tags],
    };
    this.insights[idx] = next;
    return { ...next, tags: [...next.tags] };
  }

  async deleteInsight(id: string): Promise<boolean> {
    const idx = this.insights.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.insights.splice(idx, 1);
    return true;
  }

  async listResources(): Promise<Resource[]> {
    return this.resources.map((item) => ({ ...item }));
  }

  async createResource(resource: Resource): Promise<Resource> {
    this.resources.unshift({ ...resource });
    return { ...resource };
  }

  async updateResource(
    id: string,
    updates: Partial<Omit<Resource, "id">>,
  ): Promise<Resource | null> {
    const idx = this.resources.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    this.resources[idx] = { ...this.resources[idx], ...updates };
    return { ...this.resources[idx] };
  }

  async deleteResource(id: string): Promise<boolean> {
    const idx = this.resources.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.resources.splice(idx, 1);
    return true;
  }

  async listTestimonials(): Promise<Testimonial[]> {
    return this.testimonials.map((item) => ({ ...item }));
  }

  async createTestimonial(testimonial: Testimonial): Promise<Testimonial> {
    this.testimonials.unshift({ ...testimonial });
    return { ...testimonial };
  }

  async updateTestimonial(
    id: string,
    updates: Partial<Omit<Testimonial, "id">>,
  ): Promise<Testimonial | null> {
    const idx = this.testimonials.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    this.testimonials[idx] = { ...this.testimonials[idx], ...updates };
    return { ...this.testimonials[idx] };
  }

  async deleteTestimonial(id: string): Promise<boolean> {
    const idx = this.testimonials.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.testimonials.splice(idx, 1);
    return true;
  }

  async listEnquiries(): Promise<Enquiry[]> {
    return this.enquiries.map((item) => ({ ...item }));
  }

  async createEnquiry(enquiry: Enquiry): Promise<Enquiry> {
    this.enquiries.unshift({ ...enquiry });
    return { ...enquiry };
  }

  async updateEnquiryStatus(id: string, status: Enquiry["status"]): Promise<Enquiry | null> {
    const idx = this.enquiries.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    this.enquiries[idx] = { ...this.enquiries[idx], status };
    return { ...this.enquiries[idx] };
  }

  async deleteEnquiry(id: string): Promise<boolean> {
    const idx = this.enquiries.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.enquiries.splice(idx, 1);
    return true;
  }

  async getSiteProfile(): Promise<SiteProfile | null> {
    if (!this.siteProfile) return null;
    return {
      ...this.siteProfile,
      aboutStory: [...this.siteProfile.aboutStory],
      highlights: this.siteProfile.highlights.map((h) => ({ ...h })),
      mentorshipIncludes: this.siteProfile.mentorshipIncludes
        ? [...this.siteProfile.mentorshipIncludes]
        : undefined,
      mentorshipSteps: this.siteProfile.mentorshipSteps?.map((s) => ({ ...s })),
      experienceEntries: this.siteProfile.experienceEntries?.map((e) => ({ ...e })),
      educationEntries: this.siteProfile.educationEntries?.map((e) => ({ ...e })),
      careerJourney: this.siteProfile.careerJourney?.map((j) => ({
        ...j,
        tools: [...j.tools],
      })),
      socialLinks: this.siteProfile.socialLinks.map((s) => ({ ...s })),
    };
  }

  async upsertSiteProfile(profile: Omit<SiteProfile, "portraitPath">): Promise<SiteProfile> {
    this.siteProfile = {
      ...profile,
      portraitPath: "/images/augustine-ezekiel.jpg",
      aboutStory: [...profile.aboutStory],
      highlights: profile.highlights.map((h) => ({ ...h })),
      mentorshipIncludes: profile.mentorshipIncludes ? [...profile.mentorshipIncludes] : undefined,
      mentorshipSteps: profile.mentorshipSteps?.map((s) => ({ ...s })),
      experienceEntries: profile.experienceEntries?.map((e) => ({ ...e })),
      educationEntries: profile.educationEntries?.map((e) => ({ ...e })),
      careerJourney: profile.careerJourney?.map((j) => ({
        ...j,
        tools: [...j.tools],
      })),
      socialLinks: profile.socialLinks.map((s) => ({ ...s })),
    };
    return (await this.getSiteProfile())!;
  }

  async listCvUploads(): Promise<CvUploadRecord[]> {
    return this.cvUploads.map((item) => ({ ...item }));
  }

  async createCvUpload(record: CvUploadRecord, fileBytes: Uint8Array): Promise<CvUploadRecord> {
    void fileBytes;
    this.cvUploads.unshift({ ...record });
    return { ...record };
  }

  async updateCvUpload(
    id: string,
    updates: Partial<Pick<CvUploadRecord, "status" | "extractedData" | "reviewedAt">>,
  ): Promise<CvUploadRecord | null> {
    const idx = this.cvUploads.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    this.cvUploads[idx] = { ...this.cvUploads[idx], ...updates };
    return { ...this.cvUploads[idx] };
  }

  async deleteCvUpload(id: string): Promise<boolean> {
    const idx = this.cvUploads.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.cvUploads.splice(idx, 1);
    return true;
  }

  async searchPublishedContent(
    query: string,
    nowIso: string,
  ): Promise<{ projects: Project[]; insights: Insight[]; resources: Resource[] }> {
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) {
      return { projects: [], insights: [], resources: [] };
    }
    const nowMs = new Date(nowIso).getTime();

    const projects = this.projects
      .filter((p) => p.status === "published")
      .filter((p) =>
        `${p.title} ${p.summary} ${p.category} ${p.technologies.join(" ")}`
          .toLowerCase()
          .includes(needle),
      )
      .slice(0, 12)
      .map((p) => ({
        ...p,
        technologies: [...p.technologies],
        screenshots: [...p.screenshots],
      }));

    const insights = this.insights
      .filter(
        (i) =>
          i.status === "published" ||
          (i.status === "scheduled" && i.publishedAt && new Date(i.publishedAt).getTime() <= nowMs),
      )
      .filter((i) => `${i.title} ${i.summary} ${i.tags.join(" ")}`.toLowerCase().includes(needle))
      .slice(0, 12)
      .map((i) => ({ ...i, tags: [...i.tags] }));

    const resources = this.resources
      .filter((r) => r.status === "published")
      .filter((r) => `${r.title} ${r.description} ${r.category}`.toLowerCase().includes(needle))
      .slice(0, 12)
      .map((r) => ({ ...r }));

    return { projects, insights, resources };
  }

  async listNewsletterSubscribers(): Promise<NewsletterSubscriber[]> {
    return this.newsletterSubscribers.map((item) => ({ ...item }));
  }

  async getNewsletterSubscriberByEmail(email: string): Promise<NewsletterSubscriber | null> {
    const normalized = email.trim().toLowerCase();
    const found = this.newsletterSubscribers.find((item) => item.email === normalized);
    return found ? { ...found } : null;
  }

  async getNewsletterSubscriberByToken(token: string): Promise<NewsletterSubscriber | null> {
    const found = this.newsletterSubscribers.find((item) => item.unsubscribeToken === token);
    return found ? { ...found } : null;
  }

  async upsertNewsletterSubscriber(
    subscriber: NewsletterSubscriber,
  ): Promise<NewsletterSubscriber> {
    const normalizedEmail = subscriber.email.toLowerCase();
    const idx = this.newsletterSubscribers.findIndex((item) => item.email === normalizedEmail);
    const saved: NewsletterSubscriber = { ...subscriber, email: normalizedEmail };
    if (idx >= 0) {
      this.newsletterSubscribers[idx] = saved;
    } else {
      this.newsletterSubscribers.unshift(saved);
    }
    return { ...saved };
  }

  async deleteNewsletterSubscriber(id: string): Promise<boolean> {
    const idx = this.newsletterSubscribers.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.newsletterSubscribers.splice(idx, 1);
    return true;
  }

  async uploadPublicMedia(fileBytes: Uint8Array, mimeType: string): Promise<{ url: string }> {
    const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
    return {
      url: `https://media.local.test/uploads/img-${fileBytes.byteLength}.${ext}`,
    };
  }

  async getIntegrationSettings(): Promise<IntegrationSettingsRecord | null> {
    return this.integrationSettings ? { ...this.integrationSettings } : null;
  }

  async upsertIntegrationSettings(settings: {
    groqApiKeyEncrypted?: string;
    groqKeyHint?: string;
    groqModel: string;
    clearGroqKey?: boolean;
    deepgramApiKeyEncrypted?: string;
    deepgramKeyHint?: string;
    clearDeepgramKey?: boolean;
    updatedAt: string;
  }): Promise<IntegrationSettingsRecord> {
    const current = this.integrationSettings;
    this.integrationSettings = {
      id: "primary",
      groqApiKeyEncrypted: settings.clearGroqKey
        ? undefined
        : (settings.groqApiKeyEncrypted ?? current?.groqApiKeyEncrypted),
      groqKeyHint: settings.clearGroqKey ? undefined : (settings.groqKeyHint ?? current?.groqKeyHint),
      groqModel: settings.groqModel,
      deepgramApiKeyEncrypted: settings.clearDeepgramKey
        ? undefined
        : (settings.deepgramApiKeyEncrypted ?? current?.deepgramApiKeyEncrypted),
      deepgramKeyHint: settings.clearDeepgramKey
        ? undefined
        : (settings.deepgramKeyHint ?? current?.deepgramKeyHint),
      updatedAt: settings.updatedAt,
    };
    return { ...this.integrationSettings };
  }

  async listSocialAccounts(): Promise<SocialAccountRecord[]> {
    return this.socialAccounts.map((item) => ({ ...item }));
  }

  async upsertSocialAccount(
    account: SocialAccountRecord & { clearWebhook?: boolean },
  ): Promise<SocialAccountRecord> {
    const idx = this.socialAccounts.findIndex((item) => item.platform === account.platform);
    const existing = idx >= 0 ? this.socialAccounts[idx] : undefined;
    const saved: SocialAccountRecord = {
      id: existing?.id ?? account.id,
      platform: account.platform,
      handle: account.handle,
      profileUrl: account.profileUrl,
      connected: account.connected,
      automationMode: account.automationMode,
      webhookUrlEncrypted: account.clearWebhook
        ? undefined
        : (account.webhookUrlEncrypted ?? existing?.webhookUrlEncrypted),
      notes: account.notes,
      updatedAt: account.updatedAt,
    };
    if (idx >= 0) {
      this.socialAccounts[idx] = saved;
    } else {
      this.socialAccounts.push(saved);
    }
    return { ...saved };
  }

  async deleteSocialAccount(id: string): Promise<boolean> {
    const idx = this.socialAccounts.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.socialAccounts.splice(idx, 1);
    return true;
  }

  async listSocialPosts(): Promise<SocialPost[]> {
    return this.socialPosts.map((item) => ({ ...item }));
  }

  async createSocialPost(post: SocialPost): Promise<SocialPost> {
    this.socialPosts.unshift({ ...post });
    return { ...post };
  }

  async updateSocialPost(
    id: string,
    updates: Partial<Omit<SocialPost, "id" | "createdAt">>,
  ): Promise<SocialPost | null> {
    const idx = this.socialPosts.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    this.socialPosts[idx] = { ...this.socialPosts[idx], ...updates };
    return { ...this.socialPosts[idx] };
  }

  async deleteSocialPost(id: string): Promise<boolean> {
    const idx = this.socialPosts.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.socialPosts.splice(idx, 1);
    return true;
  }

  async recordAnalyticsEvent(event: AnalyticsEvent): Promise<AnalyticsEvent> {
    this.analyticsEvents.push({ ...event });
    return { ...event };
  }

  async listAnalyticsEvents(sinceIso?: string): Promise<AnalyticsEvent[]> {
    if (!sinceIso) return this.analyticsEvents.map((e) => ({ ...e }));
    return this.analyticsEvents
      .filter((e) => e.createdAt >= sinceIso)
      .map((e) => ({ ...e }));
  }

  async listVideoMetrics(): Promise<VideoMetric[]> {
    return this.videoMetrics.map((item) => ({ ...item }));
  }

  async createVideoMetric(metric: VideoMetric): Promise<VideoMetric> {
    this.videoMetrics.unshift({ ...metric });
    return { ...metric };
  }

  async updateVideoMetric(
    id: string,
    updates: Partial<Omit<VideoMetric, "id" | "createdAt">>,
  ): Promise<VideoMetric | null> {
    const idx = this.videoMetrics.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    this.videoMetrics[idx] = { ...this.videoMetrics[idx], ...updates };
    return { ...this.videoMetrics[idx] };
  }

  async deleteVideoMetric(id: string): Promise<boolean> {
    const idx = this.videoMetrics.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.videoMetrics.splice(idx, 1);
    return true;
  }
}

const refs = {
  listSkills: makeFunctionReference<"query">("content:listSkills"),
  createSkill: makeFunctionReference<"mutation">("content:createSkill"),
  updateSkill: makeFunctionReference<"mutation">("content:updateSkill"),
  deleteSkill: makeFunctionReference<"mutation">("content:deleteSkill"),

  listProjects: makeFunctionReference<"query">("content:listProjects"),
  getProjectBySlug: makeFunctionReference<"query">("content:getProjectBySlug"),
  createProject: makeFunctionReference<"mutation">("content:createProject"),
  updateProject: makeFunctionReference<"mutation">("content:updateProject"),
  deleteProject: makeFunctionReference<"mutation">("content:deleteProject"),

  listInsights: makeFunctionReference<"query">("content:listInsights"),
  getInsightBySlug: makeFunctionReference<"query">("content:getInsightBySlug"),
  createInsight: makeFunctionReference<"mutation">("content:createInsight"),
  updateInsight: makeFunctionReference<"mutation">("content:updateInsight"),
  deleteInsight: makeFunctionReference<"mutation">("content:deleteInsight"),

  listResources: makeFunctionReference<"query">("content:listResources"),
  createResource: makeFunctionReference<"mutation">("content:createResource"),
  updateResource: makeFunctionReference<"mutation">("content:updateResource"),
  deleteResource: makeFunctionReference<"mutation">("content:deleteResource"),

  listTestimonials: makeFunctionReference<"query">("content:listTestimonials"),
  createTestimonial: makeFunctionReference<"mutation">("content:createTestimonial"),
  updateTestimonial: makeFunctionReference<"mutation">("content:updateTestimonial"),
  deleteTestimonial: makeFunctionReference<"mutation">("content:deleteTestimonial"),

  listEnquiries: makeFunctionReference<"query">("content:listEnquiries"),
  createEnquiry: makeFunctionReference<"mutation">("content:createEnquiry"),
  updateEnquiryStatus: makeFunctionReference<"mutation">("content:updateEnquiryStatus"),
  deleteEnquiry: makeFunctionReference<"mutation">("content:deleteEnquiry"),

  getSiteProfile: makeFunctionReference<"query">("content:getSiteProfile"),
  upsertSiteProfile: makeFunctionReference<"mutation">("content:upsertSiteProfile"),

  generateCvUploadUrl: makeFunctionReference<"mutation">("content:generateCvUploadUrl"),
  listCvUploads: makeFunctionReference<"query">("content:listCvUploads"),
  createCvUpload: makeFunctionReference<"mutation">("content:createCvUpload"),
  updateCvUpload: makeFunctionReference<"mutation">("content:updateCvUpload"),
  deleteCvUpload: makeFunctionReference<"mutation">("content:deleteCvUpload"),

  searchPublicContent: makeFunctionReference<"query">("content:searchPublicContent"),
  listNewsletterSubscribers: makeFunctionReference<"query">("content:listNewsletterSubscribers"),
  getNewsletterSubscriberByEmail: makeFunctionReference<"query">(
    "content:getNewsletterSubscriberByEmail",
  ),
  getNewsletterSubscriberByToken: makeFunctionReference<"query">(
    "content:getNewsletterSubscriberByToken",
  ),
  upsertNewsletterSubscriber: makeFunctionReference<"mutation">(
    "content:upsertNewsletterSubscriber",
  ),
  deleteNewsletterSubscriber: makeFunctionReference<"mutation">(
    "content:deleteNewsletterSubscriber",
  ),

  generateMediaUploadUrl: makeFunctionReference<"mutation">("content:generateMediaUploadUrl"),
  resolveMediaUrl: makeFunctionReference<"query">("content:resolveMediaUrl"),

  getIntegrationSettings: makeFunctionReference<"query">("content:getIntegrationSettings"),
  upsertIntegrationSettings: makeFunctionReference<"mutation">("content:upsertIntegrationSettings"),

  listSocialAccounts: makeFunctionReference<"query">("content:listSocialAccounts"),
  upsertSocialAccount: makeFunctionReference<"mutation">("content:upsertSocialAccount"),
  deleteSocialAccount: makeFunctionReference<"mutation">("content:deleteSocialAccount"),

  listSocialPosts: makeFunctionReference<"query">("content:listSocialPosts"),
  createSocialPost: makeFunctionReference<"mutation">("content:createSocialPost"),
  updateSocialPost: makeFunctionReference<"mutation">("content:updateSocialPost"),
  deleteSocialPost: makeFunctionReference<"mutation">("content:deleteSocialPost"),

  recordAnalyticsEvent: makeFunctionReference<"mutation">("content:recordAnalyticsEvent"),
  listAnalyticsEvents: makeFunctionReference<"query">("content:listAnalyticsEvents"),

  listVideoMetrics: makeFunctionReference<"query">("content:listVideoMetrics"),
  createVideoMetric: makeFunctionReference<"mutation">("content:createVideoMetric"),
  updateVideoMetric: makeFunctionReference<"mutation">("content:updateVideoMetric"),
  deleteVideoMetric: makeFunctionReference<"mutation">("content:deleteVideoMetric"),
};

type ConvexDoc<T> = T & {
  externalId?: string;
  _id?: string;
  _creationTime?: number;
};

// Strip Convex-internal document keys so domain DTOs stay clean and storage-agnostic.
function stripConvexMeta<T extends { id: string }>(doc: ConvexDoc<Omit<T, "id">>): T {
  const { _id, _creationTime, externalId, ...rest } = doc as Record<string, unknown>;
  void _creationTime;
  return {
    ...rest,
    id: typeof externalId === "string" ? externalId : String(_id ?? ""),
  } as T;
}

function parseExtractedData(raw: unknown): CvExtractionDraft | undefined {
  if (typeof raw !== "string" || !raw) return undefined;
  try {
    return JSON.parse(raw) as CvExtractionDraft;
  } catch {
    return undefined;
  }
}

function stripCvMeta(doc: Record<string, unknown>): CvUploadRecord {
  // Never leak Convex internal _id or private _storage ID to DTO consumers.
  const { _id, _creationTime, externalId, storageId: _storageId, extractedData, ...rest } = doc;
  void _creationTime;
  void _storageId;
  return {
    ...(rest as Omit<CvUploadRecord, "id" | "extractedData">),
    id: typeof externalId === "string" ? externalId : String(_id ?? ""),
    extractedData:
      typeof extractedData === "string"
        ? parseExtractedData(extractedData)
        : (extractedData as CvExtractionDraft | undefined),
  };
}

export interface ConvexContentDeps extends ConvexProviderDeps {
  fetchImpl?: typeof fetch;
}

export class ConvexContentRepository implements ContentRepository {
  private readonly getClient: () => ConvexClientLike;
  private readonly getSecret: () => string;
  private readonly fetchImpl: typeof fetch;

  constructor(deps: ConvexContentDeps = {}) {
    this.getClient = deps.createClient ?? (() => createConvexHttpClient());
    this.getSecret = deps.getServerSecret ?? (() => requireConvexServerSecret());
    this.fetchImpl = deps.fetchImpl ?? fetch;
  }

  async listSkills(): Promise<Skill[]> {
    const docs = (await this.getClient().query(refs.listSkills, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<Skill, "id">>[];
    return docs.map((doc) => stripConvexMeta<Skill>(doc));
  }

  async createSkill(skill: Skill): Promise<Skill> {
    const { id, ...rest } = skill;
    await this.getClient().mutation(refs.createSkill, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    });
    return skill;
  }

  async updateSkill(id: string, updates: Partial<Omit<Skill, "id">>): Promise<Skill | null> {
    const doc = (await this.getClient().mutation(refs.updateSkill, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...updates,
    })) as ConvexDoc<Omit<Skill, "id">> | null;
    return doc ? stripConvexMeta<Skill>(doc) : null;
  }

  async deleteSkill(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteSkill, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async listProjects(): Promise<Project[]> {
    const docs = (await this.getClient().query(refs.listProjects, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<Project, "id">>[];
    return docs.map((doc) => stripConvexMeta<Project>(doc));
  }

  async getProjectBySlug(slug: string): Promise<Project | null> {
    const doc = (await this.getClient().query(refs.getProjectBySlug, {
      serverSecret: this.getSecret(),
      slug,
    })) as ConvexDoc<Omit<Project, "id">> | null;
    return doc ? stripConvexMeta<Project>(doc) : null;
  }

  async createProject(project: Project): Promise<Project> {
    const { id, ...rest } = project;
    await this.getClient().mutation(refs.createProject, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    });
    return project;
  }

  async updateProject(id: string, updates: Partial<Omit<Project, "id">>): Promise<Project | null> {
    const doc = (await this.getClient().mutation(refs.updateProject, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...updates,
    })) as ConvexDoc<Omit<Project, "id">> | null;
    return doc ? stripConvexMeta<Project>(doc) : null;
  }

  async deleteProject(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteProject, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async listInsights(): Promise<Insight[]> {
    const docs = (await this.getClient().query(refs.listInsights, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<Insight, "id">>[];
    return docs.map((doc) => stripConvexMeta<Insight>(doc));
  }

  async getInsightBySlug(slug: string): Promise<Insight | null> {
    const doc = (await this.getClient().query(refs.getInsightBySlug, {
      serverSecret: this.getSecret(),
      slug,
    })) as ConvexDoc<Omit<Insight, "id">> | null;
    return doc ? stripConvexMeta<Insight>(doc) : null;
  }

  async createInsight(insight: Insight): Promise<Insight> {
    const { id, ...rest } = insight;
    await this.getClient().mutation(refs.createInsight, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    });
    return insight;
  }

  async updateInsight(id: string, updates: Partial<Omit<Insight, "id">>): Promise<Insight | null> {
    const doc = (await this.getClient().mutation(refs.updateInsight, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...updates,
    })) as ConvexDoc<Omit<Insight, "id">> | null;
    return doc ? stripConvexMeta<Insight>(doc) : null;
  }

  async deleteInsight(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteInsight, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async listResources(): Promise<Resource[]> {
    const docs = (await this.getClient().query(refs.listResources, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<Resource, "id">>[];
    return docs.map((doc) => stripConvexMeta<Resource>(doc));
  }

  async createResource(resource: Resource): Promise<Resource> {
    const { id, ...rest } = resource;
    await this.getClient().mutation(refs.createResource, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    });
    return resource;
  }

  async updateResource(
    id: string,
    updates: Partial<Omit<Resource, "id">>,
  ): Promise<Resource | null> {
    const doc = (await this.getClient().mutation(refs.updateResource, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...updates,
    })) as ConvexDoc<Omit<Resource, "id">> | null;
    return doc ? stripConvexMeta<Resource>(doc) : null;
  }

  async deleteResource(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteResource, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async listTestimonials(): Promise<Testimonial[]> {
    const docs = (await this.getClient().query(refs.listTestimonials, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<Testimonial, "id">>[];
    return docs.map((doc) => stripConvexMeta<Testimonial>(doc));
  }

  async createTestimonial(testimonial: Testimonial): Promise<Testimonial> {
    const { id, ...rest } = testimonial;
    await this.getClient().mutation(refs.createTestimonial, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    });
    return testimonial;
  }

  async updateTestimonial(
    id: string,
    updates: Partial<Omit<Testimonial, "id">>,
  ): Promise<Testimonial | null> {
    const doc = (await this.getClient().mutation(refs.updateTestimonial, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...updates,
    })) as ConvexDoc<Omit<Testimonial, "id">> | null;
    return doc ? stripConvexMeta<Testimonial>(doc) : null;
  }

  async deleteTestimonial(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteTestimonial, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async listEnquiries(): Promise<Enquiry[]> {
    const docs = (await this.getClient().query(refs.listEnquiries, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<Enquiry, "id">>[];
    return docs.map((doc) => stripConvexMeta<Enquiry>(doc));
  }

  async createEnquiry(enquiry: Enquiry): Promise<Enquiry> {
    const { id, ...rest } = enquiry;
    await this.getClient().mutation(refs.createEnquiry, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    });
    return enquiry;
  }

  async updateEnquiryStatus(id: string, status: Enquiry["status"]): Promise<Enquiry | null> {
    const doc = (await this.getClient().mutation(refs.updateEnquiryStatus, {
      serverSecret: this.getSecret(),
      externalId: id,
      status,
    })) as ConvexDoc<Omit<Enquiry, "id">> | null;
    return doc ? stripConvexMeta<Enquiry>(doc) : null;
  }

  async deleteEnquiry(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteEnquiry, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async getSiteProfile(): Promise<SiteProfile | null> {
    const doc = (await this.getClient().query(refs.getSiteProfile, {
      serverSecret: this.getSecret(),
    })) as (Record<string, unknown> & Omit<SiteProfile, "portraitPath">) | null;
    if (!doc) return null;
    const { _id, _creationTime, externalId, ...rest } = doc;
    void _id;
    void _creationTime;
    void externalId;
    return {
      ...(rest as Omit<SiteProfile, "portraitPath">),
      portraitPath: (rest as { portraitUrl?: string }).portraitUrl || "/images/augustine-ezekiel.jpg",
    };
  }

  async upsertSiteProfile(profile: Omit<SiteProfile, "portraitPath">): Promise<SiteProfile> {
    const doc = (await this.getClient().mutation(refs.upsertSiteProfile, {
      serverSecret: this.getSecret(),
      ...profile,
      updatedAt: profile.updatedAt ?? new Date().toISOString(),
    })) as Record<string, unknown> & Omit<SiteProfile, "portraitPath">;

    const { _id, _creationTime, externalId, ...rest } = doc;
    void _id;
    void _creationTime;
    void externalId;
    return {
      ...(rest as Omit<SiteProfile, "portraitPath">),
      portraitPath: (rest as { portraitUrl?: string }).portraitUrl || "/images/augustine-ezekiel.jpg",
    };
  }

  async listCvUploads(): Promise<CvUploadRecord[]> {
    const docs = (await this.getClient().query(refs.listCvUploads, {
      serverSecret: this.getSecret(),
    })) as Record<string, unknown>[];
    return docs.map((doc) => stripCvMeta(doc));
  }

  async createCvUpload(record: CvUploadRecord, fileBytes: Uint8Array): Promise<CvUploadRecord> {
    const uploadUrl = (await this.getClient().mutation(refs.generateCvUploadUrl, {
      serverSecret: this.getSecret(),
    })) as string;

    const uploadRes = await this.fetchImpl(uploadUrl, {
      method: "POST",
      headers: { "Content-Type": record.mimeType },
      body: Buffer.from(fileBytes),
    });
    if (!uploadRes.ok) {
      throw new Error(`Convex private file upload failed (${uploadRes.status})`);
    }
    const { storageId } = (await uploadRes.json()) as { storageId: string };

    await this.getClient().mutation(refs.createCvUpload, {
      serverSecret: this.getSecret(),
      externalId: record.id,
      storageId,
      fileName: record.fileName,
      mimeType: record.mimeType,
      fileSizeBytes: record.fileSizeBytes,
      status: record.status,
      extractedData: record.extractedData ? JSON.stringify(record.extractedData) : undefined,
      rawText: record.rawText,
      uploadedAt: record.uploadedAt,
    });

    return { ...record };
  }

  async updateCvUpload(
    id: string,
    updates: Partial<Pick<CvUploadRecord, "status" | "extractedData" | "reviewedAt">>,
  ): Promise<CvUploadRecord | null> {
    const doc = (await this.getClient().mutation(refs.updateCvUpload, {
      serverSecret: this.getSecret(),
      externalId: id,
      status: updates.status,
      extractedData: updates.extractedData ? JSON.stringify(updates.extractedData) : undefined,
      reviewedAt: updates.reviewedAt,
    })) as Record<string, unknown> | null;
    return doc ? stripCvMeta(doc) : null;
  }

  async deleteCvUpload(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteCvUpload, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async searchPublishedContent(
    query: string,
    nowIso: string,
  ): Promise<{ projects: Project[]; insights: Insight[]; resources: Resource[] }> {
    const result = (await this.getClient().query(refs.searchPublicContent, {
      serverSecret: this.getSecret(),
      query,
      nowIso,
    })) as {
      projects?: ConvexDoc<Omit<Project, "id">>[];
      insights?: ConvexDoc<Omit<Insight, "id">>[];
      resources?: ConvexDoc<Omit<Resource, "id">>[];
    };

    return {
      projects: (result.projects ?? []).map((doc) => stripConvexMeta<Project>(doc)),
      insights: (result.insights ?? []).map((doc) => stripConvexMeta<Insight>(doc)),
      resources: (result.resources ?? []).map((doc) => stripConvexMeta<Resource>(doc)),
    };
  }

  async listNewsletterSubscribers(): Promise<NewsletterSubscriber[]> {
    const docs = (await this.getClient().query(refs.listNewsletterSubscribers, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<NewsletterSubscriber, "id">>[];
    return docs.map((doc) => stripConvexMeta<NewsletterSubscriber>(doc));
  }

  async getNewsletterSubscriberByEmail(email: string): Promise<NewsletterSubscriber | null> {
    const doc = (await this.getClient().query(refs.getNewsletterSubscriberByEmail, {
      serverSecret: this.getSecret(),
      email: email.toLowerCase(),
    })) as ConvexDoc<Omit<NewsletterSubscriber, "id">> | null;
    return doc ? stripConvexMeta<NewsletterSubscriber>(doc) : null;
  }

  async getNewsletterSubscriberByToken(token: string): Promise<NewsletterSubscriber | null> {
    const doc = (await this.getClient().query(refs.getNewsletterSubscriberByToken, {
      serverSecret: this.getSecret(),
      token,
    })) as ConvexDoc<Omit<NewsletterSubscriber, "id">> | null;
    return doc ? stripConvexMeta<NewsletterSubscriber>(doc) : null;
  }

  async upsertNewsletterSubscriber(
    subscriber: NewsletterSubscriber,
  ): Promise<NewsletterSubscriber> {
    const { id, ...rest } = subscriber;
    const doc = (await this.getClient().mutation(refs.upsertNewsletterSubscriber, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    })) as ConvexDoc<Omit<NewsletterSubscriber, "id">>;
    return stripConvexMeta<NewsletterSubscriber>(doc);
  }

  async deleteNewsletterSubscriber(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteNewsletterSubscriber, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async uploadPublicMedia(fileBytes: Uint8Array, mimeType: string): Promise<{ url: string }> {
    const uploadUrl = (await this.getClient().mutation(refs.generateMediaUploadUrl, {
      serverSecret: this.getSecret(),
    })) as string;

    const uploadRes = await this.fetchImpl(uploadUrl, {
      method: "POST",
      headers: { "Content-Type": mimeType },
      body: Buffer.from(fileBytes),
    });
    if (!uploadRes.ok) {
      throw new Error(`Convex media upload failed (${uploadRes.status})`);
    }
    const { storageId } = (await uploadRes.json()) as { storageId: string };
    const url = (await this.getClient().query(refs.resolveMediaUrl, {
      serverSecret: this.getSecret(),
      storageId,
    })) as string | null;
    if (!url) {
      throw new Error("Could not resolve uploaded media URL");
    }
    return { url };
  }

  async getIntegrationSettings(): Promise<IntegrationSettingsRecord | null> {
    const doc = (await this.getClient().query(refs.getIntegrationSettings, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<IntegrationSettingsRecord, "id">> | null;
    return doc ? stripConvexMeta<IntegrationSettingsRecord>(doc) : null;
  }

  async upsertIntegrationSettings(settings: {
    groqApiKeyEncrypted?: string;
    groqKeyHint?: string;
    groqModel: string;
    clearGroqKey?: boolean;
    deepgramApiKeyEncrypted?: string;
    deepgramKeyHint?: string;
    clearDeepgramKey?: boolean;
    updatedAt: string;
  }): Promise<IntegrationSettingsRecord> {
    const doc = (await this.getClient().mutation(refs.upsertIntegrationSettings, {
      serverSecret: this.getSecret(),
      ...settings,
    })) as ConvexDoc<Omit<IntegrationSettingsRecord, "id">>;
    return stripConvexMeta<IntegrationSettingsRecord>(doc);
  }

  async listSocialAccounts(): Promise<SocialAccountRecord[]> {
    const docs = (await this.getClient().query(refs.listSocialAccounts, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<SocialAccountRecord, "id">>[];
    return docs.map((doc) => stripConvexMeta<SocialAccountRecord>(doc));
  }

  async upsertSocialAccount(
    account: SocialAccountRecord & { clearWebhook?: boolean },
  ): Promise<SocialAccountRecord> {
    const { id, ...rest } = account;
    const doc = (await this.getClient().mutation(refs.upsertSocialAccount, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    })) as ConvexDoc<Omit<SocialAccountRecord, "id">>;
    return stripConvexMeta<SocialAccountRecord>(doc);
  }

  async deleteSocialAccount(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteSocialAccount, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async listSocialPosts(): Promise<SocialPost[]> {
    const docs = (await this.getClient().query(refs.listSocialPosts, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<SocialPost, "id">>[];
    return docs.map((doc) => stripConvexMeta<SocialPost>(doc));
  }

  async createSocialPost(post: SocialPost): Promise<SocialPost> {
    const { id, ...rest } = post;
    await this.getClient().mutation(refs.createSocialPost, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    });
    return post;
  }

  async updateSocialPost(
    id: string,
    updates: Partial<Omit<SocialPost, "id" | "createdAt">>,
  ): Promise<SocialPost | null> {
    const doc = (await this.getClient().mutation(refs.updateSocialPost, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...updates,
    })) as ConvexDoc<Omit<SocialPost, "id">> | null;
    return doc ? stripConvexMeta<SocialPost>(doc) : null;
  }

  async deleteSocialPost(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteSocialPost, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }

  async recordAnalyticsEvent(event: AnalyticsEvent): Promise<AnalyticsEvent> {
    const { id, ...rest } = event;
    await this.getClient().mutation(refs.recordAnalyticsEvent, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    });
    return event;
  }

  async listAnalyticsEvents(sinceIso?: string): Promise<AnalyticsEvent[]> {
    const docs = (await this.getClient().query(refs.listAnalyticsEvents, {
      serverSecret: this.getSecret(),
      sinceIso,
    })) as ConvexDoc<Omit<AnalyticsEvent, "id">>[];
    return docs.map((doc) => stripConvexMeta<AnalyticsEvent>(doc));
  }

  async listVideoMetrics(): Promise<VideoMetric[]> {
    const docs = (await this.getClient().query(refs.listVideoMetrics, {
      serverSecret: this.getSecret(),
    })) as ConvexDoc<Omit<VideoMetric, "id">>[];
    return docs.map((doc) => stripConvexMeta<VideoMetric>(doc));
  }

  async createVideoMetric(metric: VideoMetric): Promise<VideoMetric> {
    const { id, ...rest } = metric;
    await this.getClient().mutation(refs.createVideoMetric, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...rest,
    });
    return metric;
  }

  async updateVideoMetric(
    id: string,
    updates: Partial<Omit<VideoMetric, "id" | "createdAt">>,
  ): Promise<VideoMetric | null> {
    const doc = (await this.getClient().mutation(refs.updateVideoMetric, {
      serverSecret: this.getSecret(),
      externalId: id,
      ...updates,
    })) as ConvexDoc<Omit<VideoMetric, "id">> | null;
    return doc ? stripConvexMeta<VideoMetric>(doc) : null;
  }

  async deleteVideoMetric(id: string): Promise<boolean> {
    const result = (await this.getClient().mutation(refs.deleteVideoMetric, {
      serverSecret: this.getSecret(),
      externalId: id,
    })) as { deleted?: boolean };
    return Boolean(result?.deleted);
  }
}

let sharedInMemoryRepo: ContentRepository | null = null;
let sharedConvexRepo: ContentRepository | null = null;

export function getDefaultContentRepository(
  rawEnv: Record<string, string | undefined> = process.env,
): ContentRepository {
  const env = parseEnv(rawEnv);
  if (env.NEXT_PUBLIC_CONVEX_URL) {
    if (!sharedConvexRepo) {
      sharedConvexRepo = new ConvexContentRepository();
    }
    return sharedConvexRepo;
  }

  if (rawEnv.NODE_ENV === "production") {
    throw new HttpError(
      503,
      "SERVER_CONFIG_ERROR",
      "Convex database URL is not configured in production",
    );
  }

  if (!sharedInMemoryRepo) {
    sharedInMemoryRepo = new InMemoryContentRepository();
  }
  return sharedInMemoryRepo;
}
