import { describe, expect, it } from "vitest";
import { createAdminAuthStub } from "@/server/auth/__tests__/test-auth-stub";
import { LoginRateLimiter } from "@/server/auth/rate-limiter";
import {
  ConvexContentRepository,
  getDefaultContentRepository,
  InMemoryContentRepository,
} from "../content-repository";
import {
  approveCvUploadAsAdmin,
  createInsightAsAdmin,
  createProjectAsAdmin,
  createResourceAsAdmin,
  createSkillAsAdmin,
  createTestimonialAsAdmin,
  deleteEnquiryAsAdmin,
  deleteInsightAsAdmin,
  deleteProjectAsAdmin,
  deleteResourceAsAdmin,
  deleteSkillAsAdmin,
  deleteTestimonialAsAdmin,
  getPublicInsightBySlug,
  getPublicProjectBySlug,
  getPublicSiteProfile,
  listCvUploadsAsAdmin,
  listEnquiriesAsAdmin,
  listInsightsAsAdmin,
  listProjectsAsAdmin,
  listPublicInsights,
  listPublicProjects,
  listPublicResources,
  listPublicSkills,
  listPublicTestimonials,
  listResourcesAsAdmin,
  listSkillsAsAdmin,
  listTestimonialsAsAdmin,
  rejectCvUploadAsAdmin,
  submitPublicEnquiry,
  updateEnquiryStatusAsAdmin,
  updateInsightAsAdmin,
  updateProjectAsAdmin,
  updateResourceAsAdmin,
  updateSiteProfileAsAdmin,
  updateSkillAsAdmin,
  updateTestimonialAsAdmin,
  uploadCvAsAdmin,
} from "../content-service";
import { seedPortfolioContent, upsertAdminCredentials } from "../seed-runner";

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
    expect(resources.length).toBeGreaterThanOrEqual(10);
    expect(resources.some((r) => r.id === "res-hidden")).toBe(false);
    expect(resources.every((r) => r.status === "published")).toBe(true);

    const skills = await listPublicSkills({ repository });
    expect(skills.every((s) => s.isVisible)).toBe(true);

    const testimonials = await listPublicTestimonials({ repository });
    expect(testimonials).toEqual([]);
  });

  it("orders projects, insights, and resources by sortOrder and persists showTestimonialsOnHome", async () => {
    const repository = new InMemoryContentRepository();
    const auth = createAdminAuthStub();

    const projectsBefore = await listPublicProjects({}, { repository });
    const first = projectsBefore[0];
    const second = projectsBefore[1];
    expect(first && second).toBeTruthy();

    await updateProjectAsAdmin("valid-admin-token", second!.id, { sortOrder: 0 }, { repository, authProvider: auth });
    await updateProjectAsAdmin("valid-admin-token", first!.id, { sortOrder: 5 }, { repository, authProvider: auth });

    const projectsAfter = await listPublicProjects({}, { repository });
    expect(projectsAfter[0]?.id).toBe(second!.id);

    const currentProfile = await getPublicSiteProfile({ repository });
    expect(currentProfile.showTestimonialsOnHome).toBe(true);

    await updateSiteProfileAsAdmin(
      "valid-admin-token",
      {
        name: currentProfile.name,
        role: currentProfile.role,
        tagline: currentProfile.tagline,
        availabilityLabel: currentProfile.availabilityLabel,
        location: currentProfile.location,
        mentorshipFeeNgn: currentProfile.mentorshipFeeNgn,
        showTestimonialsOnHome: false,
        aboutStory: currentProfile.aboutStory,
        highlights: currentProfile.highlights,
        socialLinks: currentProfile.socialLinks,
      },
      { repository, authProvider: auth },
    );

    const updatedProfile = await getPublicSiteProfile({ repository });
    expect(updatedProfile.showTestimonialsOnHome).toBe(false);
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

  it("supports admin edit/delete across all entities, enquiry status updates, and Resend email hook", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const notifiedEmails: string[] = [];

    const enquiry = await submitPublicEnquiry(
      {
        type: "organization",
        fullName: "Ngozi Bello",
        email: "ngozi@acme.example",
        organizationName: "Acme Labs",
        message: "Looking for AI workflow automation training for 15 engineers.",
      },
      "198.51.100.77",
      {
        repository,
        enquiryRateLimiter: new LoginRateLimiter({ maxFailures: 5, lockoutMs: 60_000 }),
        sendEmail: async (saved) => {
          notifiedEmails.push(saved.email);
          return { sent: true, id: "email-ok" };
        },
      },
    );
    expect(notifiedEmails).toEqual(["ngozi@acme.example"]);

    const updatedEnquiry = await updateEnquiryStatusAsAdmin(
      "valid-admin-token",
      enquiry.id,
      { status: "contacted" },
      { repository, authProvider },
    );
    expect(updatedEnquiry.status).toBe("contacted");

    await deleteEnquiryAsAdmin("valid-admin-token", enquiry.id, { repository, authProvider });
    await expect(
      updateEnquiryStatusAsAdmin("valid-admin-token", enquiry.id, { status: "completed" }, { repository, authProvider }),
    ).rejects.toMatchObject({ status: 404 });

    const allProjects = await listProjectsAsAdmin("valid-admin-token", { repository, authProvider });
    expect(allProjects.some((p) => p.status === "draft")).toBe(true);

    const firstProject = allProjects[0]!;
    const secondProject = allProjects[1]!;
    await expect(
      updateProjectAsAdmin(
        "valid-admin-token",
        firstProject.id,
        { slug: secondProject.slug },
        { repository, authProvider },
      ),
    ).rejects.toMatchObject({ status: 409, code: "DUPLICATE_SLUG" });

    const renamedProject = await updateProjectAsAdmin(
      "valid-admin-token",
      firstProject.id,
      { title: "Updated Portfolio Case Study" },
      { repository, authProvider },
    );
    expect(renamedProject.title).toBe("Updated Portfolio Case Study");
    expect(renamedProject.status).toBe(firstProject.status);
    await deleteProjectAsAdmin("valid-admin-token", firstProject.id, { repository, authProvider });

    const allInsights = await listInsightsAsAdmin("valid-admin-token", { repository, authProvider });
    const updatedInsight = await updateInsightAsAdmin(
      "valid-admin-token",
      allInsights[0]!.id,
      { status: "archived" },
      { repository, authProvider },
    );
    expect(updatedInsight.status).toBe("archived");
    await deleteInsightAsAdmin("valid-admin-token", allInsights[0]!.id, { repository, authProvider });

    const allResources = await listResourcesAsAdmin("valid-admin-token", { repository, authProvider });
    await updateResourceAsAdmin(
      "valid-admin-token",
      allResources[0]!.id,
      { status: "hidden" },
      { repository, authProvider },
    );
    await deleteResourceAsAdmin("valid-admin-token", allResources[0]!.id, { repository, authProvider });

    const allSkills = await listSkillsAsAdmin("valid-admin-token", { repository, authProvider });
    await updateSkillAsAdmin(
      "valid-admin-token",
      allSkills[0]!.id,
      { isVisible: false },
      { repository, authProvider },
    );
    await deleteSkillAsAdmin("valid-admin-token", allSkills[0]!.id, { repository, authProvider });

    const createdTestimonial = await createTestimonialAsAdmin(
      "valid-admin-token",
      {
        authorName: "Adaeze Okafor",
        role: "Founder",
        organization: "Test Org",
        quote: "Clear architecture and dependable delivery throughout the build.",
        status: "published",
      },
      { repository, authProvider },
    );
    const allTestimonials = await listTestimonialsAsAdmin("valid-admin-token", {
      repository,
      authProvider,
    });
    expect(allTestimonials.some((item) => item.id === createdTestimonial.id)).toBe(true);
    await updateTestimonialAsAdmin(
      "valid-admin-token",
      createdTestimonial.id,
      { status: "hidden" },
      { repository, authProvider },
    );
    await deleteTestimonialAsAdmin("valid-admin-token", createdTestimonial.id, {
      repository,
      authProvider,
    });
  });

  it("handles siteProfile fallback, private CV upload/extraction, approval, and rejection", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();

    const fallbackProfile = await getPublicSiteProfile({ repository });
    expect(fallbackProfile.name).toBe("Augustine Ezekiel");

    const updatedProfile = await updateSiteProfileAsAdmin(
      "valid-admin-token",
      {
        ...fallbackProfile,
        tagline: "Updated tagline for AI engineering & workflow automation.",
      },
      { repository, authProvider },
    );
    expect(updatedProfile.tagline).toContain("Updated tagline");

    const uploaded = await uploadCvAsAdmin(
      "valid-admin-token",
      {
        fileName: "resume.md",
        mimeType: "text/markdown",
        bytes: Buffer.from(
          "Skills\nLangGraph, RAG\nProjects\n- Eval Bench: Built automated LLM evaluation suites.",
          "utf8",
        ),
      },
      { repository, authProvider },
    );
    expect(uploaded.status).toBe("pending");
    expect(uploaded.extractedData?.skills.length).toBeGreaterThan(0);

    const approval = await approveCvUploadAsAdmin(
      "valid-admin-token",
      uploaded.id,
      {
        skills: [{ name: "Custom Eval Harness", category: "ai_engineering" }],
        projectDrafts: [
          {
            slug: "cv-eval-bench",
            title: "CV Eval Bench",
            summary: "Automated evaluation suite extracted from CV.",
            category: "AI Engineering",
            technologies: ["TypeScript"],
          },
        ],
        aboutHighlight: "Led production AI evaluation systems across customer operations.",
      },
      { repository, authProvider },
    );
    expect(approval.upload.status).toBe("approved");
    expect(approval.addedSkills).toBe(1);
    expect(approval.addedProjects).toBe(1);

    const publicProjects = await listPublicProjects({}, { repository });
    expect(publicProjects.some((p) => p.slug === "cv-eval-bench")).toBe(false);

    const secondUpload = await uploadCvAsAdmin(
      "valid-admin-token",
      {
        fileName: "draft-cv.txt",
        mimeType: "text/plain",
        bytes: Buffer.from("Experience\nBuilt AI automation tools for operations.", "utf8"),
      },
      { repository, authProvider },
    );
    await rejectCvUploadAsAdmin("valid-admin-token", secondUpload.id, { repository, authProvider });
    const remainingCvs = await listCvUploadsAsAdmin("valid-admin-token", { repository, authProvider });
    expect(remainingCvs.some((item) => item.id === secondUpload.id)).toBe(false);
  });

  it("uploads private CV bytes to Convex File Storage without leaking storageId, and runs idempotent seed", async () => {
    const cvRows: Record<string, unknown>[] = [];
    const repo = new ConvexContentRepository({
      getServerSecret: () => "secret-xyz",
      fetchImpl: async () =>
        new Response(JSON.stringify({ storageId: "_storage_private_1" }), { status: 200 }),
      createClient: () => ({
        async query() {
          return cvRows;
        },
        async mutation(_ref, args) {
          if (Object.keys(args).length === 1 && "serverSecret" in args) {
            return "https://convex.upload.test/post";
          }
          if ("storageId" in args) {
            const { serverSecret: _, ...doc } = args;
            void _;
            cvRows.push({ _id: "cv_doc_1", _creationTime: 99, ...doc });
            return doc;
          }
          return { deleted: true };
        },
      }),
    });

    await repo.createCvUpload(
      {
        id: "cv-1",
        fileName: "cv.txt",
        mimeType: "text/plain",
        fileSizeBytes: 12,
        status: "pending",
        uploadedAt: "2026-12-05T10:00:00.000Z",
      },
      Buffer.from("hello world!", "utf8"),
    );

    const listed = await repo.listCvUploads();
    expect(listed).toHaveLength(1);
    expect("storageId" in (listed[0] as unknown as Record<string, unknown>)).toBe(false);

    const memRepo = new InMemoryContentRepository();
    const firstSeed = await seedPortfolioContent(memRepo);
    expect(firstSeed.skillsAdded).toBe(0);
    expect(firstSeed.profileSeeded).toBe(true);
    const secondSeed = await seedPortfolioContent(memRepo);
    expect(secondSeed.profileSeeded).toBe(false);

    const adminSeeded = await upsertAdminCredentials("Admin@Example.com", "StrongPassword!1", {
      getServerSecret: () => "secret-xyz",
      createClient: () => ({
        async query() {
          return null;
        },
        async mutation(_ref, args) {
          return { id: "admin-1", email: String(args.email), created: true };
        },
      }),
    });
    expect(adminSeeded.email).toBe("admin@example.com");
  });
});
