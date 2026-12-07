import { describe, expect, it, vi, beforeEach } from "vitest";

const redirectMock = vi.fn((url: string): never => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

const cookiesMock = vi.fn();
const requireAdminSessionMock = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("next/headers", () => ({
  cookies: () => cookiesMock(),
}));

vi.mock("@/server/auth/auth-service", () => ({
  requireAdminSession: (...args: unknown[]) => requireAdminSessionMock(...args),
}));

import AdminRootPage from "@/app/admin/page";
import AdminLoginPage from "@/app/admin/login/page";
import MentorshipRedirectPage from "@/app/mentorship/page";
import { ADMIN_SESSION_COOKIE } from "@/server/auth/cookies";
import { requireDashboardAdminOrRedirect } from "../auth-guard";
import DashboardPage from "../page";

describe("Dashboard, Admin & Mentorship SSR auth guards and redirects", () => {
  beforeEach(() => {
    redirectMock.mockClear();
    cookiesMock.mockReset();
    requireAdminSessionMock.mockReset();
  });

  it("redirects unauthenticated or expired /dashboard visits to /admin/login?next=/dashboard", async () => {
    cookiesMock.mockResolvedValue({
      get: () => undefined,
    });
    requireAdminSessionMock.mockRejectedValueOnce(new Error("Missing token"));

    await expect(requireDashboardAdminOrRedirect()).rejects.toThrow(
      "NEXT_REDIRECT:/admin/login?next=/dashboard",
    );
    expect(redirectMock).toHaveBeenCalledWith("/admin/login?next=/dashboard");

    cookiesMock.mockResolvedValue({
      get: (name: string) =>
        name === ADMIN_SESSION_COOKIE ? { value: "expired-session" } : undefined,
    });
    requireAdminSessionMock.mockRejectedValueOnce(new Error("Invalid session"));

    await expect(DashboardPage()).rejects.toThrow(
      "NEXT_REDIRECT:/admin/login?next=/dashboard",
    );
  });

  it("returns verified admin user and renders AdminDashboard when /dashboard session cookie is valid", async () => {
    cookiesMock.mockResolvedValue({
      get: (name: string) =>
        name === ADMIN_SESSION_COOKIE ? { value: "valid-token" } : undefined,
    });
    requireAdminSessionMock.mockResolvedValueOnce({
      id: "admin-1",
      email: "augustine@example.com",
    });

    const admin = await requireDashboardAdminOrRedirect();
    expect(admin).toEqual({ id: "admin-1", email: "augustine@example.com" });

    cookiesMock.mockResolvedValue({
      get: (name: string) =>
        name === ADMIN_SESSION_COOKIE ? { value: "valid-token" } : undefined,
    });
    requireAdminSessionMock.mockResolvedValueOnce({
      id: "admin-1",
      email: "augustine@example.com",
    });

    const element = await DashboardPage();
    expect(element.props).toEqual({ adminEmail: "augustine@example.com" });
  });

  it("redirects /admin to /dashboard, /mentorship to /training, and signed-in /admin/login visits to /dashboard", async () => {
    expect(() => AdminRootPage()).toThrow("NEXT_REDIRECT:/dashboard");
    expect(() => MentorshipRedirectPage()).toThrow("NEXT_REDIRECT:/training");

    cookiesMock.mockResolvedValue({
      get: (name: string) =>
        name === ADMIN_SESSION_COOKIE ? { value: "valid-token" } : undefined,
    });
    requireAdminSessionMock.mockResolvedValueOnce({
      id: "admin-1",
      email: "augustine@example.com",
    });

    await expect(
      AdminLoginPage({ searchParams: Promise.resolve({ next: "/dashboard" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/dashboard");
  });
});
