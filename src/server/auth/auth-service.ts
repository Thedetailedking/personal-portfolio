import { z } from "zod";
import { HttpError } from "@/lib/http-error";
import {
  createConvexAuthProvider,
  type AuthenticatedAdmin,
  type AuthProvider,
  type AuthSignInResult,
} from "@/lib/convex";
import { LoginRateLimiter } from "./rate-limiter";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required").max(256, "Password is too long"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export interface AuthServiceDeps {
  authProvider?: AuthProvider;
  rateLimiter?: LoginRateLimiter;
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
  const rateLimiter = resolveRateLimiter(deps);
  const rateLimitKey = buildRateLimitKey(clientIp, email);

  // Check lockout before hitting the auth provider so locked callers cannot brute-force credentials.
  rateLimiter.assertAllowed(rateLimitKey);

  const authProvider = resolveAuthProvider(deps);
  const session = await authProvider.signInWithPassword(email, password);

  if (!session) {
    rateLimiter.recordFailure(rateLimitKey);
    // Generic message prevents attackers from enumerating valid admin email addresses.
    throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  rateLimiter.reset(rateLimitKey);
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
