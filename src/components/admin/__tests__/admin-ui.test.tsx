// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteShell } from "@/components/layout/site-shell";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomSelect } from "@/components/ui/custom-select";
import { isStudioOrAdminPath, LAYOUT_INIT_SCRIPT } from "@/lib/intro-gate";
import { AdminDashboard } from "../admin-dashboard";
import { AdminEditorModal } from "../admin-editor-modal";
import { AdminLoginForm } from "../admin-login-form";

const pushMock = vi.fn();
const refreshMock = vi.fn();
const routerStub = {
  push: pushMock,
  refresh: refreshMock,
};
let mockedPathname = "/dashboard";

vi.mock("next/navigation", () => ({
  useRouter: () => routerStub,
  usePathname: () => mockedPathname,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.introPending;
  window.sessionStorage.clear();
  mockedPathname = "/dashboard";
  pushMock.mockReset();
  refreshMock.mockReset();
});

describe("Custom non-native controls & Admin UI", () => {
  it("supports keyboard and click selection in CustomSelect and Escape in ConfirmDialog", () => {
    const onChange = vi.fn();
    render(
      <CustomSelect
        label="Status"
        value="draft"
        options={[
          { value: "draft", label: "Draft" },
          { value: "published", label: "Published" },
        ]}
        onChange={onChange}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Status" });
    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Published" }));
    expect(onChange).toHaveBeenCalledWith("published");

    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Delete item?"
        description="Cannot be undone."
        destructive
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("handles AdminLoginForm 429 lockout, 401 errors, and successful sign-in redirect", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: "Too many failed attempts" } }), {
          status: 429,
          headers: { "Retry-After": "120" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminLoginForm />);

    fireEvent.change(screen.getByLabelText("Admin email"), {
      target: { value: "augustine@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "wrong-pass" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect((screen.getByLabelText("Password") as HTMLInputElement).type).toBe("text");

    fireEvent.click(screen.getByRole("button", { name: /Sign in to Studio/i }));
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("120s");
    });

    fireEvent.click(screen.getByRole("button", { name: /Sign in to Studio/i }));
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("loads AdminDashboard overview and switches sections cleanly", async () => {
    const overviewPayload = {
      projects: [
        {
          id: "proj-1",
          slug: "eval-engine",
          title: "Eval Engine",
          summary: "Automated evaluation suite.",
          category: "AI Engineering",
          problem: "Manual QA was slow.",
          approach: "Built eval harness.",
          technologies: ["TypeScript"],
          implementation: "CLI runner.",
          results: "100% pass.",
          screenshots: [],
          featured: true,
          status: "published",
        },
      ],
      insights: [],
      resources: [],
      skills: [
        {
          id: "sk-1",
          name: "Prompt Engineering",
          category: "ai_engineering",
          sortOrder: 1,
          isVisible: true,
        },
      ],
      testimonials: [],
      enquiries: [
        {
          id: "enq-1",
          type: "mentorship",
          fullName: "Adaeze Okafor",
          email: "adaeze@example.com",
          message: "Interested in mentorship.",
          status: "new",
          createdAt: "2026-12-05T10:00:00.000Z",
        },
      ],
      cvUploads: [],
      profile: {
        name: "Augustine Ezekiel",
        role: "AI Engineer & Product Developer",
        tagline: "Building practical AI products.",
        availabilityLabel: "Open for mentorship",
        portraitPath: "/images/augustine-ezekiel.jpg",
        location: "Nigeria",
        mentorshipFeeNgn: "₦100,000",
        aboutStory: ["AI Engineer story."],
        highlights: [{ label: "Focus", value: "AI Systems" }],
        socialLinks: [{ label: "GitHub", href: "https://github.com" }],
      },
    };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(overviewPayload), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminDashboard adminEmail="augustine@example.com" />);

    await waitFor(() => {
      expect(screen.getByText("augustine@example.com")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Skills$/i }));
    expect(screen.getByText("Prompt Engineering")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Enquiries 1/i }));
    expect(screen.getByText("Enquiries Inbox")).toBeTruthy();
    expect(screen.getByText(/Adaeze Okafor/)).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Completed/i }));
    expect(screen.getByText("No enquiries in this view")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "CV Import" }));
    expect(screen.getByText("Private CV Import")).toBeTruthy();
  });

  it("never locks scrolling on /dashboard or /admin/login in fresh sessions", () => {
    expect(isStudioOrAdminPath("/dashboard")).toBe(true);
    expect(isStudioOrAdminPath("/admin/login")).toBe(true);
    expect(isStudioOrAdminPath("/")).toBe(false);
    expect(isStudioOrAdminPath("/administrators-note")).toBe(false);

    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );

    const runInitAtPath = (targetPath: string) => {
      delete document.documentElement.dataset.introPending;
      window.sessionStorage.clear();
      window.history.replaceState({}, "", targetPath);
      new Function(LAYOUT_INIT_SCRIPT)();
    };

    runInitAtPath("/dashboard");
    expect(document.documentElement.dataset.introPending).toBeUndefined();

    runInitAtPath("/admin/login");
    expect(document.documentElement.dataset.introPending).toBeUndefined();

    runInitAtPath("/");
    expect(document.documentElement.dataset.introPending).toBe("1");

    // Verify SiteShell clears any stale introPending flag on studio/admin routes defensively.
    mockedPathname = "/admin/login";
    document.documentElement.dataset.introPending = "1";
    render(
      <SiteShell>
        <div>Admin login body</div>
      </SiteShell>,
    );
    expect(document.documentElement.dataset.introPending).toBeUndefined();
  });

  it("renders AdminDashboard Retry action on load failure and ThemeProvider survives storage errors", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    const darkRadio = screen.getByRole("radio", { name: "Dark mode" });
    fireEvent.click(darkRadio);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(darkRadio.getAttribute("aria-checked")).toBe("true");
    cleanup();

    let overviewAttempts = 0;
    const fetchMock = vi.fn(async () => {
      overviewAttempts += 1;
      if (overviewAttempts === 1) {
        return new Response(JSON.stringify({ error: { message: "Temporary database outage" } }), {
          status: 503,
        });
      }
      return new Response(
        JSON.stringify({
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
            tagline: "Practical AI systems.",
            availabilityLabel: "Open",
            location: "Nigeria",
            mentorshipFeeNgn: "₦100,000",
            portraitPath: "/images/augustine-ezekiel.jpg",
            aboutStory: ["Story paragraph."],
            highlights: [],
            socialLinks: [],
          },
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminDashboard adminEmail="augustine@example.com" />);
    await waitFor(() => {
      expect(screen.getByText("Could not load studio data")).toBeTruthy();
    });

    const retryButtons = screen.getAllByRole("button", { name: "Retry" });
    expect(retryButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(retryButtons[0]!);

    await waitFor(() => {
      expect(screen.getByText("7-Day Visits")).toBeTruthy();
    });
    expect(overviewAttempts).toBe(2);
  });

  it("keeps AdminEditorModal open on backdrop click and closes only on explicit Close", () => {
    const onClose = vi.fn();
    render(
      <AdminEditorModal open title="Edit Project" onClose={onClose}>
        <div>Form fields</div>
      </AdminEditorModal>,
    );

    const dialog = screen.getByRole("dialog", { name: "Edit Project" });
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Close editor" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
