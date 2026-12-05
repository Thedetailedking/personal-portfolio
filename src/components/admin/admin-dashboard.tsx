"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Cpu,
  FileUp,
  FolderKanban,
  Home,
  Inbox,
  LogOut,
  Mail,
  MessageSquareQuote,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  UserCheck,
} from "lucide-react";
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
import { AnalyticsStudioPanel } from "./analytics-studio-panel";
import { ContentPlannerPanel } from "./content-planner-panel";
import { SiteSettingsPanel } from "./site-settings-panel";
import { SocialStudioPanel, type SocialSourcePrefill } from "./social-studio-panel";

interface NavGroup {
  group: string;
  items: Array<{
    value: AdminSection;
    label: string;
    icon: typeof Home;
  }>;
}

const STUDIO_NAV_GROUPS: NavGroup[] = [
  {
    group: "Studio Workspace",
    items: [
      { value: "overview", label: "Overview", icon: Home },
      { value: "planner", label: "Content Planner", icon: Sparkles },
      { value: "analytics", label: "Analytics & Video", icon: BarChart3 },
      { value: "social", label: "Social Studio", icon: Send },
    ],
  },
  {
    group: "Public Portfolio",
    items: [
      { value: "projects", label: "Projects", icon: FolderKanban },
      { value: "insights", label: "Insights", icon: BookOpen },
      { value: "resources", label: "Resources", icon: Briefcase },
      { value: "skills", label: "Skills", icon: Cpu },
      { value: "testimonials", label: "Testimonials", icon: MessageSquareQuote },
    ],
  },
  {
    group: "Audience & Identity",
    items: [
      { value: "enquiries", label: "Enquiries", icon: Inbox },
      { value: "newsletter", label: "Newsletter", icon: Mail },
      { value: "cv", label: "CV Import", icon: FileUp },
      { value: "profile", label: "Site, Bio & Mentorship", icon: UserCheck },
      { value: "settings", label: "Settings & AI Keys", icon: Settings },
    ],
  },
];

const SECTION_OPTIONS: Array<{ value: AdminSection; label: string }> = STUDIO_NAV_GROUPS.flatMap(
  (g) => g.items.map((item) => ({ value: item.value, label: `${g.group}: ${item.label}` })),
);

export function AdminDashboard({ adminEmail }: { adminEmail: string }) {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>("overview");
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [socialPrefill, setSocialPrefill] = useState<SocialSourcePrefill | null>(null);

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

  const draftCount = data
    ? data.projects.filter((p) => p.status === "draft").length +
      data.insights.filter((i) => i.status === "draft").length
    : 0;

  return (
    <div className="space-y-6">
      <header className="card-surface flex flex-col justify-between gap-4 rounded-[var(--radius-card)] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
            00 / CREATOR & PORTFOLIO STUDIO
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Portfolio Studio Dashboard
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

      {/* Mobile Section Selector */}
      <div className="lg:hidden">
        <CustomSelect
          label="Studio Section"
          value={section}
          options={SECTION_OPTIONS}
          onChange={(val) => setSection(val as AdminSection)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[250px_1fr] lg:items-start">
        {/* Desktop Studio Sidebar */}
        <aside className="hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 lg:sticky lg:top-24 lg:block">
          <nav aria-label="Studio navigation" className="space-y-5">
            {STUDIO_NAV_GROUPS.map((group) => (
              <div key={group.group} className="space-y-1">
                <p className="px-3 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {group.group}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setSection(item.value)}
                        className={`flex min-h-10 w-full items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm font-medium transition-colors duration-150 ${
                          active
                            ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Studio Workspace */}
        <div className="min-w-0 space-y-6">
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
                <div className="space-y-6">
                  {/* Studio Quick Launch */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => setSection("planner")}
                      className="card-surface card-interactive rounded-[var(--radius-card)] border border-[var(--accent)]/30 p-4 text-left"
                    >
                      <p className="font-mono text-xs text-[var(--accent-text)]">PLAN & PREVIEW</p>
                      <p className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                        Content Planner
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {draftCount} draft(s) in pipeline
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSection("analytics")}
                      className="card-surface card-interactive rounded-[var(--radius-card)] p-4 text-left"
                    >
                      <p className="font-mono text-xs text-[var(--accent-text)]">GROWTH TELEMETRY</p>
                      <p className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                        Analytics & Video
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Traffic trends & video reach
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSection("social")}
                      className="card-surface card-interactive rounded-[var(--radius-card)] p-4 text-left"
                    >
                      <p className="font-mono text-xs text-[var(--accent-text)]">DISTRIBUTION</p>
                      <p className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                        Social Studio
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Draft, queue & copy-handoff
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSection("settings")}
                      className="card-surface card-interactive rounded-[var(--radius-card)] p-4 text-left"
                    >
                      <p className="font-mono text-xs text-[var(--accent-text)]">GROQ AI & SEED</p>
                      <p className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                        Settings & Starter Data
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        API key, model & starter pack
                      </p>
                    </button>
                  </div>

                  {/* Portfolio Entity Counts */}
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
                        <p className="mt-1 font-mono text-xs text-[var(--accent-text)]">
                          {stat.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {section === "analytics" ? (
                <AnalyticsStudioPanel onNotify={handleNotify} onError={handleError} />
              ) : null}

              {section === "planner" ? (
                <ContentPlannerPanel
                  projects={data.projects}
                  insights={data.insights}
                  onRefresh={loadOverview}
                  onJumpToSection={(target) => setSection(target)}
                  onDraftSocialFromSource={(source) => {
                    setSocialPrefill(source);
                    setSection("social");
                  }}
                  onNotify={handleNotify}
                  onError={handleError}
                />
              ) : null}

              {section === "social" ? (
                <SocialStudioPanel
                  prefill={socialPrefill}
                  onClearPrefill={() => setSocialPrefill(null)}
                  onNotify={handleNotify}
                  onError={handleError}
                />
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
              {section === "settings" ? (
                <SiteSettingsPanel
                  onRefreshAll={loadOverview}
                  onNotify={handleNotify}
                  onError={handleError}
                />
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title ?? "Confirm delete"}
        description={pendingDelete?.description ?? ""}
        confirmLabel="Delete"
        destructive
        pending={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
