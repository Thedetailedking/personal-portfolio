import { describe, expect, it } from "vitest";
import { parseEnv, requireConvexEnv, requireConvexServerSecret } from "../env";
import { HttpError, toErrorResponse } from "../http-error";

describe("env parsing & Convex config validation", () => {
  it("allows empty optional env values during offline build and test", () => {
    const parsed = parseEnv({
      NEXT_PUBLIC_CONVEX_URL: "",
      CONVEX_SERVER_SECRET: "   ",
      CONVEX_DEPLOY_KEY: undefined,
    });

    expect(parsed.NEXT_PUBLIC_CONVEX_URL).toBeUndefined();
    expect(parsed.CONVEX_SERVER_SECRET).toBeUndefined();
    expect(parsed.CONVEX_DEPLOY_KEY).toBeUndefined();
  });

  it("rejects malformed Convex URLs immediately", () => {
    expect(() =>
      parseEnv({
        NEXT_PUBLIC_CONVEX_URL: "not-a-valid-url",
      }),
    ).toThrowError(HttpError);

    try {
      parseEnv({ NEXT_PUBLIC_CONVEX_URL: "not-a-valid-url" });
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
      expect((error as HttpError).status).toBe(500);
      expect((error as HttpError).code).toBe("ENV_INVALID");
    }
  });

  it("throws 503 HttpError when Convex URL or server secret is missing at call time", () => {
    try {
      requireConvexEnv({});
      expect.unreachable("Expected requireConvexEnv to throw");
    } catch (error) {
      expect((error as HttpError).status).toBe(503);
      expect((error as HttpError).code).toBe("CONVEX_NOT_CONFIGURED");
    }

    try {
      requireConvexServerSecret({
        NEXT_PUBLIC_CONVEX_URL: "https://demo.convex.cloud",
      });
      expect.unreachable("Expected requireConvexServerSecret to throw");
    } catch (error) {
      expect((error as HttpError).status).toBe(503);
      expect((error as HttpError).code).toBe("CONVEX_SERVER_SECRET_MISSING");
    }
  });

  it("returns normalized Convex config and strips trailing slashes when valid credentials are present", () => {
    const config = requireConvexEnv({
      NEXT_PUBLIC_CONVEX_URL: "https://demo.convex.cloud/",
      CONVEX_SERVER_SECRET: "server-secret-456",
    });

    expect(config).toEqual({
      url: "https://demo.convex.cloud",
      serverSecret: "server-secret-456",
    });

    expect(
      requireConvexServerSecret({
        NEXT_PUBLIC_CONVEX_URL: "https://demo.convex.cloud",
        CONVEX_SERVER_SECRET: "server-secret-456",
      }),
    ).toBe("server-secret-456");
  });
});

describe("HttpError & toErrorResponse", () => {
  it("serializes HttpError with status, code, details, and custom headers", async () => {
    const error = new HttpError(429, "RATE_LIMITED", "Too many attempts", {
      details: { retryAfterSeconds: 60 },
      headers: { "Retry-After": "60" },
    });

    const response = toErrorResponse(error);
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "RATE_LIMITED",
        message: "Too many attempts",
        details: { retryAfterSeconds: 60 },
      },
    });
  });

  it("masks unexpected internal errors as 500 without leaking raw messages", async () => {
    const response = toErrorResponse(new Error("database password leaked"));
    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred",
      },
    });
  });
});
