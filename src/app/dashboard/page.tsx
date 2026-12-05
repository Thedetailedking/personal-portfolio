import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { requireDashboardAdminOrRedirect } from "./auth-guard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const admin = await requireDashboardAdminOrRedirect();
  return <AdminDashboard adminEmail={admin.email} />;
}
