import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getEnquiriesRoute, POST as postEnquiryRoute } from "@/app/api/enquiries/route";
import { GET as getInsightsRoute, POST as postInsightRoute } from "@/app/api/insights/route";
import { GET as getProjectsRoute, POST as postProjectRoute } from "@/app/api/projects/route";
import { GET as getResourcesRoute, POST as postResourceRoute } from "@/app/api/resources/route";
import { GET as getSkillsRoute, POST as postSkillRoute } from "@/app/api/skills/route";
import {
  GET as getTestimonialsRoute,
  POST as postTestimonialRoute,
} from "@/app/api/testimonials/route";
import type { AuthProvider } from "@/lib/convex";
import { ADMIN_SESSION_COOKIE } from "@/server/auth/cookies";
import { LoginRateLimiter } from "@/server/auth/rate-limiter";
import {
  handleCreateInsight,
  handleCreateProject,
  handleCreateResource,
  handleCreateSkill,
  handleCreateTestimonial,
  handleListEnquiries,
  handleSubmitEnquiry,
} from "@/server/content/api-handlers";
import { InMemoryContentRepository } from "@/server/content/content-repository";

function createAuthProvider(): AuthProvider {
  return {
    async signInWithPassword() {
      return null;
    },
    async getSessionUser(token: string) {
      return token === "admin-ok" ? { id: "a1", email: "augustine@example.com" } : null;
    },
    async signOut() {},
  };
}

describe("content & enquiry HTTP routes", () => {
  it("serves public GET routes with published items only", async () => {
    const projectsRes = await getProjectsRoute(new NextRequest("http://localhost:3000/api/projects"));
    expect(projectsRes.status).toBe(200);
    const projectsJson = (await projectsRes.json()) as { items: Array<{ status: string }> };
    expect(projectsJson.items.length).toBeGreaterThanOrEqual(3);
    expect(projectsJson.items.every((item) => item.status === "published")).toBe(true);

    const insightsRes = await getInsightsRoute(
      new NextRequest("http://localhost:3000/api/insights?type=video"),
    );
    expect(insightsRes.status).toBe(200);
    const insightsJson = (await insightsRes.json()) as { items: Array<{ type: string }> };
    expect(insightsJson.items.every((item) => item.type === "video")).toBe(true);

    const resourcesRes = await getResourcesRoute(
      new NextRequest("http://localhost:3000/api/resources"),
    );
    expect(resourcesRes.status).toBe(200);

    const skillsRes = await getSkillsRoute();
    expect(skillsRes.status).toBe(200);

    const testimonialsRes = await getTestimonialsRoute();
    expect(testimonialsRes.status).toBe(200);
  });

  it("blocks unauthenticated POSTs and GET /api/enquiries with 401", async () => {
    const unauthReq = (url: string) =>
      new NextRequest(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });

    expect((await postProjectRoute(unauthReq("http://localhost:3000/api/projects"))).status).toBe(401);
    expect((await postInsightRoute(unauthReq("http://localhost:3000/api/insights"))).status).toBe(401);
    expect((await postResourceRoute(unauthReq("http://localhost:3000/api/resources"))).status).toBe(401);
    expect((await postSkillRoute(unauthReq("http://localhost:3000/api/skills"))).status).toBe(401);
    expect(
      (await postTestimonialRoute(unauthReq("http://localhost:3000/api/testimonials"))).status,
    ).toBe(401);
    expect(
      (await getEnquiriesRoute(new NextRequest("http://localhost:3000/api/enquiries"))).status,
    ).toBe(401);
  });

  it("allows authenticated admin POSTs and public enquiry submission", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAuthProvider();
    const enquiryRateLimiter = new LoginRateLimiter({ maxFailures: 5, lockoutMs: 60_000 });
    const deps = { repository, authProvider, enquiryRateLimiter };

    const adminHeaders = {
      "content-type": "application/json",
      cookie: `${ADMIN_SESSION_COOKIE}=admin-ok`,
    };

    const projRes = await handleCreateProject(
      new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          slug: "api-created-project",
          title: "API Created Project",
          summary: "Created via authenticated POST handler.",
          category: "AI Engineering",
          problem: "Problem statement for API created project.",
          approach: "Approach statement for API created project.",
          technologies: ["TypeScript"],
          implementation: "Implementation details for API created project.",
          results: "Measurable improvement across operations.",
          status: "published",
        }),
      }),
      deps,
    );
    expect(projRes.status).toBe(201);

    const insRes = await handleCreateInsight(
      new NextRequest("http://localhost:3000/api/insights", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          slug: "api-created-insight",
          type: "short_post",
          title: "Short Engineering Note",
          summary: "Summary for short engineering note.",
          body: "Detailed short post body content.",
          status: "published",
        }),
      }),
      deps,
    );
    expect(insRes.status).toBe(201);

    const resRes = await handleCreateResource(
      new NextRequest("http://localhost:3000/api/resources", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          title: "New Starter Tool",
          description: "Helpful open-source AI utility.",
          category: "AI Engineering",
          type: "tool",
          accessUrl: "https://example.com/tool",
          status: "published",
        }),
      }),
      deps,
    );
    expect(resRes.status).toBe(201);

    const skRes = await handleCreateSkill(
      new NextRequest("http://localhost:3000/api/skills", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({ name: "LangGraph", category: "ai_engineering", sortOrder: 20 }),
      }),
      deps,
    );
    expect(skRes.status).toBe(201);

    const testRes = await handleCreateTestimonial(
      new NextRequest("http://localhost:3000/api/testimonials", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          authorName: "Sola Ade",
          role: "Founder",
          organization: "Northstar AI",
          quote: "Augustine ships dependable software without unnecessary complexity.",
          status: "published",
        }),
      }),
      deps,
    );
    expect(testRes.status).toBe(201);

    const enqRes = await handleSubmitEnquiry(
      new NextRequest("http://localhost:3000/api/enquiries", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.77",
        },
        body: JSON.stringify({
          type: "mentorship",
          fullName: "Ibrahim Musa",
          email: "ibrahim@example.com",
          message: "Interested in 1-on-1 AI engineering mentorship.",
        }),
      }),
      deps,
    );
    expect(enqRes.status).toBe(201);

    const listEnqRes = await handleListEnquiries(
      new NextRequest("http://localhost:3000/api/enquiries", {
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=admin-ok` },
      }),
      deps,
    );
    expect(listEnqRes.status).toBe(200);
    const listEnqJson = (await listEnqRes.json()) as { items: unknown[] };
    expect(listEnqJson.items).toHaveLength(1);

    const badJsonEnquiry = await postEnquiryRoute(
      new NextRequest("http://localhost:3000/api/enquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not-json",
      }),
    );
    expect(badJsonEnquiry.status).toBe(400);
  });
});
