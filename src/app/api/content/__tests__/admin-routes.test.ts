import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import type { AuthProvider } from "@/lib/convex";
import { proxy } from "@/proxy";
import { ADMIN_SESSION_COOKIE } from "@/server/auth/cookies";
import { createAdminAuthStub } from "@/server/auth/__tests__/test-auth-stub";
import {
  handleAdminApproveCv,
  handleAdminDeleteCv,
  handleAdminDeleteEnquiry,
  handleAdminDeleteInsight,
  handleAdminDeleteProject,
  handleAdminDeleteResource,
  handleAdminDeleteSkill,
  handleAdminDeleteTestimonial,
  handleAdminGetSiteProfile,
  handleAdminListCvUploads,
  handleAdminListOverview,
  handleAdminUpdateEnquiry,
  handleAdminUpdateInsight,
  handleAdminUpdateProject,
  handleAdminUpdateResource,
  handleAdminUpdateSiteProfile,
  handleAdminUpdateSkill,
  handleAdminUpdateTestimonial,
  handleAdminUploadCv,
} from "@/server/content/api-handlers";
import { InMemoryContentRepository } from "@/server/content/content-repository";
import { GET as overviewGet } from "@/app/api/admin/overview/route";
import { DELETE as projectDelete, PATCH as projectPatch } from "@/app/api/admin/projects/[id]/route";
import { DELETE as insightDelete, PATCH as insightPatch } from "@/app/api/admin/insights/[id]/route";
import { DELETE as resourceDelete, PATCH as resourcePatch } from "@/app/api/admin/resources/[id]/route";
import { DELETE as skillDelete, PATCH as skillPatch } from "@/app/api/admin/skills/[id]/route";
import { DELETE as testimonialDelete, PATCH as testimonialPatch } from "@/app/api/admin/testimonials/[id]/route";
import { DELETE as enquiryDelete, PATCH as enquiryPatch } from "@/app/api/admin/enquiries/[id]/route";
import { GET as profileGet, PUT as profilePut } from "@/app/api/admin/site-profile/route";
import { GET as cvGet, POST as cvPost } from "@/app/api/admin/cv-uploads/route";
import { DELETE as cvDelete } from "@/app/api/admin/cv-uploads/[id]/route";
import { POST as cvApprovePost } from "@/app/api/admin/cv-uploads/[id]/approve/route";

function makeAdminRequest(path: string, method = "GET", body?: unknown): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers: {
      cookie: `${ADMIN_SESSION_COOKIE}=valid-admin-token`,
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("proxy.ts and /api/admin/** route boundaries", () => {
  it("routes unauthenticated /dashboard to /admin/login while allowing /admin/login through", () => {
    const loginReq = new NextRequest("http://localhost:3000/admin/login");
    const loginRes = proxy(loginReq);
    expect(loginRes.status).toBe(200);

    const dashUnauthReq = new NextRequest("http://localhost:3000/dashboard");
    const dashUnauthRes = proxy(dashUnauthReq);
    expect(dashUnauthRes.status).toBe(307);
    expect(dashUnauthRes.headers.get("location")).toContain("/admin/login?next=%2Fdashboard");

    const dashAuthReq = new NextRequest("http://localhost:3000/dashboard", {
      headers: { cookie: `${ADMIN_SESSION_COOKIE}=valid-token` },
    });
    const dashAuthRes = proxy(dashAuthReq);
    expect(dashAuthRes.status).toBe(200);
  });

  it("rejects unauthenticated requests across all /api/admin/** Next.js route wrappers", async () => {
    const context = { params: Promise.resolve({ id: "missing-id" }) };
    const unauthReq = (path: string, method = "GET") =>
      new NextRequest(`http://localhost:3000${path}`, { method });

    const responses = await Promise.all([
      overviewGet(unauthReq("/api/admin/overview")),
      projectPatch(unauthReq("/api/admin/projects/1", "PATCH"), context),
      projectDelete(unauthReq("/api/admin/projects/1", "DELETE"), context),
      insightPatch(unauthReq("/api/admin/insights/1", "PATCH"), context),
      insightDelete(unauthReq("/api/admin/insights/1", "DELETE"), context),
      resourcePatch(unauthReq("/api/admin/resources/1", "PATCH"), context),
      resourceDelete(unauthReq("/api/admin/resources/1", "DELETE"), context),
      skillPatch(unauthReq("/api/admin/skills/1", "PATCH"), context),
      skillDelete(unauthReq("/api/admin/skills/1", "DELETE"), context),
      testimonialPatch(unauthReq("/api/admin/testimonials/1", "PATCH"), context),
      testimonialDelete(unauthReq("/api/admin/testimonials/1", "DELETE"), context),
      enquiryPatch(unauthReq("/api/admin/enquiries/1", "PATCH"), context),
      enquiryDelete(unauthReq("/api/admin/enquiries/1", "DELETE"), context),
      profileGet(unauthReq("/api/admin/site-profile")),
      profilePut(unauthReq("/api/admin/site-profile", "PUT")),
      cvGet(unauthReq("/api/admin/cv-uploads")),
      cvPost(unauthReq("/api/admin/cv-uploads", "POST")),
      cvDelete(unauthReq("/api/admin/cv-uploads/1", "DELETE"), context),
      cvApprovePost(unauthReq("/api/admin/cv-uploads/1/approve", "POST"), context),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it("handles full admin overview, CRUD updates/deletes, siteProfile, and private CV workflow", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const deps = { repository, authProvider };

    const overviewRes = await handleAdminListOverview(makeAdminRequest("/api/admin/overview"), deps);
    expect(overviewRes.status).toBe(200);
    const overview = (await overviewRes.json()) as {
      projects: Array<{ id: string }>;
      insights: Array<{ id: string }>;
      resources: Array<{ id: string }>;
      skills: Array<{ id: string }>;
      testimonials: Array<{ id: string }>;
      enquiries: Array<{ id: string }>;
    };

    const pPatch = await handleAdminUpdateProject(
      makeAdminRequest(`/api/admin/projects/${overview.projects[0]!.id}`, "PATCH", {
        featured: false,
      }),
      overview.projects[0]!.id,
      deps,
    );
    expect(pPatch.status).toBe(200);
    expect(
      (
        await handleAdminDeleteProject(
          makeAdminRequest(`/api/admin/projects/${overview.projects[0]!.id}`, "DELETE"),
          overview.projects[0]!.id,
          deps,
        )
      ).status,
    ).toBe(200);

    expect(
      (
        await handleAdminUpdateInsight(
          makeAdminRequest(`/api/admin/insights/${overview.insights[0]!.id}`, "PATCH", {
            status: "published",
          }),
          overview.insights[0]!.id,
          deps,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await handleAdminDeleteInsight(
          makeAdminRequest(`/api/admin/insights/${overview.insights[0]!.id}`, "DELETE"),
          overview.insights[0]!.id,
          deps,
        )
      ).status,
    ).toBe(200);

    expect(
      (
        await handleAdminUpdateResource(
          makeAdminRequest(`/api/admin/resources/${overview.resources[0]!.id}`, "PATCH", {
            status: "hidden",
          }),
          overview.resources[0]!.id,
          deps,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await handleAdminDeleteResource(
          makeAdminRequest(`/api/admin/resources/${overview.resources[0]!.id}`, "DELETE"),
          overview.resources[0]!.id,
          deps,
        )
      ).status,
    ).toBe(200);

    expect(
      (
        await handleAdminUpdateSkill(
          makeAdminRequest(`/api/admin/skills/${overview.skills[0]!.id}`, "PATCH", {
            isVisible: false,
          }),
          overview.skills[0]!.id,
          deps,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await handleAdminDeleteSkill(
          makeAdminRequest(`/api/admin/skills/${overview.skills[0]!.id}`, "DELETE"),
          overview.skills[0]!.id,
          deps,
        )
      ).status,
    ).toBe(200);

    const testimonial = await repository.createTestimonial({
      id: "test-route-1",
      authorName: "Adaeze Okafor",
      role: "Founder",
      organization: "Test Org",
      quote: "Clear architecture and dependable delivery throughout the build.",
      status: "published",
    });

    expect(
      (
        await handleAdminUpdateTestimonial(
          makeAdminRequest(`/api/admin/testimonials/${testimonial.id}`, "PATCH", {
            status: "hidden",
          }),
          testimonial.id,
          deps,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await handleAdminDeleteTestimonial(
          makeAdminRequest(`/api/admin/testimonials/${testimonial.id}`, "DELETE"),
          testimonial.id,
          deps,
        )
      ).status,
    ).toBe(200);

    const enquiry = await repository.createEnquiry({
      id: "enq-route-1",
      type: "mentorship",
      fullName: "Tunde Bakare",
      email: "tunde@example.com",
      message: "Excited to join personal mentorship.",
      status: "new",
      createdAt: "2026-12-05T10:00:00.000Z",
    });

    expect(
      (
        await handleAdminUpdateEnquiry(
          makeAdminRequest(`/api/admin/enquiries/${enquiry.id}`, "PATCH", {
            status: "completed",
          }),
          enquiry.id,
          deps,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await handleAdminDeleteEnquiry(
          makeAdminRequest(`/api/admin/enquiries/${enquiry.id}`, "DELETE"),
          enquiry.id,
          deps,
        )
      ).status,
    ).toBe(200);

    const profileRes = await handleAdminGetSiteProfile(
      makeAdminRequest("/api/admin/site-profile"),
      deps,
    );
    expect(profileRes.status).toBe(200);
    const { profile } = (await profileRes.json()) as { profile: Record<string, unknown> };
    const putProfileRes = await handleAdminUpdateSiteProfile(
      makeAdminRequest("/api/admin/site-profile", "PUT", {
        ...profile,
        tagline: "Updated tagline via admin API handler.",
      }),
      deps,
    );
    expect(putProfileRes.status).toBe(200);

    const formData = new FormData();
    formData.set(
      "file",
      new File(["Skills\nTypeScript, Next.js, LangGraph\n"], "augustine-cv.txt", {
        type: "text/plain",
      }),
    );
    const uploadReq = new NextRequest("http://localhost:3000/api/admin/cv-uploads", {
      method: "POST",
      headers: { cookie: `${ADMIN_SESSION_COOKIE}=valid-admin-token` },
      body: formData,
    });
    const uploadRes = await handleAdminUploadCv(uploadReq, deps);
    expect(uploadRes.status).toBe(201);
    const { item: uploadedCv } = (await uploadRes.json()) as { item: { id: string } };

    const listCvRes = await handleAdminListCvUploads(
      makeAdminRequest("/api/admin/cv-uploads"),
      deps,
    );
    expect(listCvRes.status).toBe(200);

    const approveRes = await handleAdminApproveCv(
      makeAdminRequest(`/api/admin/cv-uploads/${uploadedCv.id}/approve`, "POST", {
        skills: [{ name: "Evaluations & Guardrails", category: "ai_engineering" }],
        projectDrafts: [],
      }),
      uploadedCv.id,
      deps,
    );
    expect(approveRes.status).toBe(200);

    const deleteCvRes = await handleAdminDeleteCv(
      makeAdminRequest(`/api/admin/cv-uploads/${uploadedCv.id}`, "DELETE"),
      uploadedCv.id,
      deps,
    );
    expect(deleteCvRes.status).toBe(200);
  });

  it("validates session once on overview and rejects oversized uploads before reading bytes", async () => {
    let sessionChecks = 0;
    const countingAuth: AuthProvider = {
      async signInWithPassword() {
        return null;
      },
      async getSessionUser(token: string) {
        sessionChecks += 1;
        return token === "valid-admin-token"
          ? { id: "admin-1", email: "augustine@example.com" }
          : null;
      },
      async signOut() {},
    };
    const overviewRes = await handleAdminListOverview(
      makeAdminRequest("/api/admin/overview"),
      { repository: new InMemoryContentRepository(), authProvider: countingAuth },
    );
    expect(overviewRes.status).toBe(200);
    expect(sessionChecks).toBe(1);

    let bufferReadCalled = false;
    const oversizedFakeFile = new File(["tiny"], "huge.pdf", { type: "application/pdf" });
    Object.defineProperty(oversizedFakeFile, "size", { value: 10 * 1024 * 1024 });
    oversizedFakeFile.arrayBuffer = async () => {
      bufferReadCalled = true;
      return new ArrayBuffer(0);
    };

    const formReq = {
      cookies: {
        get: (name: string) =>
          name === ADMIN_SESSION_COOKIE ? { value: "valid-admin-token" } : undefined,
      },
      formData: async () => ({
        get: (field: string) => (field === "file" ? oversizedFakeFile : null),
      }),
    } as unknown as NextRequest;

    const oversizedRes = await handleAdminUploadCv(formReq, {
      repository: new InMemoryContentRepository(),
      authProvider: countingAuth,
    });
    expect(oversizedRes.status).toBe(400);
    expect(bufferReadCalled).toBe(false);
  });
});
