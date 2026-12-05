import { NextRequest, NextResponse } from "next/server";
import { HttpError, toErrorResponse } from "@/lib/http-error";
import {
  loginAdmin,
  logoutAdmin,
  requireAdminSession,
  type AuthServiceDeps,
} from "./auth-service";
import {
  ADMIN_SESSION_COOKIE,
  buildAdminSessionCookieOptions,
  buildClearSessionCookieOptions,
  extractClientIp,
} from "./cookies";

export async function handleLoginRequest(
  request: NextRequest,
  deps?: AuthServiceDeps,
): Promise<Response> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new HttpError(400, "INVALID_JSON", "Request body must be valid JSON");
    }

    const clientIp = extractClientIp(request.headers);
    const session = await loginAdmin(body, clientIp, deps);

    const response = NextResponse.json(
      {
        authenticated: true,
        user: session.user,
      },
      { status: 200 },
    );

    response.cookies.set(
      ADMIN_SESSION_COOKIE,
      session.accessToken,
      buildAdminSessionCookieOptions(),
    );

    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleLogoutRequest(
  request: NextRequest,
  deps?: AuthServiceDeps,
): Promise<Response> {
  try {
    const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    try {
      await logoutAdmin(token, deps);
    } catch {
      // Clear the browser cookie even if upstream sign-out fails so the admin is never stuck logged in.
    }

    const response = NextResponse.json({ authenticated: false }, { status: 200 });
    response.cookies.set(ADMIN_SESSION_COOKIE, "", buildClearSessionCookieOptions());
    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleSessionRequest(
  request: NextRequest,
  deps?: AuthServiceDeps,
): Promise<Response> {
  try {
    const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    if (!token) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
    }

    const user = await requireAdminSession(token, deps);
    return NextResponse.json({ authenticated: true, user }, { status: 200 });
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
    }
    return toErrorResponse(error);
  }
}
