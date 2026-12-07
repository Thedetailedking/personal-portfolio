// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CategoryPicker } from "@/components/ui/category-picker";
import { CustomDateTimePicker } from "@/components/ui/custom-datetime-picker";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { CareerJourneyShowcase } from "@/components/portfolio/career-journey";
import { ContactTabs } from "@/components/portfolio/contact-tabs";
import { ProjectVisualStage } from "@/components/portfolio/project-visual-stage";
import { SkillsDirectory } from "@/components/portfolio/skills-directory";
import { TestimonialsShowcase } from "@/components/portfolio/testimonials-showcase";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { CustomSelect } from "@/components/ui/custom-select";
import { DEFAULT_SKILL_CATEGORIES } from "@/lib/schemas/content";
import {
  ResourcesAdminPanel,
  SkillsAdminPanel,
  TestimonialsAdminPanel,
} from "../admin-content-panels";
import { AdminDashboard } from "../admin-dashboard";
import { ProfileAdminPanel } from "../admin-operations-panels";
import { AnalyticsStudioPanel } from "../analytics-studio-panel";
import { ContentPlannerPanel } from "../content-planner-panel";
import { SiteSettingsPanel } from "../site-settings-panel";
import { SocialStudioPanel } from "../social-studio-panel";
import { appendDictatedText } from "../voice-dictation-button";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

beforeAll(() => {
  if (typeof window.matchMedia !== "function") {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
  pushMock.mockReset();
  refreshMock.mockReset();
});

describe("Studio v2 reworked panels and UI controls", () => {
  it("renders AnalyticsStudioPanel with labeled routes, 7d/30d tabs, and logs a video metric", async () => {
    const analyticsPayload = {
      summary: {
        totalViews: 42,
        uniqueSessions: 17,
        viewsLast7Days: 29,
        viewsPrevious7Days: 13,
        viewsLast30Days: 42,
        pagesPerSession: 2.5,
        enquiryConversionRatePct: 17.6,
        dailyTrend: [{ date: "2026-12-05", label: "Sat", views: 12 }],
        dailyTrend30Days: [
          { date: "2026-11-28", label: "11-28", views: 5 },
          { date: "2026-12-05", label: "12-05", views: 12 },
        ],
        topPages: [
          { path: "/", label: "Home Page", views: 3 },
          { path: "/work", label: "Work Case Studies", views: 15 },
        ],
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
    expect(screen.getByText("Home Page")).toBeTruthy();
    expect(screen.getByText("/work")).toBeTruthy();
    expect(screen.getByText("17.6% conv")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "30 Days" }));
    expect(screen.getByText(/Today · Sat, Dec 5: 12 views/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Nov 28/i }));
    expect(screen.getByText(/Sat, Nov 28: 5 views/i)).toBeTruthy();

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

  it("supports multiline Quick Idea Capture, Live Preview, and SegmentedTabs in ContentPlannerPanel", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ item: { id: "i-2" } }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const onRefresh = vi.fn().mockResolvedValue(undefined);
    const onJumpToSection = vi.fn();
    const onEditItem = vi.fn();
    const onAskDelete = vi.fn();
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
        onEditItem={onEditItem}
        onAskDelete={onAskDelete}
        onDraftSocialFromSource={onDraftSocialFromSource}
        onNotify={onNotify}
        onError={onError}
      />,
    );

    const noteTextarea = screen.getByLabelText(/Outline \/ Rough Body Notes/i) as HTMLTextAreaElement;
    expect(noteTextarea.tagName).toBe("TEXTAREA");
    expect(noteTextarea.rows).toBe(4);

    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText(/In-Studio Preview/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close Preview" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(onEditItem).toHaveBeenCalledWith("insight", "ins-1");

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onAskDelete).toHaveBeenCalledWith(
      expect.objectContaining({
        endpoint: "/api/admin/insights/ins-1",
      }),
    );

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
    fireEvent.change(noteTextarea, {
      target: { value: "Benchmark notes across multi-paragraph test runs." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith("Idea saved straight into your Drafts pipeline.");
    });
    expect(onRefresh).toHaveBeenCalled();
  });

  it("saves Groq and Deepgram settings and seeds starter portfolio content in SiteSettingsPanel", async () => {
    const settingsResponse = {
      settings: {
        groqConfigured: false,
        groqEnvFallback: false,
        groqModel: "llama-3.3-70b-versatile",
        deepgramConfigured: false,
        deepgramEnvFallback: false,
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
        deepgramConfigured: true,
        deepgramEnvFallback: false,
        deepgramKeyHint: "dg_1...5678",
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
      expect(screen.getByText(/AI & Speech API Keys/i)).toBeTruthy();
    });

    fireEvent.change(screen.getByPlaceholderText("gsk_..."), {
      target: { value: "gsk_test_12345678909999" },
    });
    fireEvent.change(screen.getByPlaceholderText(/Deepgram secret key/i), {
      target: { value: "dg_12345678905678" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save API Settings/i }));

    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith("AI & Voice settings saved and encrypted.");
    });
    expect(screen.getByText("Active (gsk_...9999)")).toBeTruthy();
    expect(screen.getByText("Active (dg_1...5678)")).toBeTruthy();
    expect(screen.getByText("Saved key: gsk_...9999")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Remove Groq Key/i })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Load Starter Content/i }));
    await waitFor(() => {
      expect(onRefreshAll).toHaveBeenCalled();
    });
  });

  it("generates social draft, queues post, and filters queue in SocialStudioPanel", async () => {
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

  it("renders dedicated Studio AppShell & executive Overview cockpit without old header card", async () => {
    const overviewPayload = {
      projects: [
        {
          id: "p-1",
          slug: "eval-harness",
          title: "Eval Harness",
          summary: "Automated LLM regression evaluator.",
          category: "AI Engineering",
          problem: "Silent regressions.",
          approach: "Deterministic scoring.",
          technologies: ["TypeScript"],
          implementation: "Built harness.",
          results: "Zero silent regressions.",
          screenshots: [],
          featured: true,
          status: "draft",
        },
      ],
      insights: [],
      resources: [],
      skills: [],
      testimonials: [],
      enquiries: [
        {
          id: "enq-1",
          type: "mentorship",
          fullName: "Ada Lovelace",
          email: "ada@example.com",
          message: "Looking for mentorship.",
          status: "new",
          createdAt: "2026-12-05T10:00:00.000Z",
        },
      ],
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
      analytics: {
        totalViews: 10,
        uniqueSessions: 4,
        viewsLast7Days: 7,
        viewsPrevious7Days: 3,
        viewsLast30Days: 10,
        pagesPerSession: 2.5,
        enquiryConversionRatePct: 25,
        dailyTrend: [{ date: "2026-12-05", label: "Sat", views: 7 }],
        dailyTrend30Days: [{ date: "2026-12-05", label: "12-05", views: 7 }],
        topPages: [{ path: "/", label: "Home Page", views: 4 }],
        topProjects: [],
        topInsights: [],
        topResources: [],
        enquiryBreakdown: {
          total: 1,
          byStatus: { new: 1, contacted: 0, completed: 0 },
          byType: { mentorship: 1, organization: 0, general: 0 },
        },
        videoSummary: { totalEntries: 0, totalViews: 0, totalLikes: 0, totalComments: 0, byPlatform: [] },
      },
      socialPosts: [],
      newsletterSubscribers: [],
      integrationStatus: {
        groqConfigured: true,
        groqEnvFallback: false,
        groqModel: "llama-3.3-70b-versatile",
        deepgramConfigured: false,
        deepgramEnvFallback: false,
        resendConfigured: true,
        convexConfigured: true,
      },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(overviewPayload), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminDashboard adminEmail="augustine@example.com" />);
    await waitFor(() => {
      expect(screen.getByText(/Needs Your Attention/i)).toBeTruthy();
    });
    expect(screen.queryByText(/00 \/ CREATOR & PORTFOLIO STUDIO/i)).toBeNull();
    expect(screen.getByText(/New 1-on-1 training enquiry from Ada Lovelace/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Content Planner/i }));
    expect(screen.getByText(/saves privately as Draft/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /^More$/i }));
    const drawerDialog = screen.getByRole("dialog", { name: /Studio workspace directory/i });
    expect(drawerDialog.firstElementChild?.className).toContain("max-h-[60dvh]");
  });

  it("supports CustomDateTimePicker, CategoryPicker custom entry, SegmentedTabs & dictation append helper", () => {
    const onDateChange = vi.fn();
    render(<CustomDateTimePicker label="Schedule" mode="datetime" value="" onChange={onDateChange} />);
    fireEvent.click(screen.getByRole("button", { name: /Schedule/i }));
    fireEvent.click(screen.getAllByRole("button", { name: "Tomorrow 09:00" })[0]!);
    expect(onDateChange).toHaveBeenCalled();

    const onCategoryChange = vi.fn();
    const { rerender } = render(
      <CategoryPicker
        label="Skill Category"
        value="ai_engineering"
        presets={DEFAULT_SKILL_CATEGORIES}
        existingValues={["Custom Domain"]}
        onChange={onCategoryChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Skill Category" }));
    fireEvent.click(screen.getByRole("button", { name: "Custom category..." }));
    const customInput = screen.getByLabelText("Skill Category custom name");
    fireEvent.change(customInput, { target: { value: "Voice AI" } });
    expect(onCategoryChange).toHaveBeenCalledWith("Voice AI");

    rerender(
      <CategoryPicker
        label="Skill Category"
        value="ai_automation"
        presets={DEFAULT_SKILL_CATEGORIES}
        existingValues={["Custom Domain"]}
        onChange={onCategoryChange}
      />,
    );
    expect(screen.queryByLabelText("Skill Category custom name")).toBeNull();

    const onTab = vi.fn();
    render(
      <SegmentedTabs
        ariaLabel="Range"
        selected="7d"
        onSelect={onTab}
        options={[
          { value: "7d", label: "7 Days", count: 7 },
          { value: "30d", label: "30 Days", count: 30 },
        ]}
      />,
    );
    const tablist = screen.getByRole("tablist", { name: "Range" });
    expect(tablist.parentElement?.className).toContain("w-fit");
    expect(tablist.parentElement?.className).toContain("max-w-full");
    expect(tablist.className).toContain("overflow-x-auto");
    expect(tablist.className).toMatch(/\bp-(0\.5|1)\b/);
    fireEvent.click(screen.getByRole("tab", { name: /30 Days/i }));
    expect(onTab).toHaveBeenCalledWith("30d");

    // Verify CustomDateTimePicker flips to right-0 when positioned in a right-hand form column
    const originalInnerWidth = window.innerWidth;
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, "innerWidth", { value: 1024, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 900, configurable: true });
    const rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      left: 680,
      right: 980,
      top: 120,
      bottom: 164,
      width: 300,
      height: 44,
      x: 680,
      y: 120,
      toJSON: () => ({}),
    } as DOMRect);

    render(
      <CustomDateTimePicker label="Right Edge Schedule" mode="datetime" value="" onChange={onDateChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Right Edge Schedule/i }));
    const rightAlignedPopover = document.querySelector(".popover-enter");
    expect(rightAlignedPopover?.className).toContain("right-0");
    expect(rightAlignedPopover?.className).toContain("origin-top-right");
    expect(rightAlignedPopover?.className).not.toContain("left-0");

    rectSpy.mockRestore();
    Object.defineProperty(window, "innerWidth", { value: originalInnerWidth, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: originalInnerHeight, configurable: true });

    expect(appendDictatedText("First sentence.", "Second sentence.")).toBe(
      "First sentence. Second sentence.",
    );
    expect(appendDictatedText("", "Dictated draft.")).toBe("Dictated draft.");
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

    fireEvent.click(screen.getByRole("button", { name: "Draft content type" }));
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

  it("renders TestimonialsShowcase slider (>3), CareerJourneyShowcase interactive stages, ProjectVisualStage code_preview & SkillsDirectory", () => {
    const fourTestimonials = [1, 2, 3, 4].map((num) => ({
      id: `t-${num}`,
      authorName: `Client ${num}`,
      role: "Engineering Lead",
      organization: `Team ${num}`,
      quote: `Great structured AI engineering delivery and coaching (${num}).`,
      status: "published" as const,
    }));
    render(<TestimonialsShowcase testimonials={fourTestimonials} />);
    expect(screen.getByText("Client 1")).toBeTruthy();
    expect(screen.queryByText("Client 4")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Next testimonials/i }));
    expect(screen.getByText("Client 4")).toBeTruthy();

    render(
      <CareerJourneyShowcase
        stages={[
          {
            year: "2020",
            stage: "Stage 01",
            title: "Web Foundations (HTML & CSS)",
            summary: "Started with HTML & CSS layouts.",
            tools: ["HTML5", "CSS3"],
          },
          {
            year: "2024",
            stage: "Stage 02",
            title: "Applied AI Engineering",
            summary: "Shipped structured LLM workflows.",
            tools: ["Next.js", "Convex"],
          },
        ]}
      />,
    );
    expect(screen.getByText("Stage 1 of 2")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Next Stage/i }));
    expect(screen.getByText("Stage 2 of 2")).toBeTruthy();

    render(
      <ProjectVisualStage
        project={{
          title: "Eval Suite",
          technologies: ["TypeScript", "Next.js"],
          visualMode: "code_preview",
          visualPreset: "eval_matrix",
        }}
      />,
    );
    expect(screen.getByText("Evaluation Harness")).toBeTruthy();

    render(
      <SkillsDirectory
        groups={[
          {
            key: "ai_engineering",
            label: "AI Engineering",
            items: [
              { id: "sk-1", name: "LangGraph", category: "ai_engineering", sortOrder: 1, isVisible: true },
            ],
          },
        ]}
      />,
    );
    expect(screen.getByText("LangGraph")).toBeTruthy();
  });

  it("preserves raw commas and trailing spaces while editing Career Journey tools in ProfileAdminPanel", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ profile: {} }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const onNotify = vi.fn();
    render(
      <ProfileAdminPanel
        profile={{
          name: "Augustine Ezekiel",
          role: "AI Engineer",
          tagline: "Building practical AI systems and products.",
          availabilityLabel: "Open",
          portraitPath: "/images/augustine-ezekiel.jpg",
          location: "Nigeria",
          mentorshipFeeNgn: "₦100,000",
          aboutStory: ["Builder story paragraph long enough."],
          highlights: [{ label: "Focus", value: "AI Engineering" }],
          careerJourney: [
            {
              year: "2020",
              stage: "Stage 01",
              title: "Web Foundations",
              summary: "Started building websites.",
              tools: ["HTML5"],
            },
          ],
          socialLinks: [{ label: "GitHub", href: "https://github.com" }],
        }}
        callbacks={{
          onRefresh: vi.fn().mockResolvedValue(undefined),
          onAskDelete: vi.fn(),
          onNotify,
          onError: vi.fn(),
        }}
      />,
    );

    const toolsInput = screen.getByPlaceholderText(/Tools \(comma-separated:/i) as HTMLInputElement;
    fireEvent.change(toolsInput, { target: { value: "HTML5, " } });
    expect(toolsInput.value).toBe("HTML5, ");

    fireEvent.change(toolsInput, { target: { value: "HTML5, CSS3, Next.js" } });
    expect(toolsInput.value).toBe("HTML5, CSS3, Next.js");

    fireEvent.click(screen.getByRole("button", { name: "Save Profile" }));
    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith("Profile and social links saved.");
    });
    const savedPayload = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(savedPayload.careerJourney[0]?.tools).toEqual(["HTML5", "CSS3", "Next.js"]);
  });

  it("renders dynamic training fee, accessible CustomSelect popover, admin empty states, scaleX journey bar & 44px ThemeToggle", () => {
    render(<ContactTabs initialTab="mentorship" mentorshipFeeNgn="₦250,000" />);
    expect(screen.getByText(/₦250,000 per person/i)).toBeTruthy();

    const onSelectChange = vi.fn();
    render(
      <CustomSelect
        ariaLabel="Draft content type"
        value="insight"
        options={[
          { value: "insight", label: "Insight / Post" },
          { value: "project", label: "Case Study" },
        ]}
        onChange={onSelectChange}
      />,
    );
    const selectTrigger = screen.getByRole("button", { name: "Draft content type" });
    fireEvent.click(selectTrigger);
    expect(screen.getByRole("listbox", { name: "Draft content type" }).className).toContain(
      "popover-enter",
    );

    const noopCallbacks = {
      onRefresh: vi.fn().mockResolvedValue(undefined),
      onAskDelete: vi.fn(),
      onNotify: vi.fn(),
      onError: vi.fn(),
    };
    render(
      <>
        <ResourcesAdminPanel items={[]} callbacks={noopCallbacks} />
        <SkillsAdminPanel items={[]} callbacks={noopCallbacks} />
        <TestimonialsAdminPanel items={[]} callbacks={noopCallbacks} />
      </>,
    );
    expect(screen.getByText("No resources yet")).toBeTruthy();
    expect(screen.getByText("No skills yet")).toBeTruthy();
    expect(screen.getByText("No testimonials yet")).toBeTruthy();

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    expect(screen.getByRole("radio", { name: "Light mode" }).className).toContain("h-11 w-11");
    expect(screen.getByRole("radio", { name: "Dark mode" }).className).toContain("h-11 w-11");
  });

  it("enforces UI hygiene across src/components (no native selects, date/datetime pickers, transition-all, or undefined tokens)", () => {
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
      expect(content).not.toMatch(/transition-\[width\]/);
      expect(content).not.toMatch(/<select\b/);
      expect(content).not.toMatch(/type="date"/);
      expect(content).not.toMatch(/type="datetime-local"/);
      expect(content).not.toMatch(/window\.confirm\(/);
      expect(content).not.toMatch(/type="search"/);
      expect(content).not.toContain("var(--danger)");
      expect(content).not.toContain("var(--danger-surface)");
      expect(content).not.toContain("var(--border)");
      if (filePath.includes(`${path.sep}admin${path.sep}`) || filePath.includes(`${path.sep}ui${path.sep}`)) {
        expect(content).not.toMatch(/\b(min-h-8|min-h-9|min-h-10|h-10)\b/);
      }
      if (
        filePath.endsWith("admin-dashboard.tsx") ||
        filePath.endsWith("admin-content-panels.tsx") ||
        filePath.endsWith("confirm-dialog.tsx") ||
        filePath.endsWith("search-dialog.tsx") ||
        filePath.endsWith("category-picker.tsx")
      ) {
        expect(content).not.toMatch(/(?:^|[\s"`])hover:/);
      }
      if (filePath.endsWith("admin-content-panels.tsx")) {
        expect(content).not.toMatch(/<label\s+className=/);
      }
    }
  });
});
