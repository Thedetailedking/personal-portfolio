import { describe, expect, it } from "vitest";
import { transcribeAudioWithDeepgram } from "../deepgram";
import { HttpError } from "../http-error";
import { skillInputSchema } from "../schemas/content";
import {
  formatCategoryLabel,
  formatRouteDisplay,
  groupSkillsByCategory,
  normalizeAnalyticsPath,
  summarizeSkillGroups,
} from "../skill-groups";

describe("Deepgram speech-to-text adapter", () => {
  it("requires an API key and valid non-empty audio bytes", async () => {
    await expect(
      transcribeAudioWithDeepgram({
        bytes: new Uint8Array([1, 2, 3]),
        mimeType: "audio/webm",
        apiKey: "",
      }),
    ).rejects.toThrowError(HttpError);

    await expect(
      transcribeAudioWithDeepgram({
        bytes: new Uint8Array(0),
        mimeType: "audio/webm",
        apiKey: "dg_valid_key_123456",
      }),
    ).rejects.toThrowError("Recorded audio clip is empty.");

    await expect(
      transcribeAudioWithDeepgram({
        bytes: new Uint8Array([1, 2, 3]),
        mimeType: "text/plain",
        apiKey: "dg_valid_key_123456",
      }),
    ).rejects.toThrowError(/Unsupported audio format/i);
  });

  it("calls Deepgram Nova-3 /v1/listen with Authorization Token header and returns punctuated transcript", async () => {
    let capturedUrl = "";
    let capturedAuth = "";
    let capturedContentType = "";

    const fakeFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      const headers = new Headers(init?.headers);
      capturedAuth = headers.get("Authorization") ?? "";
      capturedContentType = headers.get("Content-Type") ?? "";
      return new Response(
        JSON.stringify({
          results: {
            channels: [
              {
                alternatives: [
                  {
                    transcript: "Hello team, here is my quick AI case study draft.",
                    confidence: 0.98,
                  },
                ],
              },
            ],
          },
        }),
        { status: 200 },
      );
    };

    const result = await transcribeAudioWithDeepgram({
      bytes: new Uint8Array([10, 20, 30, 40]),
      mimeType: "audio/webm;codecs=opus",
      apiKey: "dg_secret_key_9999",
      language: "en",
      fetchImpl: fakeFetch,
    });

    expect(capturedUrl).toContain("https://api.deepgram.com/v1/listen");
    expect(capturedUrl).toContain("model=nova-3");
    expect(capturedUrl).toContain("smart_format=true");
    expect(capturedAuth).toBe("Token dg_secret_key_9999");
    expect(capturedContentType).toBe("audio/webm;codecs=opus");
    expect(result).toEqual({
      transcript: "Hello team, here is my quick AI case study draft.",
      confidence: 0.98,
      model: "nova-3",
      engine: "deepgram",
    });
  });

  it("surfaces clean actionable errors on Deepgram 401 or upstream errors", async () => {
    const authFailFetch: typeof fetch = async () => new Response("Unauthorized", { status: 401 });
    await expect(
      transcribeAudioWithDeepgram({
        bytes: new Uint8Array([1, 2, 3]),
        mimeType: "audio/webm",
        apiKey: "dg_bad_key_1234",
        fetchImpl: authFailFetch,
      }),
    ).rejects.toThrowError(/Verify or replace your key/i);
  });
});

describe("Dynamic skill categories and analytics route formatting", () => {
  it("accepts both preset and custom categories in skillInputSchema", () => {
    expect(
      skillInputSchema.parse({ name: "RAG Systems", category: "ai_engineering", sortOrder: 1 }),
    ).toMatchObject({ category: "ai_engineering" });

    expect(
      skillInputSchema.parse({ name: "Prompt Evaluation", category: "LLM Evaluation", sortOrder: 2 }),
    ).toMatchObject({ category: "LLM Evaluation" });
  });

  it("groups preset skills before custom skill categories dynamically", () => {
    const groups = groupSkillsByCategory([
      { id: "1", name: "LangGraph", category: "ai_engineering", sortOrder: 1, isVisible: true },
      { id: "2", name: "Eval Harnesses", category: "LLM Evaluation", sortOrder: 2, isVisible: true },
      { id: "3", name: "n8n", category: "workflow_automation", sortOrder: 3, isVisible: true },
    ]);

    expect(groups.map((g) => g.label)).toEqual([
      "AI Engineering",
      "Workflow Automation",
      "LLM Evaluation",
    ]);
    expect(formatCategoryLabel("custom_cloud_ops")).toBe("Custom Cloud Ops");

    const overflowGroup = groupSkillsByCategory([
      { id: "1", name: "S1", category: "ai_engineering", sortOrder: 1, isVisible: true },
      { id: "2", name: "S2", category: "ai_engineering", sortOrder: 2, isVisible: true },
      { id: "3", name: "S3", category: "ai_engineering", sortOrder: 3, isVisible: true },
      { id: "4", name: "S4", category: "ai_engineering", sortOrder: 4, isVisible: true },
      { id: "5", name: "S5", category: "ai_engineering", sortOrder: 5, isVisible: true },
      { id: "6", name: "S6", category: "ai_engineering", sortOrder: 6, isVisible: true },
      { id: "7", name: "S7", category: "ai_engineering", sortOrder: 7, isVisible: true },
    ]);
    const summarized = summarizeSkillGroups(overflowGroup, 6);
    expect(summarized[0]?.items).toHaveLength(6);
    expect(summarized[0]?.overflowCount).toBe(1);
    expect(summarized[0]?.totalCount).toBe(7);
  });

  it("normalizes analytics paths and labels home/root cleanly", () => {
    expect(normalizeAnalyticsPath("")).toBe("/");
    expect(normalizeAnalyticsPath("/")).toBe("/");
    expect(normalizeAnalyticsPath("/work/?utm_source=x#top")).toBe("/work");
    expect(formatRouteDisplay("/")).toEqual({ path: "/", label: "Home Page" });
    expect(formatRouteDisplay("/skills")).toEqual({
      path: "/skills",
      label: "Skills & Capabilities",
    });
    expect(formatRouteDisplay("/training")).toEqual({
      path: "/training",
      label: "1-on-1 Personal Training",
    });
    expect(formatRouteDisplay("/work/triage-ai/")).toEqual({
      path: "/work/triage-ai",
      label: "Project Case Study",
    });
  });
});
