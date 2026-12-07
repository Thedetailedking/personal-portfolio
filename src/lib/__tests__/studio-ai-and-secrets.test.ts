import { describe, expect, it, vi } from "vitest";
import {
  deriveYouTubeThumbnail,
  draftSocialPostsWithGroq,
  estimateReadingTimeMinutes,
  extractCvWithGroq,
  resolveGroqModelCandidates,
  slugifyTitle,
} from "../ai-cv";
import { analyticsEventInputSchema, socialAccountInputSchema, videoMetricInputSchema } from "../schemas/studio";
import { decryptSecret, encryptSecret, maskSecret } from "../secret-box";

describe("SecretBox AES-GCM encryption, Groq AI helpers & studio schemas", () => {
  it("encrypts, decrypts, and masks secrets cleanly without exposing plaintext", () => {
    const encrypted = encryptSecret("gsk_test_1234567890abcdef", "server-secret-xyz");
    expect(encrypted).not.toContain("gsk_test_1234567890abcdef");
    expect(decryptSecret(encrypted, "server-secret-xyz")).toBe("gsk_test_1234567890abcdef");
    expect(decryptSecret(encrypted, "wrong-secret")).toBeNull();
    expect(decryptSecret("malformed", "server-secret-xyz")).toBeNull();
    expect(maskSecret("gsk_test_1234567890abcdef")).toBe("gsk_••••cdef");
    expect(maskSecret("short")).toBe("••••");
  });

  it("derives YouTube thumbnails, reading time, and clean URL slugs", () => {
    expect(deriveYouTubeThumbnail("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    );
    expect(deriveYouTubeThumbnail("https://youtu.be/dQw4w9WgXcQ")).toBe(
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    );
    expect(deriveYouTubeThumbnail("https://example.com/video")).toBeUndefined();
    expect(estimateReadingTimeMinutes("word ".repeat(450))).toBe(3);
    expect(slugifyTitle("AI Operations Triage Engine (v2)!")).toBe(
      "ai-operations-triage-engine-v2",
    );
  });

  it("parses Groq CV extraction JSON strictly and falls back gracefully on social drafts", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  skills: [{ name: "LangGraph", category: "ai_engineering" }],
                  experienceHighlights: ["Built automated RAG triage workflows cutting latency 60%."],
                  educationHighlights: ["B.Sc. Computer Science"],
                  projectDrafts: [
                    {
                      slug: "rag-triage",
                      title: "RAG Support Triage",
                      summary: "Automated support routing backed by eval suites.",
                      category: "AI Engineering",
                      technologies: ["Python", "LangGraph"],
                    },
                  ],
                  aboutSuggestion: "I build practical AI evaluation and workflow systems.",
                }),
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const extracted = await extractCvWithGroq("Resume text...", {
      apiKey: "gsk_test_123456",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(extracted.extractorEngine).toBe("groq");
    expect(extracted.skills[0]?.name).toBe("LangGraph");
    expect(extracted.projectDrafts[0]?.slug).toBe("rag-triage");

    const templateDrafts = await draftSocialPostsWithGroq({
      title: "Practical AI Evals",
      summary: "Why automated evaluation suites prevent production regressions.",
      kind: "insight",
      url: "https://augustine.dev/insights/evals",
      platforms: ["linkedin", "x"],
    });
    expect(templateDrafts.engine).toBe("template");
    expect(templateDrafts.drafts.x.length).toBeLessThanOrEqual(280);
    expect(templateDrafts.drafts.linkedin).toContain("Practical AI Evals");

    expect(resolveGroqModelCandidates("mixtral-8x7b-32768")).toEqual([
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
    ]);

    const fallbackFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: "model_decommissioned" } }), { status: 400 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    linkedin: "Recovered with fallback GPT-OSS model.",
                  }),
                },
              },
            ],
          }),
          { status: 200 },
        ),
      );
    const recoveredDrafts = await draftSocialPostsWithGroq(
      {
        title: "AI Fallback",
        summary: "Model fallback resilience verification summary.",
        kind: "insight",
        url: "https://augustine.dev/insights/fallback",
        platforms: ["linkedin"],
      },
      {
        apiKey: "gsk_test_123456",
        model: "llama-3.3-70b-versatile",
        fetchImpl: fallbackFetch as unknown as typeof fetch,
      },
    );
    expect(recoveredDrafts.engine).toBe("groq");
    expect(fallbackFetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(fallbackFetch.mock.calls[1]?.[1]?.body)).model).toBe("openai/gpt-oss-120b");
  });

  it("validates studio analytics, social account, and video metric schemas", () => {
    expect(
      analyticsEventInputSchema.safeParse({
        eventType: "project_view",
        path: "/work/ai-triage",
        entitySlug: "ai-triage",
        sessionKey: "sess_123456",
      }).success,
    ).toBe(true);

    expect(
      socialAccountInputSchema.safeParse({
        platform: "linkedin",
        handle: "@augustineezekiel",
        profileUrl: "https://linkedin.com/in/augustine",
        automationMode: "manual_handoff",
      }).success,
    ).toBe(true);

    // SSRF guard: only public https:// webhook URLs are accepted.
    const blockedWebhookUrls = [
      "http://hooks.example.com/webhook",
      "https://localhost/hook",
      "https://sub.localhost/hook",
      "https://service.local/hook",
      "https://metadata.internal/hook",
      "https://127.0.0.1/hook",
      "https://169.254.169.254/latest/meta-data",
      "https://10.0.0.5/hook",
      "https://172.16.0.1/hook",
      "https://192.168.1.25/hook",
      "https://100.64.0.1/hook",
      "https://[::1]/hook",
      "https://[::ffff:127.0.0.1]/hook",
      "https://[::127.0.0.1]/hook",
      "https://[::ffff:0:127.0.0.1]/hook",
      "https://[64:ff9b::169.254.169.254]/hook",
      "https://user:pass@hooks.example.com/hook",
    ];
    for (const badUrl of blockedWebhookUrls) {
      expect(
        socialAccountInputSchema.safeParse({
          platform: "linkedin",
          handle: "@augustineezekiel",
          profileUrl: "https://linkedin.com/in/augustine",
          automationMode: "webhook_bridge",
          webhookUrl: badUrl,
        }).success,
      ).toBe(false);
    }

    expect(
      socialAccountInputSchema.safeParse({
        platform: "linkedin",
        handle: "@augustineezekiel",
        profileUrl: "https://linkedin.com/in/augustine",
        automationMode: "webhook_bridge",
        webhookUrl: "https://hooks.example.com/portfolio-dispatch",
      }).success,
    ).toBe(true);

    expect(
      videoMetricInputSchema.safeParse({
        title: "AI Eval Walkthrough",
        platform: "youtube",
        url: "https://youtube.com/watch?v=abc12345",
        views: 1250,
        likes: 84,
        comments: 12,
        recordedAt: "2026-12-05",
      }).success,
    ).toBe(true);
  });
});
