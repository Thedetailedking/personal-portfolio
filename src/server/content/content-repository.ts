import { makeFunctionReference } from "convex/server";
import {
  createConvexHttpClient,
  type ConvexClientLike,
  type ConvexProviderDeps,
} from "@/lib/convex";
import { parseEnv, requireConvexServerSecret } from "@/lib/env";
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
  listProjects(): Promise<Project[]>;
  getProjectBySlug(slug: string): Promise<Project | null>;
  createProject(project: Project): Promise<Project>;
  listInsights(): Promise<Insight[]>;
  getInsightBySlug(slug: string): Promise<Insight | null>;
  createInsight(insight: Insight): Promise<Insight>;
  listResources(): Promise<Resource[]>;
  createResource(resource: Resource): Promise<Resource>;
  listTestimonials(): Promise<Testimonial[]>;
  createTestimonial(testimonial: Testimonial): Promise<Testimonial>;
  listEnquiries(): Promise<Enquiry[]>;
  createEnquiry(enquiry: Enquiry): Promise<Enquiry>;
}

export class InMemoryContentRepository implements ContentRepository {
  private readonly skills: Skill[];
  private readonly projects: Project[];
  private readonly insights: Insight[];
  private readonly resources: Resource[];
  private readonly testimonials: Testimonial[];
  private readonly enquiries: Enquiry[];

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

  async listResources(): Promise<Resource[]> {
    return this.resources.map((item) => ({ ...item }));
  }

  async createResource(resource: Resource): Promise<Resource> {
    this.resources.unshift({ ...resource });
    return { ...resource };
  }

  async listTestimonials(): Promise<Testimonial[]> {
    return this.testimonials.map((item) => ({ ...item }));
  }

  async createTestimonial(testimonial: Testimonial): Promise<Testimonial> {
    this.testimonials.unshift({ ...testimonial });
    return { ...testimonial };
  }

  async listEnquiries(): Promise<Enquiry[]> {
    return this.enquiries.map((item) => ({ ...item }));
  }

  async createEnquiry(enquiry: Enquiry): Promise<Enquiry> {
    this.enquiries.unshift({ ...enquiry });
    return { ...enquiry };
  }
}

const refs = {
  listSkills: makeFunctionReference<"query">("content:listSkills"),
  createSkill: makeFunctionReference<"mutation">("content:createSkill"),
  listProjects: makeFunctionReference<"query">("content:listProjects"),
  getProjectBySlug: makeFunctionReference<"query">("content:getProjectBySlug"),
  createProject: makeFunctionReference<"mutation">("content:createProject"),
  listInsights: makeFunctionReference<"query">("content:listInsights"),
  getInsightBySlug: makeFunctionReference<"query">("content:getInsightBySlug"),
  createInsight: makeFunctionReference<"mutation">("content:createInsight"),
  listResources: makeFunctionReference<"query">("content:listResources"),
  createResource: makeFunctionReference<"mutation">("content:createResource"),
  listTestimonials: makeFunctionReference<"query">("content:listTestimonials"),
  createTestimonial: makeFunctionReference<"mutation">("content:createTestimonial"),
  listEnquiries: makeFunctionReference<"query">("content:listEnquiries"),
  createEnquiry: makeFunctionReference<"mutation">("content:createEnquiry"),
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

export class ConvexContentRepository implements ContentRepository {
  private readonly getClient: () => ConvexClientLike;
  private readonly getSecret: () => string;

  constructor(deps: ConvexProviderDeps = {}) {
    this.getClient = deps.createClient ?? (() => createConvexHttpClient());
    this.getSecret = deps.getServerSecret ?? (() => requireConvexServerSecret());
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

  if (!sharedInMemoryRepo) {
    sharedInMemoryRepo = new InMemoryContentRepository();
  }
  return sharedInMemoryRepo;
}
