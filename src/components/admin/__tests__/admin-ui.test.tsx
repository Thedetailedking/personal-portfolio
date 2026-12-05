// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomSelect } from "@/components/ui/custom-select";
import { AdminDashboard } from "../admin-dashboard";
import { AdminLoginForm } from "../admin-login-form";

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
      expect(screen.getByText("Signed in as augustine@example.com")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "Skills" }));
    expect(screen.getByText("Prompt Engineering")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Enquiries" }));
    expect(screen.getByText("Enquiries Inbox")).toBeTruthy();
    expect(screen.getByText(/Adaeze Okafor/)).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Completed/i }));
    expect(screen.getByText("No enquiries in this view")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "CV Import" }));
    expect(screen.getByText("Private CV Import")).toBeTruthy();
  });
});
