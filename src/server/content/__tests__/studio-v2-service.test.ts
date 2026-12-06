import { describe, expect, it, vi } from "vitest";
import type { AuthProvider } from "@/lib/convex";
import { InMemoryContentRepository } from "../content-repository";
import {
  approveCvUploadAsAdmin,
  createSkillAsAdmin,
  getAnalyticsSummaryAsAdmin,
  getIntegrationSettingsAsAdmin,
  getPublicSiteProfile,
  listPublicSkills,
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
});
