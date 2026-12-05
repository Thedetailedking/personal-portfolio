import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as loginRoutePost } from "@/app/api/auth/login/route";
import { POST as logoutRoutePost } from "@/app/api/auth/logout/route";
import { GET as sessionRouteGet } from "@/app/api/auth/session/route";
import type { AuthenticatedAdmin, AuthProvider, AuthSignInResult } from "@/lib/convex";
import { proxy } from "@/proxy";
import { ADMIN_SESSION_COOKIE } from "@/server/auth/cookies";
import {
  handleLoginRequest,
  handleLogoutRequest,
  handleSessionRequest,
} from "@/server/auth/http-handlers";
import { LoginRateLimiter } from "@/server/auth/rate-limiter";

function createTestAuthProvider(): AuthProvider {
  const sessions = new Map<string, AuthenticatedAdmin>();

  return {
    async signInWithPassword(email: string, password: string): Promise<AuthSignInResult | null> {
      if (email === "admin@example.com" && password === "StrongPass123!") {
        const accessToken = "session-token-abc";
        const user = { id: "u-1", email };
        sessions.set(accessToken, user);
        return { accessToken, user };
      }
      return null;
    },
    async getSessionUser(accessToken: string): Promise<AuthenticatedAdmin | null> {
      return sessions.get(accessToken) ?? null;
    },
    async signOut(accessToken: string): Promise<void> {
      sessions.delete(accessToken);
    },
  };
}

describe("auth HTTP handlers & Next.js 16 proxy", () => {
  it("sets httpOnly session cookie on login, reads session, and clears cookie on logout", async () => {
    const authProvider = createTestAuthProvider();
    const rateLimiter = new LoginRateLimiter();

    const loginReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "198.51.100.22",
      },
      body: JSON.stringify({
        email: "admin@example.com",
        password: "StrongPass123!",
      }),
    });

    const loginRes = await handleLoginRequest(loginReq, { authProvider, rateLimiter });
    expect(loginRes.status).toBe(200);
    await expect(loginRes.json()).resolves.toEqual({
      authenticated: true,
      user: { id: "u-1", email: "admin@example.com" },
    });

    const setCookie = loginRes.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${ADMIN_SESSION_COOKIE}=session-token-abc`);
    expect(setCookie.toLowerCase()).toContain("httponly");

    const sessionReq = new NextRequest("http://localhost:3000/api/auth/session", {
      headers: { cookie: `${ADMIN_SESSION_COOKIE}=session-token-abc` },
    });
    const sessionRes = await handleSessionRequest(sessionReq, { authProvider });
    expect(sessionRes.status).toBe(200);
    await expect(sessionRes.json()).resolves.toEqual({
      authenticated: true,
      user: { id: "u-1", email: "admin@example.com" },
    });

    const logoutReq = new NextRequest("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: { cookie: `${ADMIN_SESSION_COOKIE}=session-token-abc` },
    });
    const logoutRes = await handleLogoutRequest(logoutReq, { authProvider });
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("set-cookie") ?? "").toContain("Max-Age=0");

    const afterLogoutRes = await handleSessionRequest(sessionReq, { authProvider });
    await expect(afterLogoutRes.json()).resolves.toEqual({
      authenticated: false,
      user: null,
    });
  });

  it("returns 400 on malformed JSON body", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{bad-json",
    });

    const res = await handleLoginRequest(req, {
      authProvider: createTestAuthProvider(),
      rateLimiter: new LoginRateLimiter(),
    });
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      error: { code: "INVALID_JSON" },
    });
  });

  it("returns unauthenticated session response when cookie is missing", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/session");
    const res = await handleSessionRequest(req, { authProvider: createTestAuthProvider() });
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ authenticated: false, user: null });
  });

  it("redirects unauthenticated /dashboard requests in src/proxy.ts and allows requests with cookie", () => {
    const unauthReq = new NextRequest("http://localhost:3000/dashboard");
    const redirectRes = proxy(unauthReq);
    expect(redirectRes.status).toBe(307);
    expect(redirectRes.headers.get("location")).toBe(
      "http://localhost:3000/admin/login?next=%2Fdashboard",
    );

    const authReq = new NextRequest("http://localhost:3000/dashboard", {
      headers: { cookie: `${ADMIN_SESSION_COOKIE}=session-token-abc` },
    });
    const nextRes = proxy(authReq);
    expect(nextRes.status).toBe(200);
  });

  it("wires Next.js App Router route.ts exports cleanly to the auth HTTP handlers", async () => {
    const badLoginReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{invalid-json",
    });
    const loginRes = await loginRoutePost(badLoginReq);
    expect(loginRes.status).toBe(400);

    const sessionRes = await sessionRouteGet(new NextRequest("http://localhost:3000/api/auth/session"));
    expect(sessionRes.status).toBe(200);
    await expect(sessionRes.json()).resolves.toEqual({ authenticated: false, user: null });

    const logoutRes = await logoutRoutePost(
      new NextRequest("http://localhost:3000/api/auth/logout", { method: "POST" }),
    );
    expect(logoutRes.status).toBe(200);
    await expect(logoutRes.json()).resolves.toEqual({ authenticated: false });
  });
});
