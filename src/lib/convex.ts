import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference, type FunctionReference } from "convex/server";
import { requireConvexEnv, requireConvexServerSecret } from "./env";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
}

export interface AuthSignInResult {
  accessToken: string;
  user: AuthenticatedAdmin;
}

export interface RateLimitRecord {
  failures: number;
  lockedUntil: number | null;
  lastFailureAt: number;
}

export interface AuthProvider {
  signInWithPassword(email: string, password: string): Promise<AuthSignInResult | null>;
  getSessionUser(accessToken: string): Promise<AuthenticatedAdmin | null>;
  signOut(accessToken: string): Promise<void>;
  getLoginRateLimit?(key: string): Promise<RateLimitRecord | null>;
  recordLoginRateLimitFailure?(
    key: string,
    options: { nowMs: number; maxFailures: number; lockoutMs: number },
  ): Promise<{ failures: number; locked: boolean }>;
  resetLoginRateLimit?(key: string): Promise<void>;
}

export interface ConvexClientLike {
  query(ref: FunctionReference<"query">, args: Record<string, unknown>): Promise<unknown>;
  mutation(ref: FunctionReference<"mutation">, args: Record<string, unknown>): Promise<unknown>;
}

export interface ConvexProviderDeps {
  createClient?: () => ConvexClientLike;
  getServerSecret?: () => string;
}

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export function createConvexHttpClient(
  rawEnv: Record<string, string | undefined> = process.env,
): ConvexHttpClient {
  const { url } = requireConvexEnv(rawEnv);
  // Instantiate a fresh client per request so stateful ConvexHttpClient instances never bleed across requests.
  return new ConvexHttpClient(url);
}

export function hashPassword(password: string, saltHex?: string): string {
  const salt = saltHex ?? randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) return false;

  // Constant-time comparison prevents timing attacks against admin password hashes.
  return timingSafeEqual(actual, expected);
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

const getAdminByEmailRef = makeFunctionReference<"query">("auth:getAdminByEmail");
const createSessionRef = makeFunctionReference<"mutation">("auth:createSession");
const getSessionByTokenHashRef = makeFunctionReference<"query">("auth:getSessionByTokenHash");
const deleteSessionByTokenHashRef = makeFunctionReference<"mutation">(
  "auth:deleteSessionByTokenHash",
);
const getLoginRateLimitRef = makeFunctionReference<"query">("auth:getLoginRateLimit");
const recordLoginRateLimitFailureRef = makeFunctionReference<"mutation">(
  "auth:recordLoginRateLimitFailure",
);
const resetLoginRateLimitRef = makeFunctionReference<"mutation">("auth:resetLoginRateLimit");
const upsertAdminUserRef = makeFunctionReference<"mutation">("auth:upsertAdminUser");

export async function upsertAdminUserInConvex(
  input: {
    email: string;
    passwordHash: string;
    createdAt: string;
  },
  deps: ConvexProviderDeps = {},
): Promise<{ id: string; email: string; created: boolean }> {
  const client = (deps.createClient ?? (() => createConvexHttpClient()))();
  const serverSecret = (deps.getServerSecret ?? (() => requireConvexServerSecret()))();
  return (await client.mutation(upsertAdminUserRef, {
    serverSecret,
    email: input.email,
    passwordHash: input.passwordHash,
    createdAt: input.createdAt,
  })) as { id: string; email: string; created: boolean };
}

export function createConvexAuthProvider(deps: ConvexProviderDeps = {}): AuthProvider {
  const getClient = deps.createClient ?? (() => createConvexHttpClient());
  const getSecret = deps.getServerSecret ?? (() => requireConvexServerSecret());

  return {
    async signInWithPassword(email: string, password: string): Promise<AuthSignInResult | null> {
      const client = getClient();
      const serverSecret = getSecret();

      const admin = (await client.query(getAdminByEmailRef, {
        serverSecret,
        email: email.toLowerCase(),
      })) as { _id: string; email: string; passwordHash: string } | null;

      if (!admin || !verifyPassword(password, admin.passwordHash)) {
        return null;
      }

      const rawToken = randomBytes(32).toString("hex");
      await client.mutation(createSessionRef, {
        serverSecret,
        adminUserId: admin._id,
        email: admin.email,
        tokenHash: hashSessionToken(rawToken),
        expiresAt: Date.now() + SESSION_DURATION_MS,
        createdAt: new Date().toISOString(),
      });

      return {
        accessToken: rawToken,
        user: {
          id: admin._id,
          email: admin.email,
        },
      };
    },

    async getSessionUser(accessToken: string): Promise<AuthenticatedAdmin | null> {
      const client = getClient();
      const serverSecret = getSecret();
      const user = (await client.query(getSessionByTokenHashRef, {
        serverSecret,
        tokenHash: hashSessionToken(accessToken),
      })) as AuthenticatedAdmin | null;
      return user ?? null;
    },

    async signOut(accessToken: string): Promise<void> {
      const client = getClient();
      const serverSecret = getSecret();
      await client.mutation(deleteSessionByTokenHashRef, {
        serverSecret,
        tokenHash: hashSessionToken(accessToken),
      });
    },

    async getLoginRateLimit(key: string): Promise<RateLimitRecord | null> {
      const client = getClient();
      const serverSecret = getSecret();
      const record = (await client.query(getLoginRateLimitRef, {
        serverSecret,
        key,
      })) as RateLimitRecord | null;
      return record ?? null;
    },

    async recordLoginRateLimitFailure(
      key: string,
      options: { nowMs: number; maxFailures: number; lockoutMs: number },
    ): Promise<{ failures: number; locked: boolean }> {
      const client = getClient();
      const serverSecret = getSecret();
      return (await client.mutation(recordLoginRateLimitFailureRef, {
        serverSecret,
        key,
        nowMs: options.nowMs,
        maxFailures: options.maxFailures,
        lockoutMs: options.lockoutMs,
      })) as { failures: number; locked: boolean };
    },

    async resetLoginRateLimit(key: string): Promise<void> {
      const client = getClient();
      const serverSecret = getSecret();
      await client.mutation(resetLoginRateLimitRef, {
        serverSecret,
        key,
      });
    },
  };
}
