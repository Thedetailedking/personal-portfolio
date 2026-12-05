import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireDashboardAdminOrRedirect } from "./auth-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await requireDashboardAdminOrRedirect();
  return <>{children}</>;
}
