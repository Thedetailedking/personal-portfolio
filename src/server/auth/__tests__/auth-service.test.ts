import { describe, expect, it } from "vitest";
import { HttpError } from "@/lib/http-error";
import type { AuthenticatedAdmin, AuthProvider, AuthSignInResult } from "@/lib/convex";
import { loginAdmin, logoutAdmin, requireAdminSession } from "../auth-service";
import {
  buildAdminSessionCookieOptions,
  buildClearSessionCookieOptions,
  extractClientIp,
} from "../cookies";
import { LoginRateLimiter } from "../rate-limiter";

function createInMemoryAuthProvider(): AuthProvider & {
  activeTokens: Map<string, AuthenticatedAdmin>;
} {
  const activeTokens = new Map<string, AuthenticatedAdmin>();
  const validAdmin = {
    id: "admin-1",
    email: "owner@example.com",
    password: "CorrectHorseBatteryStaple!",
  };

  return {
    activeTokens,
    async signInWithPassword(email: string, password: string): Promise<AuthSignInResult | null> {
      if (email === validAdmin.email && password === validAdmin.password) {
        const accessToken = `token-${activeTokens.size + 1}`;
        const user: AuthenticatedAdmin = { id: validAdmin.id, email: validAdmin.email };
        activeTokens.set(accessToken, user);
        return { accessToken, user };
      }
      return null;
    },
    async getSessionUser(accessToken: string): Promise<AuthenticatedAdmin | null> {
      return activeTokens.get(accessToken) ?? null;
    },
    async signOut(accessToken: string): Promise<void> {
      activeTokens.delete(accessToken);
    },
  };
}

describe("admin auth service", () => {
  it("authenticates a valid admin and verifies the issued session", async () => {
    const authProvider = createInMemoryAuthProvider();
    const rateLimiter = new LoginRateLimiter();

    const session = await loginAdmin(
      { email: "  OWNER@example.com ", password: "CorrectHorseBatteryStaple!" },
      "203.0.113.10",
      { authProvider, rateLimiter },
    );

    expect(session.user).toEqual({ id: "admin-1", email: "owner@example.com" });
    expect(session.accessToken).toBeTruthy();

    const verifiedUser = await requireAdminSession(session.accessToken, { authProvider });
    expect(verifiedUser).toEqual(session.user);
  });

  it("rejects malformed payloads with HTTP 400 validation error", async () => {
    const authProvider = createInMemoryAuthProvider();
    const rateLimiter = new LoginRateLimiter();

    await expect(
      loginAdmin({ email: "not-an-email", password: "" }, "203.0.113.10", {
        authProvider,
        rateLimiter,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });
  });

  it("returns generic 401 on wrong password and locks out after 5 consecutive failures", async () => {
    let currentTime = 1_000_000;
    const authProvider = createInMemoryAuthProvider();
    const rateLimiter = new LoginRateLimiter({
      maxFailures: 5,
      lockoutMs: 60_000,
      now: () => currentTime,
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        loginAdmin({ email: "owner@example.com", password: "wrong-password" }, "198.51.100.5", {
          authProvider,
          rateLimiter,
        }),
      ).rejects.toMatchObject({
        status: 401,
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      });
    }

    // Even a correct password must be rejected while the 5-failure lockout is active.
    let lockedError: unknown;
    try {
      await loginAdmin(
        { email: "owner@example.com", password: "CorrectHorseBatteryStaple!" },
        "198.51.100.5",
        { authProvider, rateLimiter },
      );
    } catch (error) {
      lockedError = error;
    }

    expect(lockedError).toBeInstanceOf(HttpError);
    expect((lockedError as HttpError).status).toBe(429);
    expect((lockedError as HttpError).headers?.["Retry-After"]).toBe("60");

    // Advancing clock past lockoutMs restores access.
    currentTime += 60_001;
    const recovered = await loginAdmin(
      { email: "owner@example.com", password: "CorrectHorseBatteryStaple!" },
      "198.51.100.5",
      { authProvider, rateLimiter },
    );
    expect(recovered.user.email).toBe("owner@example.com");
  });

  it("rejects missing, unknown, or logged-out tokens in requireAdminSession", async () => {
    const authProvider = createInMemoryAuthProvider();
    const rateLimiter = new LoginRateLimiter();

    await expect(requireAdminSession(undefined, { authProvider })).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });

    const session = await loginAdmin(
      { email: "owner@example.com", password: "CorrectHorseBatteryStaple!" },
      "198.51.100.9",
      { authProvider, rateLimiter },
    );

    await logoutAdmin(session.accessToken, { authProvider });

    await expect(requireAdminSession(session.accessToken, { authProvider })).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });
  });

  it("builds secure httpOnly cookie options and extracts client IP safely", () => {
    const prodCookie = buildAdminSessionCookieOptions(true);
    expect(prodCookie.httpOnly).toBe(true);
    expect(prodCookie.secure).toBe(true);
    expect(prodCookie.sameSite).toBe("lax");

    const clearedCookie = buildClearSessionCookieOptions(false);
    expect(clearedCookie.maxAge).toBe(0);
    expect(clearedCookie.secure).toBe(false);

    const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(extractClientIp(headers)).toBe("203.0.113.7");
    expect(extractClientIp(new Headers())).toBe("unknown");
  });

  it("prunes stale and expired keys when maxTrackedKeys capacity is reached", () => {
    let currentTime = 10_000;
    const rateLimiter = new LoginRateLimiter({
      maxFailures: 2,
      lockoutMs: 5_000,
      maxTrackedKeys: 2,
      now: () => currentTime,
    });

    rateLimiter.recordFailure("ip-1:a@example.com");
    rateLimiter.recordFailure("ip-1:a@example.com");
    rateLimiter.recordFailure("ip-2:b@example.com");

    currentTime += 6_000;
    const result = rateLimiter.recordFailure("ip-3:c@example.com");
    expect(result).toEqual({ failures: 1, locked: false });
    expect(() => rateLimiter.assertAllowed("ip-1:a@example.com")).not.toThrow();
  });
});
