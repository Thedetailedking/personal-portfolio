export const ADMIN_SESSION_COOKIE = "portfolio_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface SessionCookieOptions {
  httpOnly: boolean;
  sameSite: "lax";
  secure: boolean;
  path: string;
  maxAge: number;
}

export function buildAdminSessionCookieOptions(
  isProduction: boolean = process.env.NODE_ENV === "production",
): SessionCookieOptions {
  // httpOnly prevents client-side JS from reading the admin session token on XSS.
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function buildClearSessionCookieOptions(
  isProduction: boolean = process.env.NODE_ENV === "production",
): SessionCookieOptions {
  return {
    ...buildAdminSessionCookieOptions(isProduction),
    maxAge: 0,
  };
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }
  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}
