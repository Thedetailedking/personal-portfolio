// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminNewsletterPanel } from "@/components/admin/admin-newsletter-panel";
import { FeaturedProjectsShowcase, ResourcesShowcase } from "../home-showcases";
import { NewsletterSignup } from "../newsletter-signup";
import { NewsletterUnsubscribeCard } from "../newsletter-unsubscribe-card";
import { SearchDialog, SearchExperience } from "../search-dialog";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Phase 4 Search, Newsletter & Admin Newsletter UI", () => {
  it("runs debounced global search, clears input cleanly, and handles Escape in SearchDialog", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          query: "eval",
          results: [
            {
              id: "ins-1",
              type: "insight",
              typeLabel: "Article",
              title: "Why Practical AI Starts With Evals",
              summary: "Evaluation harnesses keep production systems predictable.",
              href: "/insights/why-practical-ai-starts-with-evals",
              meta: "Evals",
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<SearchExperience />);
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "eval" } });

    await waitFor(() => {
      expect(screen.getByText("Why Practical AI Starts With Evals")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect((input as HTMLInputElement).value).toBe("");

    const onClose = vi.fn();
    render(<SearchDialog open onClose={onClose} />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("handles NewsletterSignup validation errors, subscription, and unsubscribe confirmation", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: "Please enter a valid email address" } }), {
          status: 400,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ subscribed: true, status: "active" }), { status: 201 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ unsubscribed: true }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<NewsletterSignup />);
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "bad" } });
    fireEvent.click(screen.getByRole("button", { name: "Subscribe" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("valid email");
    });

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "reader@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain("Subscribed");
    });

    render(<NewsletterUnsubscribeCard token="valid_token_123456" />);
    fireEvent.click(screen.getByRole("button", { name: "Confirm Unsubscribe" }));
    await waitFor(() => {
      expect(screen.getByText("You have been unsubscribed")).toBeTruthy();
    });
  });

  it("loads subscribers and sends newsletter broadcasts in AdminNewsletterPanel", async () => {
    const onNotify = vi.fn();
    const onError = vi.fn();
    const onAskDelete = vi.fn();

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: "sub-1",
                email: "reader@example.com",
                status: "active",
                subscribedAt: "2026-12-05T10:00:00.000Z",
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            totalRecipients: 1,
            sentCount: 1,
            failedCount: 0,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [],
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(
      <AdminNewsletterPanel
        refreshVersion={0}
        onAskDelete={onAskDelete}
        onNotify={onNotify}
        onError={onError}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("reader@example.com")).toBeTruthy();
    });

    fireEvent.change(screen.getByPlaceholderText("New Case Study: AI Triage Engine"), {
      target: { value: "Monthly Portfolio Update" },
    });
    fireEvent.change(screen.getByPlaceholderText(/Share new articles/), {
      target: { value: "New AI engineering case studies and open-source tools are live now." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Send to 1 Active/i }));

    await waitFor(() => {
      expect(onNotify).toHaveBeenCalledWith("Newsletter sent to 1/1 active subscriber(s).");
    });

    rerender(
      <AdminNewsletterPanel
        refreshVersion={1}
        onAskDelete={onAskDelete}
        onNotify={onNotify}
        onError={onError}
      />,
    );
    await waitFor(() => {
      expect(screen.queryByText("reader@example.com")).toBeNull();
    });
  });

  it("paginates FeaturedProjectsShowcase and ResourcesShowcase when more than 3 items exist", () => {
    const sampleProjects = Array.from({ length: 4 }).map((_, i) => ({
      id: `p-${i + 1}`,
      slug: `project-${i + 1}`,
      title: `Project ${i + 1}`,
      summary: "A concise project summary with enough characters.",
      category: "AI Engineering",
      problem: "Problem statement with enough characters.",
      approach: "Approach statement with enough characters.",
      technologies: ["Next.js", "TypeScript"],
      implementation: "Implementation details with enough characters.",
      results: "Results summary with enough characters.",
      screenshots: [],
      featured: true,
      status: "published" as const,
    }));

    render(<FeaturedProjectsShowcase projects={sampleProjects} />);
    expect(screen.getByText("Project 1")).toBeTruthy();
    expect(screen.queryByText("Project 4")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next featured projects" }));
    expect(screen.getByText("Project 4")).toBeTruthy();

    const sampleResources = Array.from({ length: 4 }).map((_, i) => ({
      id: `r-${i + 1}`,
      title: `Resource ${i + 1}`,
      description: "Resource description with enough characters to pass.",
      category: "AI Workflow",
      type: "download" as const,
      accessUrl: `/downloads/n8n/file-${i + 1}.json`,
      status: "published" as const,
    }));

    render(<ResourcesShowcase resources={sampleResources} />);
    expect(screen.getByRole("heading", { name: "Resource 1" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Resource 4" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next free resources" }));
    expect(screen.getByRole("heading", { name: "Resource 4" })).toBeTruthy();
  });
});
