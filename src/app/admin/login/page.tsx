import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { Button } from "@/components/ui/button";
import { requireAdminSession } from "@/server/auth/auth-service";
import { ADMIN_SESSION_COOKIE } from "@/server/auth/cookies";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

interface AdminLoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function AdminLoginPage({ searchParams }: AdminLoginPageProps) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (token) {
    let validSession = false;
    try {
      await requireAdminSession(token);
      validSession = true;
    } catch {
      // Invalid or expired session continues to login screen.
    }
    // Call redirect() outside try/catch so Next.js NEXT_REDIRECT error is never swallowed.
    if (validSession) {
      redirect("/dashboard");
    }
  }

  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/dashboard") ? next : "/dashboard";

  return (
    <div className="mx-auto max-w-md py-6 sm:py-12">
      <div className="card-surface rounded-[var(--radius-card)] p-6 sm:p-8">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          00 / ADMIN STUDIO
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Sign in
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          Manage projects, insights, resources, 1-on-1 training enquiries, and private CV imports.
        </p>

        <div className="mt-6">
          <AdminLoginForm nextPath={safeNext} />
        </div>

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
          <Button href="/" variant="ghost" className="w-full">
            Return to public portfolio
          </Button>
        </div>
      </div>
    </div>
  );
}
