import { describe, expect, it, vi } from "vitest";
import type { AuthProvider } from "@/lib/convex";
import { LoginRateLimiter } from "@/server/auth/rate-limiter";
import { InMemoryContentRepository } from "../content-repository";
import {
  createSocialPostAsAdmin,
  createVideoMetricAsAdmin,
  dispatchSocialPostAsAdmin,
  draftSocialPostsAsAdmin,
  getAnalyticsSummaryAsAdmin,
  getIntegrationSettingsAsAdmin,
  listSocialAccountsAsAdmin,
  reextractCvUploadAsAdmin,
  seedStarterContentAsAdmin,
  trackPublicAnalyticsEvent,
  updateIntegrationSettingsAsAdmin,
  updateVideoMetricAsAdmin,
  uploadCvAsAdmin,
  uploadPublicMediaAsAdmin,
  upsertSocialAccountAsAdmin,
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

describe("Studio rework domain services (Groq settings, CV re-extract, media, socials, analytics)", () => {
  it("encrypts Groq API key, masks hint, and re-extracts uploaded CV with Groq AI", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  skills: [{ name: "Groq Inference", category: "ai_engineering" }],
                  experienceHighlights: ["Engineered high-throughput inference pipelines."],
                  educationHighlights: ["B.Sc. Computer Science"],
                  projectDrafts: [],
                  aboutSuggestion: "Applied AI engineer building fast LLM products.",
                }),
              },
            },
          ],
        }),
        { status: 200 },
      ),
    ) as unknown as typeof fetch;

    const deps = {
      repository,
      authProvider,
      secretKey: "test-encryption-secret",
      fetchImpl,
    };

    const initial = await getIntegrationSettingsAsAdmin("valid-admin-token", deps);
    expect(initial.groqConfigured).toBe(false);

    const uploaded = await uploadCvAsAdmin(
      "valid-admin-token",
      {
        fileName: "resume.txt",
        mimeType: "text/plain",
        bytes: Buffer.from(
          "Augustine Ezekiel — Built TypeScript, RAG, and Groq AI pipelines across production apps.",
          "utf8",
        ),
      },
      deps,
    );
    expect(uploaded.extractedData?.extractorEngine).toBe("local");
    expect("rawText" in (uploaded as unknown as Record<string, unknown>)).toBe(false);

    const updatedSettings = await updateIntegrationSettingsAsAdmin(
      "valid-admin-token",
      { groqApiKey: "gsk_live_9999888877776666", groqModel: "llama-3.3-70b-versatile" },
      deps,
    );
    expect(updatedSettings.groqConfigured).toBe(true);
    expect(updatedSettings.groqKeyHint).toBe("gsk_••••6666");
    expect(JSON.stringify(updatedSettings)).not.toContain("gsk_live_9999888877776666");

    const reextracted = await reextractCvUploadAsAdmin("valid-admin-token", uploaded.id, deps);
    expect(reextracted.extractedData?.extractorEngine).toBe("groq");
    expect(reextracted.extractedData?.skills[0]?.name).toBe("Groq Inference");
  });

  it("validates public image uploads and seeds starter content idempotently", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const deps = { repository, authProvider };

    await expect(
      uploadPublicMediaAsAdmin(
        "valid-admin-token",
        { fileName: "bad.png", mimeType: "image/png", bytes: Buffer.from("not-an-image") },
        deps,
      ),
    ).rejects.toMatchObject({ status: 400, code: "INVALID_IMAGE_FILE" });

    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const uploaded = await uploadPublicMediaAsAdmin(
      "valid-admin-token",
      { fileName: "cover.png", mimeType: "image/png", bytes: validPng },
      deps,
    );
    expect(uploaded.url).toContain(".png");

    const seedRes = await seedStarterContentAsAdmin("valid-admin-token", deps);
    expect(seedRes.profileSeeded).toBe(true);
  });

  it("manages social accounts, drafts posts, and dispatches via webhook or manual handoff", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 })) as unknown as typeof fetch;
    const deps = { repository, authProvider, secretKey: "test-secret", fetchImpl };

    const account = await upsertSocialAccountAsAdmin(
      "valid-admin-token",
      {
        platform: "linkedin",
        handle: "augustineezekiel",
        profileUrl: "https://linkedin.com/in/augustine",
        connected: true,
        automationMode: "webhook_bridge",
        webhookUrl: "https://hooks.example.com/linkedin",
      },
      deps,
    );
    expect(account.hasWebhook).toBe(true);
    expect(JSON.stringify(await listSocialAccountsAsAdmin("valid-admin-token", deps))).not.toContain(
      "hooks.example.com",
    );

    const drafts = await draftSocialPostsAsAdmin(
      "valid-admin-token",
      {
        title: "Eval-First AI Systems",
        summary: "How automated evaluation harnesses keep AI products reliable.",
        kind: "insight",
        platforms: ["linkedin", "x"],
      },
      deps,
    );
    expect(drafts.drafts.linkedin).toContain("Eval-First AI Systems");

    const post = await createSocialPostAsAdmin(
      "valid-admin-token",
      {
        platform: "linkedin",
        sourceType: "insight",
        content: drafts.drafts.linkedin,
        status: "draft",
      },
      deps,
    );
    const dispatched = await dispatchSocialPostAsAdmin("valid-admin-token", post.id, deps);
    expect(dispatched.status).toBe("published");

    const manualPost = await createSocialPostAsAdmin(
      "valid-admin-token",
      {
        platform: "x",
        sourceType: "custom",
        content: "Short engineering note for X.",
        status: "draft",
      },
      deps,
    );
    const manualResult = await dispatchSocialPostAsAdmin("valid-admin-token", manualPost.id, deps);
    expect(manualResult.status).toBe("manual_ready");
  });

  it("tracks first-party analytics events and aggregates traffic + manual video metrics", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const analyticsRateLimiter = new LoginRateLimiter({ maxFailures: 20, lockoutMs: 60_000 });
    const deps = { repository, authProvider, analyticsRateLimiter };

    await trackPublicAnalyticsEvent(
      { eventType: "page_view", path: "/", sessionKey: "sess_abc123" },
      "198.51.100.1",
      deps,
    );
    await trackPublicAnalyticsEvent(
      {
        eventType: "project_view",
        path: "/work/ai-operations-triage-engine",
        entitySlug: "ai-operations-triage-engine",
        entityTitle: "AI Operations Triage Engine",
        sessionKey: "sess_abc123",
      },
      "198.51.100.1",
      deps,
    );
    await trackPublicAnalyticsEvent(
      {
        eventType: "resource_click",
        path: "/resources",
        entityTitle: "AI Eval Starter",
        sessionKey: "sess_xyz999",
      },
      "198.51.100.2",
      deps,
    );

    const video = await createVideoMetricAsAdmin(
      "valid-admin-token",
      {
        title: "Practical AI Evals",
        platform: "youtube",
        url: "https://youtube.com/watch?v=123456",
        views: 1500,
        likes: 90,
        comments: 14,
        recordedAt: "2026-12-05",
      },
      deps,
    );
    await updateVideoMetricAsAdmin("valid-admin-token", video.id, { views: 1800 }, deps);

    const summary = await getAnalyticsSummaryAsAdmin("valid-admin-token", deps);
    expect(summary.totalViews).toBe(1);
    expect(summary.uniqueSessions).toBe(2);
    expect(summary.topProjects[0]?.views).toBe(1);
    expect(summary.topResources[0]?.clicks).toBe(1);
    expect(summary.videoSummary.totalViews).toBe(1800);
  });
});
