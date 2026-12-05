"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  InsightsAdminPanel,
  ProjectsAdminPanel,
  ResourcesAdminPanel,
  SkillsAdminPanel,
  TestimonialsAdminPanel,
} from "./admin-content-panels";
import { AdminNewsletterPanel } from "./admin-newsletter-panel";
import {
  CvImportAdminPanel,
  EnquiriesAdminPanel,
  ProfileAdminPanel,
} from "./admin-operations-panels";
import { formatAdminError, type AdminOverviewPayload, type AdminSection } from "./admin-types";

const SECTION_OPTIONS: Array<{ value: AdminSection; label: string }> = [
  { value: "overview", label: "Overview" },
  { value: "projects", label: "Projects" },
  { value: "insights", label: "Insights" },
  { value: "resources", label: "Resources" },
  { value: "skills", label: "Skills" },
  { value: "testimonials", label: "Testimonials" },
  { value: "enquiries", label: "Enquiries" },
  { value: "newsletter", label: "Newsletter" },
  { value: "cv", label: "CV Import" },
  { value: "profile", label: "Profile & Socials" },
];

export function AdminDashboard({ adminEmail }: { adminEmail: string }) {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>("overview");
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<{
    title: string;
    description: string;
    endpoint: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(formatAdminError(body, "Failed to load admin overview"));
      }
      const payload = (await res.json()) as AdminOverviewPayload;
      setErrorBanner(null);
      setData(payload);
    } catch (error) {
      setErrorBanner(error instanceof Error ? error.message : "Could not load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(formatAdminError(body, "Failed to load admin overview"));
        }
        const payload = (await res.json()) as AdminOverviewPayload;
        if (!active) return;
        setErrorBanner(null);
        setData(payload);
      })
      .catch((error) => {
        if (!active) return;
        setErrorBanner(error instanceof Error ? error.message : "Could not load dashboard data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(pendingDelete.endpoint, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(formatAdminError(body, "Delete request failed"));
      }
      setPendingDelete(null);
      setNotice("Deleted successfully.");
      await loadOverview();
    } catch (error) {
      setErrorBanner(error instanceof Error ? error.message : "Could not delete item");
    } finally {
      setDeleting(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const handleAskDelete = useCallback(
    (opts: { title: string; description: string; endpoint: string }) => setPendingDelete(opts),
    [],
  );

  const handleNotify = useCallback((msg: string) => {
    setErrorBanner(null);
    setNotice(msg);
  }, []);

  const handleError = useCallback((msg: string) => {
    setNotice(null);
    setErrorBanner(msg);
  }, []);

  const callbacks = {
    onRefresh: loadOverview,
    onAskDelete: handleAskDelete,
    onNotify: handleNotify,
    onError: handleError,
  };

  return (
    <div className="space-y-6">
      <header className="card-surface flex flex-col justify-between gap-4 rounded-[var(--radius-card)] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
            00 / ADMIN STUDIO
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Portfolio Dashboard
          </h1>
          <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
            Signed in as {adminEmail}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => void loadOverview()} disabled={loading}>
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Refresh</span>
          </Button>
          <Button variant="secondary" onClick={() => void handleSignOut()} disabled={signingOut}>
            <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
          </Button>
        </div>
      </header>

      {/* Mobile Select + Desktop Tab Strip */}
      <div className="md:hidden">
        <CustomSelect
          label="Dashboard Section"
          value={section}
          options={SECTION_OPTIONS}
          onChange={(val) => setSection(val as AdminSection)}
        />
      </div>

      <nav
        aria-label="Dashboard sections"
        className="hidden flex-wrap gap-1.5 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 md:flex"
      >
        {SECTION_OPTIONS.map((item) => {
          const active = section === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setSection(item.value)}
              className={`min-h-11 rounded-[var(--radius-control)] px-3.5 text-sm font-medium transition-colors duration-150 ${
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {notice ? (
        <div
          role="status"
          className="rounded-[var(--radius-control)] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent-text)]"
        >
          {notice}
        </div>
      ) : null}

      {errorBanner ? (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-[var(--status-danger)]/40 bg-[var(--bg-subtle)] px-4 py-3 text-sm text-[var(--status-danger)]"
        >
          {errorBanner}
        </div>
      ) : null}

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="card-surface h-28 animate-pulse rounded-[var(--radius-card)] bg-[var(--bg-subtle)]"
            />
          ))}
        </div>
      ) : data ? (
        <>
          {section === "overview" ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Projects",
                  total: data.projects.length,
                  detail: `${data.projects.filter((p) => p.status === "published").length} published`,
                  target: "projects" as AdminSection,
                },
                {
                  label: "Insights",
                  total: data.insights.length,
                  detail: `${data.insights.filter((i) => i.status === "published").length} published`,
                  target: "insights" as AdminSection,
                },
                {
                  label: "Resources",
                  total: data.resources.length,
                  detail: `${data.resources.filter((r) => r.status === "published").length} live`,
                  target: "resources" as AdminSection,
                },
                {
                  label: "Enquiries",
                  total: data.enquiries.length,
                  detail: `${data.enquiries.filter((e) => e.status === "new").length} new`,
                  target: "enquiries" as AdminSection,
                },
                {
                  label: "Skills",
                  total: data.skills.length,
                  detail: `${data.skills.filter((s) => s.isVisible).length} visible`,
                  target: "skills" as AdminSection,
                },
                {
                  label: "Testimonials",
                  total: data.testimonials.length,
                  detail: `${data.testimonials.filter((t) => t.status === "published").length} published`,
                  target: "testimonials" as AdminSection,
                },
                {
                  label: "Private CVs",
                  total: data.cvUploads.length,
                  detail: `${data.cvUploads.filter((c) => c.status === "pending").length} pending review`,
                  target: "cv" as AdminSection,
                },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setSection(stat.target)}
                  className="card-surface card-interactive flex flex-col justify-between rounded-[var(--radius-card)] p-5 text-left"
                >
                  <p className="font-mono text-xs text-[var(--text-muted)]">{stat.label}</p>
                  <p className="mt-2 text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                    {stat.total}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--accent-text)]">{stat.detail}</p>
                </button>
              ))}
            </div>
          ) : null}

          {section === "projects" ? (
            <ProjectsAdminPanel items={data.projects} callbacks={callbacks} />
          ) : null}
          {section === "insights" ? (
            <InsightsAdminPanel items={data.insights} callbacks={callbacks} />
          ) : null}
          {section === "resources" ? (
            <ResourcesAdminPanel items={data.resources} callbacks={callbacks} />
          ) : null}
          {section === "skills" ? (
            <SkillsAdminPanel items={data.skills} callbacks={callbacks} />
          ) : null}
          {section === "testimonials" ? (
            <TestimonialsAdminPanel items={data.testimonials} callbacks={callbacks} />
          ) : null}
          {section === "enquiries" ? (
            <EnquiriesAdminPanel items={data.enquiries} callbacks={callbacks} />
          ) : null}
          {section === "newsletter" ? (
            <AdminNewsletterPanel
              onAskDelete={handleAskDelete}
              onNotify={handleNotify}
              onError={handleError}
            />
          ) : null}
          {section === "cv" ? (
            <CvImportAdminPanel items={data.cvUploads} callbacks={callbacks} />
          ) : null}
          {section === "profile" ? (
            <ProfileAdminPanel profile={data.profile} callbacks={callbacks} />
          ) : null}
        </>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title ?? ""}
        description={pendingDelete?.description ?? ""}
        confirmLabel="Delete"
        destructive
        pending={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
