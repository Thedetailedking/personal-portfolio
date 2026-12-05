import { describe, expect, it } from "vitest";
import type { AuthProvider } from "@/lib/convex";
import { LoginRateLimiter } from "@/server/auth/rate-limiter";
import {
  ConvexContentRepository,
  getDefaultContentRepository,
  InMemoryContentRepository,
} from "../content-repository";
import {
  createInsightAsAdmin,
  createProjectAsAdmin,
  createResourceAsAdmin,
  createSkillAsAdmin,
  createTestimonialAsAdmin,
  getPublicInsightBySlug,
  getPublicProjectBySlug,
  listEnquiriesAsAdmin,
  listPublicInsights,
  listPublicProjects,
  listPublicResources,
  listPublicSkills,
  listPublicTestimonials,
  submitPublicEnquiry,
} from "../content-service";

function createAdminAuthStub(): AuthProvider {
  return {
    async signInWithPassword() {
      return null;
    },
    async getSessionUser(token: string) {
      return token === "valid-admin-token"
        ? { id: "admin-1", email: "augustine@example.com" }
        : null;
    },
    async signOut() {},
  };
}

describe("content domain service", () => {
  it("never exposes draft projects, draft insights, hidden resources, or hidden skills publicly", async () => {
    const repository = new InMemoryContentRepository();

    const projects = await listPublicProjects({}, { repository });
    expect(projects.every((p) => p.status === "published")).toBe(true);
    expect(projects.some((p) => p.slug === "internal-draft-experiment")).toBe(false);

    await expect(
      getPublicProjectBySlug("internal-draft-experiment", { repository }),
    ).rejects.toMatchObject({ status: 404, code: "PROJECT_NOT_FOUND" });

    const insights = await listPublicInsights({}, { repository });
    expect(insights.some((i) => i.slug === "unpublished-draft-note")).toBe(false);
    await expect(
      getPublicInsightBySlug("unpublished-draft-note", { repository }),
    ).rejects.toMatchObject({ status: 404, code: "INSIGHT_NOT_FOUND" });

    const resources = await listPublicResources({}, { repository });
    expect(resources).toHaveLength(3);
    expect(resources.every((r) => r.status === "published")).toBe(true);

    const skills = await listPublicSkills({ repository });
    expect(skills.every((s) => s.isVisible)).toBe(true);

    const testimonials = await listPublicTestimonials({ repository });
    expect(testimonials.length).toBeGreaterThanOrEqual(3);
  });

  it("blocks unauthenticated writes with 401 and persists validated admin writes", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();

    const projectPayload = {
      slug: "new-ai-agent-platform",
      title: "New AI Agent Platform",
      summary: "Production agent orchestration with strict tool boundaries.",
      category: "AI Engineering",
      problem: "Manual multi-step workflows took hours across disconnected tools.",
      approach: "Built deterministic state-machine agents with Zod schemas.",
      technologies: ["TypeScript", "Next.js"],
      implementation: "Serverless orchestrator with full CLI regression tests.",
      results: "Cut execution time by 70% with zero unverified mutations.",
      status: "published" as const,
    };

    await expect(
      createProjectAsAdmin(undefined, projectPayload, { repository, authProvider }),
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHORIZED" });

    const created = await createProjectAsAdmin("valid-admin-token", projectPayload, {
      repository,
      authProvider,
    });
    expect(created.slug).toBe("new-ai-agent-platform");

    const fetched = await getPublicProjectBySlug("new-ai-agent-platform", { repository });
    expect(fetched.title).toBe("New AI Agent Platform");

    await expect(
      createProjectAsAdmin("valid-admin-token", projectPayload, { repository, authProvider }),
    ).rejects.toMatchObject({ status: 409, code: "DUPLICATE_SLUG" });

    const insight = await createInsightAsAdmin(
      "valid-admin-token",
      {
        slug: "scheduled-article",
        type: "article",
        title: "Scheduled Launch Article",
        summary: "Tests scheduled visibility timing cleanly.",
        body: "This article becomes visible once its scheduled timestamp passes.",
        status: "scheduled",
        publishedAt: "2026-12-01T12:00:00.000Z",
      },
      { repository, authProvider },
    );
    expect(insight.slug).toBe("scheduled-article");

    await expect(
      getPublicInsightBySlug("scheduled-article", {
        repository,
        now: () => new Date("2026-11-30T12:00:00.000Z"),
      }),
    ).rejects.toMatchObject({ status: 404 });

    const visibleScheduled = await getPublicInsightBySlug("scheduled-article", {
      repository,
      now: () => new Date("2026-12-02T12:00:00.000Z"),
    });
    expect(visibleScheduled.title).toBe("Scheduled Launch Article");

    const resource = await createResourceAsAdmin(
      "valid-admin-token",
      {
        title: "Agent Eval Notebook",
        description: "Practical notebook for measuring tool-call accuracy.",
        category: "AI Engineering",
        type: "tool",
        accessUrl: "https://example.com/eval-tool",
        status: "published",
      },
      { repository, authProvider },
    );
    expect(resource.id).toContain("res-");

    const skill = await createSkillAsAdmin(
      "valid-admin-token",
      { name: "Vector Databases", category: "ai_engineering", sortOrder: 15 },
      { repository, authProvider },
    );
    expect(skill.name).toBe("Vector Databases");

    const testimonial = await createTestimonialAsAdmin(
      "valid-admin-token",
      {
        authorName: "Kemi Ade",
        role: "CTO",
        organization: "BuildFast",
        quote: "Clear architecture, fast execution, and zero fluff.",
        status: "published",
      },
      { repository, authProvider },
    );
    expect(testimonial.authorName).toBe("Kemi Ade");
  });

  it("validates public enquiries, blocks honeypot bots, enforces IP rate limits, and protects admin read", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const enquiryRateLimiter = new LoginRateLimiter({ maxFailures: 2, lockoutMs: 60_000 });

    await expect(
      submitPublicEnquiry(
        {
          type: "mentorship",
          fullName: "Bot User",
          email: "bot@spam.example",
          message: "Buy cheap links right now please.",
          website: "https://spam.example",
        },
        "198.51.100.40",
        { repository, enquiryRateLimiter },
      ),
    ).rejects.toMatchObject({ status: 400, code: "SPAM_DETECTED" });

    const saved1 = await submitPublicEnquiry(
      {
        type: "mentorship",
        fullName: "Chuka Eze",
        email: "chuka@example.com",
        roleOrGoal: "Transition into AI engineering",
        message: "I want to apply for the personal mentorship program.",
      },
      "198.51.100.41",
      { repository, enquiryRateLimiter },
    );
    expect(saved1.status).toBe("new");

    await submitPublicEnquiry(
      {
        type: "general",
        fullName: "Chuka Eze",
        email: "chuka@example.com",
        message: "Follow-up message about availability.",
      },
      "198.51.100.41",
      { repository, enquiryRateLimiter },
    );

    await expect(
      submitPublicEnquiry(
        {
          type: "general",
          fullName: "Chuka Eze",
          email: "chuka@example.com",
          message: "Third rapid submission should be rate limited.",
        },
        "198.51.100.41",
        { repository, enquiryRateLimiter },
      ),
    ).rejects.toMatchObject({ status: 429, code: "TOO_MANY_ATTEMPTS" });

    await expect(listEnquiriesAsAdmin(undefined, { repository, authProvider })).rejects.toMatchObject(
      { status: 401 },
    );

    const adminEnquiries = await listEnquiriesAsAdmin("valid-admin-token", {
      repository,
      authProvider,
    });
    expect(adminEnquiries).toHaveLength(2);
  });

  it("selects ConvexContentRepository when Convex env is configured and InMemoryContentRepository otherwise", () => {
    const offlineRepo = getDefaultContentRepository({});
    expect(offlineRepo).toBeInstanceOf(InMemoryContentRepository);

    const onlineRepo = getDefaultContentRepository({
      NEXT_PUBLIC_CONVEX_URL: "https://demo.convex.cloud",
    });
    expect(onlineRepo).toBeInstanceOf(ConvexContentRepository);
  });

  it("passes serverSecret and strips Convex internal metadata fields in ConvexContentRepository", async () => {
    const observedSecrets: string[] = [];
    const storedProjects: Record<string, unknown>[] = [];

    const repo = new ConvexContentRepository({
      getServerSecret: () => "secret-xyz",
      createClient: () => ({
        async query(_ref, args) {
          observedSecrets.push(String(args.serverSecret));
          if ("slug" in args) {
            return storedProjects.find((p) => p.slug === args.slug) ?? null;
          }
          return storedProjects;
        },
        async mutation(_ref, args) {
          observedSecrets.push(String(args.serverSecret));
          const { serverSecret: _, ...doc } = args;
          void _;
          storedProjects.push({ _id: "convex_id_1", _creationTime: 123456, ...doc });
          return doc;
        },
      }),
    });

    await repo.createProject({
      id: "proj-convex-1",
      slug: "convex-test-project",
      title: "Convex Test Project",
      summary: "Verifies secret propagation and metadata stripping.",
      category: "AI Engineering",
      problem: "Problem statement for Convex test.",
      approach: "Approach statement for Convex test.",
      technologies: ["Convex"],
      implementation: "Implementation details.",
      results: "Clean DTOs without internal metadata.",
      screenshots: [],
      featured: true,
      status: "published",
    });

    const fetched = await repo.getProjectBySlug("convex-test-project");
    expect(fetched).not.toBeNull();
    expect(fetched!.id).toBe("proj-convex-1");
    expect("_id" in (fetched as unknown as Record<string, unknown>)).toBe(false);
    expect("_creationTime" in (fetched as unknown as Record<string, unknown>)).toBe(false);
    expect("externalId" in (fetched as unknown as Record<string, unknown>)).toBe(false);
    expect(observedSecrets).toEqual(["secret-xyz", "secret-xyz"]);
  });
});
