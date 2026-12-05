import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthenticatedAdmin } from "@/lib/convex";
import { requireAdminSession } from "@/server/auth/auth-service";
import { ADMIN_SESSION_COOKIE } from "@/server/auth/cookies";

export async function requireDashboardAdminOrRedirect(): Promise<AuthenticatedAdmin> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  try {
    return await requireAdminSession(token);
  } catch {
    redirect("/admin/login?next=/dashboard");
  }
}
