import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import type { AuthProvider } from "@/lib/convex";
import { ADMIN_SESSION_COOKIE } from "@/server/auth/cookies";
import {
  handleAdminCreateSocialPost,
  handleAdminCreateVideoMetric,
  handleAdminDeleteSocialAccount,
  handleAdminDeleteSocialPost,
  handleAdminDeleteVideoMetric,
  handleAdminDispatchSocialPost,
  handleAdminDraftSocialPosts,
  handleAdminGetAnalytics,
  handleAdminGetSettings,
  handleAdminListOverview,
  handleAdminListSocialAccounts,
  handleAdminListSocialPosts,
  handleAdminReextractCv,
  handleAdminSeedStarter,
  handleAdminTranscribeAudio,
  handleAdminUpdateSettings,
  handleAdminUpdateSocialPost,
  handleAdminUpdateVideoMetric,
  handleAdminUploadMedia,
  handleAdminUpsertSocialAccount,
  handleTrackAnalyticsEvent,
} from "@/server/content/api-handlers";
import { InMemoryContentRepository } from "@/server/content/content-repository";
import { LoginRateLimiter } from "@/server/auth/rate-limiter";
import { POST as trackPost } from "@/app/api/analytics/track/route";
import { POST as mediaPost } from "@/app/api/admin/media/route";
import { POST as seedPost } from "@/app/api/admin/seed/route";
import { GET as settingsGet, PUT as settingsPut } from "@/app/api/admin/settings/route";
import { POST as reextractPost } from "@/app/api/admin/cv-uploads/[id]/reextract/route";
import { GET as socialAccGet, PUT as socialAccPut } from "@/app/api/admin/social-accounts/route";
import { DELETE as socialAccDelete } from "@/app/api/admin/social-accounts/[id]/route";
import { GET as socialPostsGet, POST as socialPostsPost } from "@/app/api/admin/social-posts/route";
import { POST as socialDraftPost } from "@/app/api/admin/social-posts/draft/route";
import { DELETE as socialPostDelete, PATCH as socialPostPatch } from "@/app/api/admin/social-posts/[id]/route";
import { POST as socialPostDispatch } from "@/app/api/admin/social-posts/[id]/dispatch/route";
import { GET as analyticsGet } from "@/app/api/admin/analytics/route";
import { POST as videoPost } from "@/app/api/admin/video-metrics/route";
import { DELETE as videoDelete, PATCH as videoPatch } from "@/app/api/admin/video-metrics/[id]/route";
import { POST as transcribePost } from "@/app/api/admin/transcribe/route";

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

describe("Studio rework API routes (auth boundaries & handlers)", () => {
  it("enforces strict 401 on all unauthenticated studio /api/admin/** route wrappers", async () => {
    const context = { params: Promise.resolve({ id: "missing-id" }) };
    const req = (path: string, method = "GET") =>
      new NextRequest(`http://localhost:3000${path}`, { method });

    const responses = await Promise.all([
      mediaPost(req("/api/admin/media", "POST")),
      seedPost(req("/api/admin/seed", "POST")),
      settingsGet(req("/api/admin/settings")),
      settingsPut(req("/api/admin/settings", "PUT")),
      reextractPost(req("/api/admin/cv-uploads/1/reextract", "POST"), context),
      socialAccGet(req("/api/admin/social-accounts")),
      socialAccPut(req("/api/admin/social-accounts", "PUT")),
      socialAccDelete(req("/api/admin/social-accounts/1", "DELETE"), context),
      socialPostsGet(req("/api/admin/social-posts")),
      socialPostsPost(req("/api/admin/social-posts", "POST")),
      socialDraftPost(req("/api/admin/social-posts/draft", "POST")),
      socialPostPatch(req("/api/admin/social-posts/1", "PATCH"), context),
      socialPostDelete(req("/api/admin/social-posts/1", "DELETE"), context),
      socialPostDispatch(req("/api/admin/social-posts/1/dispatch", "POST"), context),
      analyticsGet(req("/api/admin/analytics")),
      videoPost(req("/api/admin/video-metrics", "POST")),
      videoPatch(req("/api/admin/video-metrics/1", "PATCH"), context),
      videoDelete(req("/api/admin/video-metrics/1", "DELETE"), context),
      transcribePost(req("/api/admin/transcribe", "POST")),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }

    const badTrack = await trackPost(
      new NextRequest("http://localhost:3000/api/analytics/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path: "no-leading-slash" }),
      }),
    );
    expect(badTrack.status).toBe(400);
  });

  it("handles media upload, starter seed, settings, CV reextract, socials, analytics & video metrics", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify({ error: "offline test stub" }), { status: 401 });
    const deps = { repository, authProvider, secretKey: "test-secret", fetchImpl };

    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const mediaForm = new FormData();
    mediaForm.set("file", new File([pngBytes], "cover.png", { type: "image/png" }));
    const mediaRes = await handleAdminUploadMedia(
      new NextRequest("http://localhost:3000/api/admin/media", {
        method: "POST",
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=valid-admin-token` },
        body: mediaForm,
      }),
      deps,
    );
    expect(mediaRes.status).toBe(201);

    const seedRes = await handleAdminSeedStarter(
      makeAdminRequest("/api/admin/seed", "POST"),
      deps,
    );
    expect(seedRes.status).toBe(200);

    expect((await handleAdminGetSettings(makeAdminRequest("/api/admin/settings"), deps)).status).toBe(
      200,
    );
    const putSettings = await handleAdminUpdateSettings(
      makeAdminRequest("/api/admin/settings", "PUT", {
        groqApiKey: "gsk_test_1234567890",
        groqModel: "llama-3.3-70b-versatile",
      }),
      deps,
    );
    expect(putSettings.status).toBe(200);

    const missingReextract = await handleAdminReextractCv(
      makeAdminRequest("/api/admin/cv-uploads/missing/reextract", "POST"),
      "missing",
      deps,
    );
    expect(missingReextract.status).toBe(404);

    const accPut = await handleAdminUpsertSocialAccount(
      makeAdminRequest("/api/admin/social-accounts", "PUT", {
        platform: "x",
        handle: "@augustine",
        profileUrl: "https://x.com/augustine",
        connected: true,
        automationMode: "manual_handoff",
      }),
      deps,
    );
    expect(accPut.status).toBe(200);
    const { item: acc } = (await accPut.json()) as { item: { id: string } };
    expect(
      (await handleAdminListSocialAccounts(makeAdminRequest("/api/admin/social-accounts"), deps))
        .status,
    ).toBe(200);

    const draftRes = await handleAdminDraftSocialPosts(
      makeAdminRequest("/api/admin/social-posts/draft", "POST", {
        title: "Case Study",
        summary: "Detailed walkthrough of practical AI triage.",
        kind: "project",
        platforms: ["x"],
      }),
      deps,
    );
    expect(draftRes.status).toBe(200);

    const postCreate = await handleAdminCreateSocialPost(
      makeAdminRequest("/api/admin/social-posts", "POST", {
        platform: "x",
        sourceType: "project",
        content: "New case study live now.",
        status: "draft",
      }),
      deps,
    );
    expect(postCreate.status).toBe(201);
    const { item: post } = (await postCreate.json()) as { item: { id: string } };
    expect(
      (await handleAdminListSocialPosts(makeAdminRequest("/api/admin/social-posts"), deps)).status,
    ).toBe(200);
    expect(
      (
        await handleAdminUpdateSocialPost(
          makeAdminRequest(`/api/admin/social-posts/${post.id}`, "PATCH", {
            content: "Updated social copy.",
          }),
          post.id,
          deps,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await handleAdminDispatchSocialPost(
          makeAdminRequest(`/api/admin/social-posts/${post.id}/dispatch`, "POST"),
          post.id,
          deps,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await handleAdminDeleteSocialPost(
          makeAdminRequest(`/api/admin/social-posts/${post.id}`, "DELETE"),
          post.id,
          deps,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await handleAdminDeleteSocialAccount(
          makeAdminRequest(`/api/admin/social-accounts/${acc.id}`, "DELETE"),
          acc.id,
          deps,
        )
      ).status,
    ).toBe(200);

    const adminTrackRes = await handleTrackAnalyticsEvent(
      makeAdminRequest("/api/analytics/track", "POST", {
        eventType: "page_view",
        path: "/work",
        sessionKey: "sess_admin_ignored",
      }),
      deps,
    );
    expect(adminTrackRes.status).toBe(200);
    expect(await adminTrackRes.json()).toEqual({ tracked: false, ignored: "admin" });

    const trackRes = await handleTrackAnalyticsEvent(
      new NextRequest("http://localhost:3000/api/analytics/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          eventType: "page_view",
          path: "/work",
          sessionKey: "sess_route_test",
        }),
      }),
      deps,
    );
    expect(trackRes.status).toBe(201);

    const vmCreate = await handleAdminCreateVideoMetric(
      makeAdminRequest("/api/admin/video-metrics", "POST", {
        title: "Eval Demo",
        platform: "youtube",
        url: "https://youtube.com/watch?v=123",
        views: 420,
        likes: 25,
        comments: 4,
        recordedAt: "2026-12-05",
      }),
      deps,
    );
    expect(vmCreate.status).toBe(201);
    const { item: vm } = (await vmCreate.json()) as { item: { id: string } };
    expect(
      (
        await handleAdminUpdateVideoMetric(
          makeAdminRequest(`/api/admin/video-metrics/${vm.id}`, "PATCH", { views: 500 }),
          vm.id,
          deps,
        )
      ).status,
    ).toBe(200);
    expect(
      (await handleAdminGetAnalytics(makeAdminRequest("/api/admin/analytics"), deps)).status,
    ).toBe(200);
    expect(
      (
        await handleAdminDeleteVideoMetric(
          makeAdminRequest(`/api/admin/video-metrics/${vm.id}`, "DELETE"),
          vm.id,
          deps,
        )
      ).status,
    ).toBe(200);
  });

  it("handles enriched overview bundle and authenticated Deepgram audio transcription route", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const deps = {
      repository,
      authProvider,
      secretKey: "route-test-secret",
    };

    const overviewRes = await handleAdminListOverview(
      makeAdminRequest("/api/admin/overview"),
      deps,
    );
    expect(overviewRes.status).toBe(200);
    const overviewJson = (await overviewRes.json()) as {
      analytics?: unknown;
      socialPosts?: unknown[];
      integrationStatus?: unknown;
    };
    expect(overviewJson.analytics).toBeDefined();
    expect(Array.isArray(overviewJson.socialPosts)).toBe(true);
    expect(overviewJson.integrationStatus).toBeDefined();

    await handleAdminUpdateSettings(
      makeAdminRequest("/api/admin/settings", "PUT", {
        deepgramApiKey: "dg_route_test_1234",
        groqModel: "llama-3.3-70b-versatile",
      }),
      deps,
    );

    const fd = new FormData();
    fd.append("audio", new File([new Uint8Array([1, 2, 3, 4])], "clip.webm", { type: "audio/webm" }));
    const transcribeRes = await handleAdminTranscribeAudio(
      new NextRequest("http://localhost:3000/api/admin/transcribe", {
        method: "POST",
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=valid-admin-token` },
        body: fd,
      }),
      {
        ...deps,
        fetchImpl: async () =>
          new Response(
            JSON.stringify({
              results: {
                channels: [{ alternatives: [{ transcript: "Route audio ok.", confidence: 0.99 }] }],
              },
            }),
            { status: 200 },
          ),
      },
    );
    expect(transcribeRes.status).toBe(200);
    expect((await transcribeRes.json()) as { transcript: string }).toMatchObject({
      transcript: "Route audio ok.",
    });
  });

  it("rate-limits /api/analytics/track before inspecting forged admin cookies", async () => {
    let sessionLookups = 0;
    const authProvider: AuthProvider = {
      async signInWithPassword() {
        return null;
      },
      async getSessionUser() {
        sessionLookups += 1;
        return null;
      },
      async signOut() {},
    };
    const analyticsRateLimiter = new LoginRateLimiter({ maxFailures: 1, lockoutMs: 60_000 });
    const makeForgedTrackReq = () =>
      new NextRequest("http://localhost:3000/api/analytics/track", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.88",
          cookie: `${ADMIN_SESSION_COOKIE}=forged-cookie-flood`,
        },
        body: JSON.stringify({ eventType: "page_view", path: "/work", sessionKey: "sess_flood" }),
      });

    const first = await handleTrackAnalyticsEvent(makeForgedTrackReq(), {
      repository: new InMemoryContentRepository(),
      authProvider,
      analyticsRateLimiter,
    });
    expect(first.status).toBe(201);
    expect(sessionLookups).toBe(1);

    const second = await handleTrackAnalyticsEvent(makeForgedTrackReq(), {
      repository: new InMemoryContentRepository(),
      authProvider,
      analyticsRateLimiter,
    });
    expect(second.status).toBe(429);
    expect(sessionLookups).toBe(1);
  });
});
