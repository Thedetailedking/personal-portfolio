import { z } from "zod";
import { HttpError } from "@/lib/http-error";
import {
  createConvexAuthProvider,
  type AuthenticatedAdmin,
  type AuthProvider,
  type AuthSignInResult,
} from "@/lib/convex";
import {
  DEFAULT_LOCKOUT_MS,
  DEFAULT_MAX_FAILURES,
  LoginRateLimiter,
  throwLoginLockoutError,
} from "./rate-limiter";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required").max(256, "Password is too long"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export interface AuthServiceDeps {
  authProvider?: AuthProvider;
  rateLimiter?: LoginRateLimiter;
  clockMs?: () => number;
}

export const defaultLoginRateLimiter = new LoginRateLimiter();

function resolveAuthProvider(deps?: AuthServiceDeps): AuthProvider {
  return deps?.authProvider ?? createConvexAuthProvider();
}

function resolveRateLimiter(deps?: AuthServiceDeps): LoginRateLimiter {
  return deps?.rateLimiter ?? defaultLoginRateLimiter;
}

export function buildRateLimitKey(clientIp: string, normalizedEmail: string): string {
  return `${clientIp.trim().toLowerCase()}:${normalizedEmail.trim().toLowerCase()}`;
}

export function buildEmailRateLimitKey(normalizedEmail: string): string {
  return `email:${normalizedEmail.trim().toLowerCase()}`;
}

function hasPersistentRateLimit(authProvider: AuthProvider): authProvider is AuthProvider & {
  getLoginRateLimit: NonNullable<AuthProvider["getLoginRateLimit"]>;
  recordLoginRateLimitFailure: NonNullable<AuthProvider["recordLoginRateLimitFailure"]>;
  resetLoginRateLimit: NonNullable<AuthProvider["resetLoginRateLimit"]>;
} {
  return Boolean(
    authProvider.getLoginRateLimit &&
      authProvider.recordLoginRateLimitFailure &&
      authProvider.resetLoginRateLimit,
  );
}

export async function loginAdmin(
  rawInput: unknown,
  clientIp: string,
  deps?: AuthServiceDeps,
): Promise<AuthSignInResult> {
  const parsed = loginSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Invalid login payload", {
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    });
  }

  const { email, password } = parsed.data;
  const authProvider = resolveAuthProvider(deps);
  const usePersistentLimiter = !deps?.rateLimiter && hasPersistentRateLimit(authProvider);
  const rateLimiter = resolveRateLimiter(deps);
  const keys = [buildRateLimitKey(clientIp, email), buildEmailRateLimitKey(email)];
  const nowMs = (deps?.clockMs ?? Date.now)();

  // Check both per-IP:email and per-email lockouts so IP rotation cannot bypass brute-force limits.
  if (usePersistentLimiter) {
    for (const key of keys) {
      const record = await authProvider.getLoginRateLimit(key);
      if (record && record.lockedUntil !== null && nowMs < record.lockedUntil) {
        throwLoginLockoutError(record.lockedUntil, nowMs);
      }
    }
  } else {
    for (const key of keys) {
      rateLimiter.assertAllowed(key);
    }
  }

  const session = await authProvider.signInWithPassword(email, password);

  if (!session) {
    if (usePersistentLimiter) {
      await Promise.all(
        keys.map((key) =>
          authProvider.recordLoginRateLimitFailure(key, {
            nowMs,
            maxFailures: DEFAULT_MAX_FAILURES,
            lockoutMs: DEFAULT_LOCKOUT_MS,
          }),
        ),
      );
    } else {
      for (const key of keys) {
        rateLimiter.recordFailure(key);
      }
    }
    // Generic message prevents attackers from enumerating valid admin email addresses.
    throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  if (usePersistentLimiter) {
    await Promise.all(keys.map((key) => authProvider.resetLoginRateLimit(key)));
  } else {
    for (const key of keys) {
      rateLimiter.reset(key);
    }
  }
  return session;
}

export async function requireAdminSession(
  accessToken: string | null | undefined,
  deps?: AuthServiceDeps,
): Promise<AuthenticatedAdmin> {
  if (!accessToken || accessToken.trim() === "") {
    throw new HttpError(401, "UNAUTHORIZED", "Admin authentication required");
  }

  const authProvider = resolveAuthProvider(deps);
  const user = await authProvider.getSessionUser(accessToken);

  if (!user) {
    throw new HttpError(401, "UNAUTHORIZED", "Admin session is invalid or expired");
  }

  return user;
}

export async function logoutAdmin(
  accessToken: string | null | undefined,
  deps?: AuthServiceDeps,
): Promise<void> {
  if (!accessToken || accessToken.trim() === "") {
    return;
  }

  const authProvider = resolveAuthProvider(deps);
  await authProvider.signOut(accessToken);
}
