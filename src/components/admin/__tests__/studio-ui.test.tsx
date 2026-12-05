// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminDashboard } from "../admin-dashboard";
import { AnalyticsStudioPanel } from "../analytics-studio-panel";
import { ContentPlannerPanel } from "../content-planner-panel";
import { SiteSettingsPanel } from "../site-settings-panel";
import { SocialStudioPanel } from "../social-studio-panel";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  pushMock.mockReset();
  refreshMock.mockReset();
});

describe("Studio dashboard reworked panels", () => {
  it("renders AnalyticsStudioPanel metrics and logs a manual video metric", async () => {
    const analyticsPayload = {
      summary: {
        totalViews: 42,
        uniqueSessions: 17,
        viewsLast7Days: 29,
        viewsLast30Days: 42,
        dailyTrend: [{ date: "2026-12-05", label: "Sat", views: 12 }],
        topPages: [{ path: "/work", views: 15 }],
        topProjects: [{ slug: "triage-ai", title: "Triage AI", views: 8 }],
        topInsights: [],
        topResources: [{ title: "Starter Kit", clicks: 5 }],
        enquiryBreakdown: {
          total: 3,
          byStatus: { new: 1, contacted: 1, completed: 1 },
          byType: { mentorship: 2, organization: 1, general: 0 },
        },
        videoSummary: {
          totalEntries: 1,
          totalViews: 1200,
          totalLikes: 85,
          totalComments: 12,
          byPlatform: [{ platform: "youtube", views: 1200, count: 1 }],
        },
      },
      videoMetrics: [
        {
          id: "vm-1",
          title: "RAG Guardrails Deep Dive",
          platform: "youtube",
          url: "https://youtube.com/watch?v=dQw4w9WgXcQ",
          views: 1200,
          likes: 85,
          comments: 12,
          recordedAt: "2026-12-05",
          createdAt: "2026-12-05T09:00:00.000Z",
        },
      ],
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(analyticsPayload), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ item: analyticsPayload.videoMetrics[0] }), { status: 201 }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(analyticsPayload), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const onNotify = vi.fn();
    const onError = vi.fn();
    render(<AnalyticsStudioPanel onNotify={onNotify} onError={onError} />);

    await waitFor(() => {
      expect(screen.getByText("RAG Guardrails Deep Dive")).toBeTruthy();
    });
    expect(screen.getByText("/work")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Log Video Metric/i }));
    fireEvent.change(screen.getByPlaceholderText(/How I Built Clinical RAG/i), {
      target: { value: "Next.js 16 AI Patterns" },
    });
    fireEvent.change(screen.getByPlaceholderText(/youtube\.com\/watch/i), {
      target: { value: "https://youtube.com/watch?v=abc123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Video Metric/i }));

    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith("Video metric logged.");
    });
  });

  it("supports Quick Idea Capture, Live Preview, and Social Draft handoff in ContentPlannerPanel", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ item: { id: "i-2" } }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const onRefresh = vi.fn().mockResolvedValue(undefined);
    const onJumpToSection = vi.fn();
    const onDraftSocialFromSource = vi.fn();
    const onNotify = vi.fn();
    const onError = vi.fn();

    render(
      <ContentPlannerPanel
        projects={[]}
        insights={[
          {
            id: "ins-1",
            slug: "agentic-evals",
            type: "article",
            title: "Agentic Evaluation Loops",
            summary: "How deterministic harnesses prevent silent regressions.",
            body: "Detailed engineering write-up on regression evaluation harnesses.",
            tags: ["AI"],
            status: "published",
          },
        ]}
        onRefresh={onRefresh}
        onJumpToSection={onJumpToSection}
        onDraftSocialFromSource={onDraftSocialFromSource}
        onNotify={onNotify}
        onError={onError}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(screen.getByText(/In-Studio Preview/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Draft Socials/i }));
    expect(onDraftSocialFromSource).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceType: "insight",
        sourceId: "ins-1",
        title: "Agentic Evaluation Loops",
      }),
    );

    fireEvent.change(screen.getByPlaceholderText(/Working title or topic idea/i), {
      target: { value: "Groq Latency Benchmark" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith("Idea saved straight into your Drafts pipeline.");
    });
    expect(onRefresh).toHaveBeenCalled();
  });

  it("saves Groq settings and seeds starter portfolio content in SiteSettingsPanel", async () => {
    const settingsResponse = {
      settings: {
        groqConfigured: false,
        groqEnvFallback: false,
        groqModel: "llama-3.3-70b-versatile",
        resendConfigured: true,
        convexConfigured: true,
      },
    };
    const updatedSettings = {
      settings: {
        groqConfigured: true,
        groqEnvFallback: false,
        groqKeyHint: "gsk_...9999",
        groqModel: "llama-3.3-70b-versatile",
        resendConfigured: true,
        convexConfigured: true,
      },
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(settingsResponse), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(updatedSettings), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            summary: {
              projectsAdded: 2,
              insightsAdded: 2,
              resourcesAdded: 2,
              skillsAdded: 6,
              testimonialsAdded: 2,
            },
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const onRefreshAll = vi.fn().mockResolvedValue(undefined);
    const onNotify = vi.fn();
    const onError = vi.fn();

    render(<SiteSettingsPanel onRefreshAll={onRefreshAll} onNotify={onNotify} onError={onError} />);

    await waitFor(() => {
      expect(screen.getByText(/Groq AI Configuration/i)).toBeTruthy();
    });

    fireEvent.change(screen.getByPlaceholderText("gsk_..."), {
      target: { value: "gsk_test_12345678909999" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Groq Settings/i }));

    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith("Groq AI settings saved and encrypted.");
    });
    expect(screen.getByText("Active (gsk_...9999)")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Load Starter Content/i }));
    await waitFor(() => {
      expect(onRefreshAll).toHaveBeenCalled();
    });
  });

  it("generates social draft and queues post in SocialStudioPanel", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [] }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            drafts: { linkedin: "Built an AI pipeline with strict guardrails." },
            engine: "template",
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ item: { id: "sp-1" } }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [] }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: "sp-1",
                platform: "linkedin",
                sourceType: "insight",
                content: "Built an AI pipeline with strict guardrails.",
                status: "draft",
                createdAt: "2026-12-05T10:00:00.000Z",
              },
            ],
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const onNotify = vi.fn();
    render(
      <SocialStudioPanel
        prefill={{
          sourceType: "insight",
          sourceId: "ins-1",
          title: "AI Pipeline Architecture",
          summary: "Reliable AI engineering principles for production systems.",
          url: "https://example.com/insights/ai-pipeline",
        }}
        onClearPrefill={vi.fn()}
        onNotify={onNotify}
        onError={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText(/Social Distribution Studio/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /Draft with Groq AI/i }));
    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith(
        "Drafted linkedin post using clean studio template.",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Save to Queue/i }));
    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith("Social post added to distribution queue.");
    });
  });

  it("navigates Studio sidebar sections cleanly in AdminDashboard", async () => {
    const overviewPayload = {
      projects: [],
      insights: [],
      resources: [],
      skills: [],
      testimonials: [],
      enquiries: [],
      cvUploads: [],
      profile: {
        name: "Augustine Ezekiel",
        role: "AI Engineer",
        tagline: "Building practical AI systems.",
        availabilityLabel: "Open",
        portraitPath: "/images/augustine-ezekiel.jpg",
        location: "Nigeria",
        mentorshipFeeNgn: "₦100,000",
        aboutStory: ["Builder story."],
        highlights: [{ label: "Focus", value: "AI Engineering" }],
        socialLinks: [],
      },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(overviewPayload), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminDashboard adminEmail="augustine@example.com" />);
    await waitFor(() => {
      expect(screen.getByText(/Portfolio Studio Dashboard/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "Content Planner" }));
    expect(screen.getByText(/saves privately as Draft/i)).toBeTruthy();
  });

  it("captures a Project draft cleanly with required case-study placeholders", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ item: { id: "proj-new" } }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const onRefresh = vi.fn().mockResolvedValue(undefined);
    const onNotify = vi.fn();
    render(
      <ContentPlannerPanel
        projects={[]}
        insights={[]}
        onRefresh={onRefresh}
        onJumpToSection={vi.fn()}
        onDraftSocialFromSource={vi.fn()}
        onNotify={onNotify}
        onError={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Insight \/ Post/i }));
    fireEvent.click(screen.getByRole("button", { name: "Case Study / Project" }));
    fireEvent.change(screen.getByPlaceholderText(/Working title or topic idea/i), {
      target: { value: "Agentic Eval Suite" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith("Idea saved straight into your Drafts pipeline.");
    });

    const payload = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(payload.problem.length).toBeGreaterThanOrEqual(10);
    expect(payload.approach.length).toBeGreaterThanOrEqual(10);
    expect(payload.implementation.length).toBeGreaterThanOrEqual(10);
    expect(payload.results.length).toBeGreaterThanOrEqual(10);
  });

  it("enforces UI hygiene across src/components (no transition-all, native select, window.confirm, or undefined --danger tokens)", () => {
    function collectFiles(dir: string): string[] {
      const entries = readdirSync(dir);
      const files: string[] = [];
      for (const entry of entries) {
        if (entry === "__tests__") continue;
        const full = path.join(dir, entry);
        if (statSync(full).isDirectory()) {
          files.push(...collectFiles(full));
        } else if (full.endsWith(".ts") || full.endsWith(".tsx")) {
          files.push(full);
        }
      }
      return files;
    }

    const componentFiles = collectFiles(path.resolve(process.cwd(), "src/components"));
    expect(componentFiles.length).toBeGreaterThan(5);
    for (const filePath of componentFiles) {
      const content = readFileSync(filePath, "utf8");
      expect(content).not.toMatch(/\btransition-all\b/);
      expect(content).not.toMatch(/<select\b/);
      expect(content).not.toMatch(/window\.confirm\(/);
      expect(content).not.toMatch(/type="search"/);
      expect(content).not.toContain("var(--danger)");
      expect(content).not.toContain("var(--danger-surface)");
    }
  });
});
