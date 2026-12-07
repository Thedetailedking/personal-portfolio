import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  createConvexAuthProvider,
  createConvexHttpClient,
  hashPassword,
  hashSessionToken,
  verifyPassword,
  type ConvexClientLike,
} from "../convex";
import { HttpError } from "../http-error";
import { getDefaultContentRepository, InMemoryContentRepository } from "@/server/content/content-repository";

describe("Convex adapter & auth crypto helpers", () => {
  it("throws 503 when NEXT_PUBLIC_CONVEX_URL is missing", () => {
    expect(() => createConvexHttpClient({})).toThrowError(HttpError);
    expect(() => getDefaultContentRepository({ NODE_ENV: "production" })).toThrowError(
      expect.objectContaining({ status: 503, code: "SERVER_CONFIG_ERROR" }),
    );
    expect(getDefaultContentRepository({ NODE_ENV: "test" })).toBeInstanceOf(
      InMemoryContentRepository,
    );
  });

  it("creates fresh per-request ConvexHttpClient instances when configured", () => {
    const clientA = createConvexHttpClient({
      NEXT_PUBLIC_CONVEX_URL: "https://demo-project.convex.cloud",
    });
    const clientB = createConvexHttpClient({
      NEXT_PUBLIC_CONVEX_URL: "https://demo-project.convex.cloud",
    });
    expect(clientA).toBeDefined();
    expect(clientB).toBeDefined();
    expect(clientA).not.toBe(clientB);
  });

  it("hashes and verifies admin passwords with scrypt + timingSafeEqual", () => {
    const stored = hashPassword("StrongPortfolioPass!2026");
    expect(stored).toContain(":");
    expect(verifyPassword("StrongPortfolioPass!2026", stored)).toBe(true);
    expect(verifyPassword("wrong-password", stored)).toBe(false);
    expect(verifyPassword("anything", "malformed-hash")).toBe(false);
    expect(verifyPassword("anything", "salt:short")).toBe(false);
  });

  it("hashes session tokens deterministically with SHA-256", () => {
    const hash1 = hashSessionToken("raw-token-abc");
    const hash2 = hashSessionToken("raw-token-abc");
    const hash3 = hashSessionToken("raw-token-xyz");

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
    expect(hash1).toHaveLength(64);
  });

  it("wires signInWithPassword, getSessionUser, and signOut with serverSecret and SHA-256 tokenHash", async () => {
    const storedPasswordHash = hashPassword("AdminSecret!2026");
    const sessions = new Map<string, { id: string; email: string }>();
    const receivedSecrets: string[] = [];

    const fakeClient: ConvexClientLike = {
      async query(_ref, args) {
        receivedSecrets.push(String(args.serverSecret));
        if ("email" in args) {
          return args.email === "augustine@example.com"
            ? { _id: "admin_doc_1", email: "augustine@example.com", passwordHash: storedPasswordHash }
            : null;
        }
        if ("tokenHash" in args) {
          return sessions.get(String(args.tokenHash)) ?? null;
        }
        return null;
      },
      async mutation(_ref, args) {
        receivedSecrets.push(String(args.serverSecret));
        if ("adminUserId" in args) {
          sessions.set(String(args.tokenHash), {
            id: String(args.adminUserId),
            email: String(args.email),
          });
        } else if ("tokenHash" in args) {
          sessions.delete(String(args.tokenHash));
        }
        return { ok: true };
      },
    };

    const provider = createConvexAuthProvider({
      createClient: () => fakeClient,
      getServerSecret: () => "test-server-secret",
    });

    const badLogin = await provider.signInWithPassword("augustine@example.com", "wrong");
    expect(badLogin).toBeNull();

    const goodLogin = await provider.signInWithPassword("AUGUSTINE@example.com", "AdminSecret!2026");
    expect(goodLogin).not.toBeNull();
    expect(goodLogin!.user).toEqual({ id: "admin_doc_1", email: "augustine@example.com" });
    // Raw token must never be stored directly as the session key; only its SHA-256 hash.
    expect(sessions.has(goodLogin!.accessToken)).toBe(false);
    expect(sessions.has(hashSessionToken(goodLogin!.accessToken))).toBe(true);

    const sessionUser = await provider.getSessionUser(goodLogin!.accessToken);
    expect(sessionUser).toEqual({ id: "admin_doc_1", email: "augustine@example.com" });

    await provider.signOut(goodLogin!.accessToken);
    expect(await provider.getSessionUser(goodLogin!.accessToken)).toBeNull();
    expect(receivedSecrets.every((s) => s === "test-server-secret")).toBe(true);
  });

  it("wires persistent login rate limit helpers with serverSecret", async () => {
    const store = new Map<string, { failures: number; lockedUntil: number | null; lastFailureAt: number }>();
    const secrets: string[] = [];

    const fakeClient: ConvexClientLike = {
      async query(_ref, args) {
        secrets.push(String(args.serverSecret));
        if ("key" in args) {
          return store.get(String(args.key)) ?? null;
        }
        return null;
      },
      async mutation(_ref, args) {
        secrets.push(String(args.serverSecret));
        const key = String(args.key);
        if ("nowMs" in args) {
          const existing = store.get(key);
          const failures = (existing?.failures ?? 0) + 1;
          const lockedUntil =
            failures >= Number(args.maxFailures)
              ? Number(args.nowMs) + Number(args.lockoutMs)
              : null;
          store.set(key, { failures, lockedUntil, lastFailureAt: Number(args.nowMs) });
          return { failures, locked: lockedUntil !== null };
        }
        store.delete(key);
        return { ok: true };
      },
    };

    const provider = createConvexAuthProvider({
      createClient: () => fakeClient,
      getServerSecret: () => "rate-limit-secret",
    });

    expect(await provider.getLoginRateLimit?.("email:owner@example.com")).toBeNull();
    const res = await provider.recordLoginRateLimitFailure?.("email:owner@example.com", {
      nowMs: 1_000,
      maxFailures: 2,
      lockoutMs: 60_000,
    });
    expect(res).toEqual({ failures: 1, locked: false });
    expect(await provider.getLoginRateLimit?.("email:owner@example.com")).toEqual({
      failures: 1,
      lockedUntil: null,
      lastFailureAt: 1_000,
    });
    await provider.resetLoginRateLimit?.("email:owner@example.com");
    expect(await provider.getLoginRateLimit?.("email:owner@example.com")).toBeNull();
    expect(secrets.every((s) => s === "rate-limit-secret")).toBe(true);
  });

  it("structural guard: every exported Convex query and mutation enforces constant-time assertServerSecret", () => {
    const convexDir = path.resolve(process.cwd(), "convex");
    for (const fileName of ["auth.ts", "content.ts"]) {
      const source = readFileSync(path.join(convexDir, fileName), "utf8");
      expect(source).toContain("constantTimeEqualStrings");
      expect(source).not.toContain("provided !== expected");
      const exports = source.split(/export const \w+ = (?:queryGeneric|mutationGeneric)\(/).slice(1);
      expect(exports.length).toBeGreaterThan(0);
      for (const block of exports) {
        expect(block).toContain("assertServerSecret(args.serverSecret)");
      }
    }

    const seedRunnerSource = readFileSync(
      path.resolve(process.cwd(), "src/server/content/seed-runner.ts"),
      "utf8",
    );
    expect(seedRunnerSource).not.toContain("makeFunctionReference");
  });
});
