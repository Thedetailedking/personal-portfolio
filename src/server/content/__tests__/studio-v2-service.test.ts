import { describe, expect, it, vi } from "vitest";
import type { AuthProvider } from "@/lib/convex";
import { encryptSecret } from "@/lib/secret-box";
import { InMemoryContentRepository } from "../content-repository";
import {
  approveCvUploadAsAdmin,
  createSkillAsAdmin,
  createSocialPostAsAdmin,
  dispatchSocialPostAsAdmin,
  getAnalyticsSummaryAsAdmin,
  getIntegrationSettingsAsAdmin,
  getPublicSiteProfile,
  listPublicSkills,
  resolveEncryptionSecret,
  trackPublicAnalyticsEvent,
  transcribeAudioAsAdmin,
  updateIntegrationSettingsAsAdmin,
  updateSiteProfileAsAdmin,
  uploadCvAsAdmin,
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

describe("Studio v2 domain services (Deepgram voice, custom skills, enriched analytics)", () => {
  it("encrypts Deepgram API key independently of Groq key and transcribes voice audio cleanly", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({
          results: {
            channels: [
              {
                alternatives: [{ transcript: "Draft note on RAG caching.", confidence: 0.96 }],
              },
            ],
          },
        }),
        { status: 200 },
      ),
    ) as unknown as typeof fetch;

    const deps = {
      repository,
      authProvider,
      secretKey: "test-secret-v2",
      fetchImpl,
    };

    await expect(
      transcribeAudioAsAdmin(
        "valid-admin-token",
        { bytes: new Uint8Array([1, 2, 3]), mimeType: "audio/webm" },
        deps,
      ),
    ).rejects.toThrowError(/Deepgram API key is not configured/i);

    await updateIntegrationSettingsAsAdmin(
      "valid-admin-token",
      { groqApiKey: "gsk_first_key_1234", groqModel: "llama-3.3-70b-versatile" },
      deps,
    );

    const saved = await updateIntegrationSettingsAsAdmin(
      "valid-admin-token",
      { deepgramApiKey: "dg_live_secret_5678", groqModel: "llama-3.3-70b-versatile" },
      deps,
    );

    expect(saved.groqConfigured).toBe(true);
    expect(saved.groqKeyHint).toBe("gsk_••••1234");
    expect(saved.deepgramConfigured).toBe(true);
    expect(saved.deepgramKeyHint).toBe("dg_l••••5678");
    expect(JSON.stringify(saved)).not.toContain("dg_live_secret_5678");

    const transcription = await transcribeAudioAsAdmin(
      "valid-admin-token",
      { bytes: new Uint8Array([4, 5, 6, 7]), mimeType: "audio/webm" },
      deps,
    );
    expect(transcription).toEqual({
      transcript: "Draft note on RAG caching.",
      confidence: 0.96,
      model: "nova-3",
      engine: "deepgram",
    });

    const cleared = await updateIntegrationSettingsAsAdmin(
      "valid-admin-token",
      { clearDeepgramKey: true, groqModel: "llama-3.3-70b-versatile" },
      deps,
    );
    expect(cleared.deepgramConfigured).toBe(false);
    expect(cleared.groqConfigured).toBe(true);

    const current = await getIntegrationSettingsAsAdmin("valid-admin-token", deps);
    expect(current.deepgramKeyHint).toBeUndefined();
  });

  it("supports custom skill categories end-to-end and normalizes/enriches analytics routes", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    let currentTime = new Date("2026-12-05T12:00:00.000Z");
    const deps = {
      repository,
      authProvider,
      now: () => currentTime,
    };

    const customSkill = await createSkillAsAdmin(
      "valid-admin-token",
      { name: "Promptfoo Evals", category: "LLM Evaluation", sortOrder: 1, isVisible: true },
      deps,
    );
    expect(customSkill.category).toBe("LLM Evaluation");

    const publicSkills = await listPublicSkills(deps);
    expect(publicSkills.some((s) => s.name === "Promptfoo Evals" && s.category === "LLM Evaluation")).toBe(true);

    await trackPublicAnalyticsEvent(
      { eventType: "page_view", path: "/", sessionKey: "sess-a" },
      "10.0.0.1",
      deps,
    );
    await trackPublicAnalyticsEvent(
      { eventType: "page_view", path: "/work/?ref=nav", sessionKey: "sess-a" },
      "10.0.0.2",
      deps,
    );
    await trackPublicAnalyticsEvent(
      { eventType: "page_view", path: "/work", sessionKey: "sess-b" },
      "10.0.0.3",
      deps,
    );

    currentTime = new Date("2026-12-05T13:00:00.000Z");
    const summary = await getAnalyticsSummaryAsAdmin("valid-admin-token", deps);
    expect(summary.dailyTrend30Days).toHaveLength(30);
    expect(summary.dailyTrend).toHaveLength(7);
    expect(summary.topPages).toEqual([
      { path: "/work", label: "Work Case Studies", views: 2 },
      { path: "/", label: "Home Page", views: 1 },
    ]);
    expect(summary.pagesPerSession).toBe(1.5);
  });

  it("imports CV experience and education highlights directly into SiteProfile on approval", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const deps = { repository, authProvider };

    const uploaded = await uploadCvAsAdmin(
      "valid-admin-token",
      {
        fileName: "resume.txt",
        mimeType: "text/plain",
        bytes: new TextEncoder().encode("Senior AI Engineer — Built production eval pipelines."),
      },
      deps,
    );

    await approveCvUploadAsAdmin(
      "valid-admin-token",
      uploaded.id,
      {
        skills: [{ name: "Evals", category: "LLM Evaluation" }],
        projectDrafts: [],
        experienceHighlights: [
          "Lead AI Systems Engineer — Shipped real-time triage platform.",
          "A — Short role prefix fallback test",
          "abc",
        ],
        educationHighlights: ["B.Sc. Computer Engineering — First Class Honours"],
      },
      deps,
    );

    const profile = await getPublicSiteProfile(deps);
    expect(profile.experienceEntries?.some((e) => e.role.includes("Lead AI Systems Engineer"))).toBe(
      true,
    );
    expect(profile.experienceEntries?.some((e) => e.summary === "abc")).toBe(false);
    expect(
      profile.educationEntries?.some((e) => e.credential.includes("B.Sc. Computer Engineering")),
    ).toBe(true);

    const resaved = await updateSiteProfileAsAdmin("valid-admin-token", profile, deps);
    expect(resaved.experienceEntries?.length).toBeGreaterThanOrEqual(4);
  });

  it("blocks unsafe stored webhook URLs, enforces redirect:error + timeout, and fails closed in production without CONVEX_SERVER_SECRET", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 })) as unknown as typeof fetch;

    await repository.upsertSocialAccount({
      id: "soc-acc-linkedin",
      platform: "linkedin",
      handle: "@augustine",
      profileUrl: "https://linkedin.com/in/augustine",
      connected: true,
      automationMode: "webhook_bridge",
      webhookUrlEncrypted: encryptSecret("http://169.254.169.254/latest/meta-data", "secret-key"),
      updatedAt: "2026-12-05T00:00:00.000Z",
    });
    const blockedPost = await createSocialPostAsAdmin(
      "valid-admin-token",
      {
        platform: "linkedin",
        content: "Blocked SSRF test post.",
        status: "scheduled",
        scheduledFor: "2026-12-10T10:00:00.000Z",
      },
      { repository, authProvider, secretKey: "secret-key", fetchImpl },
    );
    const blockedResult = await dispatchSocialPostAsAdmin("valid-admin-token", blockedPost.id, {
      repository,
      authProvider,
      secretKey: "secret-key",
      fetchImpl,
    });
    expect(blockedResult.status).toBe("failed");
    expect(blockedResult.statusNote).toBe("Blocked unsafe webhook URL");
    expect(fetchImpl).not.toHaveBeenCalled();

    await repository.upsertSocialAccount({
      id: "soc-acc-x",
      platform: "x",
      handle: "@augustine",
      profileUrl: "https://x.com/augustine",
      connected: true,
      automationMode: "webhook_bridge",
      webhookUrlEncrypted: encryptSecret("https://hooks.example.com/publish", "secret-key"),
      updatedAt: "2026-12-05T00:00:00.000Z",
    });
    const safePost = await createSocialPostAsAdmin(
      "valid-admin-token",
      {
        platform: "x",
        content: "Safe public webhook post.",
        status: "scheduled",
        scheduledFor: "2026-12-10T10:00:00.000Z",
      },
      { repository, authProvider, secretKey: "secret-key", fetchImpl },
    );
    const safeResult = await dispatchSocialPostAsAdmin("valid-admin-token", safePost.id, {
      repository,
      authProvider,
      secretKey: "secret-key",
      fetchImpl,
    });
    expect(safeResult.status).toBe("published");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const callInit = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as RequestInit;
    expect(callInit.redirect).toBe("error");
    expect(callInit.signal).toBeInstanceOf(AbortSignal);

    const prevSecret = process.env.CONVEX_SERVER_SECRET;
    try {
      vi.stubEnv("NODE_ENV", "production");
      delete process.env.CONVEX_SERVER_SECRET;
      expect(() => resolveEncryptionSecret({ repository, authProvider })).toThrowError(
        expect.objectContaining({
          status: 503,
          code: "SERVER_CONFIG_ERROR",
          message: "Server encryption key is not configured",
        }),
      );
      expect(resolveEncryptionSecret({ repository, authProvider, secretKey: "explicit-secret" })).toBe(
        "explicit-secret",
      );
    } finally {
      vi.unstubAllEnvs();
      if (prevSecret !== undefined) process.env.CONVEX_SERVER_SECRET = prevSecret;
    }
  });
});
