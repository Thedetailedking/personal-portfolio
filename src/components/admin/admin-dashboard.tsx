"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileUp,
  FolderKanban,
  Home,
  Inbox,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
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

interface NavItem {
  value: AdminSection;
  label: string;
  description: string;
  icon: typeof Home;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

const STUDIO_NAV_GROUPS: NavGroup[] = [
  {
    group: "Studio Workspace",
    items: [
      { value: "overview", label: "Overview", description: "Daily cockpit & pending queue", icon: Home },
      { value: "planner", label: "Content Planner", description: "Ideas, drafts & publishing", icon: Sparkles },
      { value: "analytics", label: "Analytics & Video", description: "Traffic, funnel & video reach", icon: BarChart3 },
      { value: "social", label: "Social Studio", description: "Repurpose & schedule channels", icon: Send },
    ],
  },
  {
    group: "Public Portfolio",
    items: [
      { value: "projects", label: "Projects", description: "Case studies & featured work", icon: FolderKanban },
      { value: "insights", label: "Insights", description: "Articles, notes & videos", icon: BookOpen },
      { value: "resources", label: "Resources", description: "Repos, downloads & tools", icon: Briefcase },
      { value: "skills", label: "Skills", description: "Capabilities & custom groups", icon: Cpu },
      { value: "testimonials", label: "Testimonials", description: "Client & learner quotes", icon: MessageSquareQuote },
    ],
  },
  {
    group: "Audience & Identity",
    items: [
      { value: "enquiries", label: "Enquiries", description: "Training & client leads", icon: Inbox },
      { value: "newsletter", label: "Newsletter", description: "Subscribers & broadcasts", icon: Mail },
      { value: "cv", label: "CV Import", description: "PDF upload & Groq AI parse", icon: FileUp },
      { value: "profile", label: "Site, Bio & Training", description: "Bio, experience, journey & fees", icon: UserCheck },
      { value: "settings", label: "Settings & AI Keys", description: "Groq, Deepgram & starter pack", icon: Settings },
    ],
  },
];

const MOBILE_PRIMARY_TABS: Array<{ value: AdminSection; label: string; icon: typeof Home }> = [
  { value: "overview", label: "Overview", icon: Home },
  { value: "planner", label: "Planner", icon: Sparkles },
  { value: "analytics", label: "Analytics", icon: BarChart3 },
  { value: "social", label: "Social", icon: Send },
];

export function AdminDashboard({ adminEmail }: { adminEmail: string }) {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>("overview");
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [socialPrefill, setSocialPrefill] = useState<SocialSourcePrefill | null>(null);
  const [editingTarget, setEditingTarget] = useState<{
    section: "projects" | "insights";
    id: string;
  } | null>(null);

  const [pendingDelete, setPendingDelete] = useState<{
    title: string;
    description: string;
    endpoint: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [newsletterRefreshVersion, setNewsletterRefreshVersion] = useState(0);

  const loadOverview = useCallback(async () => {
    setLoading(true);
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

  useEffect(() => {
    if (!mobileMoreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMoreOpen]);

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
      setNewsletterRefreshVersion((prev) => prev + 1);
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

  const activeNavMeta = useMemo(() => {
    for (const group of STUDIO_NAV_GROUPS) {
      const match = group.items.find((item) => item.value === section);
      if (match) return match;
    }
    return STUDIO_NAV_GROUPS[0].items[0];
  }, [section]);

  const counts = useMemo(() => {
    if (!data) {
      return {
        drafts: 0,
        newEnquiries: 0,
        pendingCvs: 0,
        scheduledSocial: 0,
        pendingTotal: 0,
      };
    }
    const drafts =
      data.projects.filter((p) => p.status === "draft").length +
      data.insights.filter((i) => i.status === "draft" || i.status === "scheduled").length;
    const newEnquiries = data.enquiries.filter((e) => e.status === "new").length;
    const pendingCvs = data.cvUploads.filter((c) => c.status === "pending").length;
    const scheduledSocial = (data.socialPosts ?? []).filter(
      (s) => s.status === "scheduled" || s.status === "draft",
    ).length;
    return {
      drafts,
      newEnquiries,
      pendingCvs,
      scheduledSocial,
      pendingTotal: drafts + newEnquiries + pendingCvs + scheduledSocial,
    };
  }, [data]);

  function badgeForSection(target: AdminSection): number | undefined {
    if (target === "planner" && counts.drafts > 0) return counts.drafts;
    if (target === "enquiries" && counts.newEnquiries > 0) return counts.newEnquiries;
    if (target === "cv" && counts.pendingCvs > 0) return counts.pendingCvs;
    if (target === "social" && counts.scheduledSocial > 0) return counts.scheduledSocial;
    return undefined;
  }

  function selectSection(next: AdminSection) {
    setSection(next);
    setMobileMoreOpen(false);
  }

  const maxTrend = Math.max(1, ...(data?.analytics?.dailyTrend.map((d) => d.views) ?? [1]));
  const trafficDelta =
    data?.analytics !== undefined
      ? data.analytics.viewsLast7Days - data.analytics.viewsPrevious7Days
      : 0;

  return (
    <div className="flex min-h-[100dvh] w-full max-w-full flex-col overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Dedicated Studio Top Bar matching homepage top bar proportions & icon craft */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/88 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 md:h-[72px]">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => selectSection("overview")}
              className="group inline-flex min-h-11 min-w-0 items-center gap-2.5 text-left text-sm font-semibold tracking-tight text-[var(--text-primary)]"
              aria-label="Go to Studio Overview"
            >
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-foreground)] transition-transform duration-200 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
                aria-hidden="true"
              >
                AE
              </span>
              <span className="truncate font-[var(--font-display)] text-[15px] font-bold tracking-tight">
                {activeNavMeta.label}
              </span>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => selectSection("planner")}
              aria-label="Capture Idea"
              title="Capture Idea"
              className="hidden h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-[var(--shadow-card)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] sm:inline-flex"
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loading}
              aria-label="Refresh dashboard data"
              title="Refresh data"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-[var(--shadow-card)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.75} aria-hidden="true" />
            </button>

            <Link
              href="/"
              aria-label="Open live public portfolio"
              title="Switch to Live Portfolio"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-[var(--shadow-card)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
            >
              <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>

            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="flex min-w-0 flex-1 items-start">
        {/* Sticky Independently-Scrollable Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:sticky lg:top-[72px] lg:flex lg:h-[calc(100dvh-4.5rem)] lg:flex-col">
          <nav
            aria-label="Studio navigation"
            className="flex-1 space-y-5 overflow-y-auto p-3 overscroll-contain"
          >
            {STUDIO_NAV_GROUPS.map((group) => (
              <div key={group.group} className="space-y-1">
                <p className="px-3 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {group.group}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.value;
                    const badgeCount = badgeForSection(item.value);
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => selectSection(item.value)}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm font-medium transition-colors duration-150 ${
                          active
                            ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                            : "text-[var(--text-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {badgeCount !== undefined ? (
                          <span className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[var(--text-primary)]">
                            {badgeCount}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Pinned Sidebar Footer: Identity, Switch to Homepage & Sign Out */}
          <div className="space-y-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <p className="truncate px-2 font-mono text-[11px] text-[var(--text-muted)]" title={adminEmail}>
              {adminEmail}
            </p>
            <Link
              href="/"
              className="flex min-h-11 w-full items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
            >
              <span>Switch to Portfolio</span>
              <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="flex min-h-11 w-full items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] px-3 text-xs font-medium text-[var(--status-danger)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)] disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
            </button>
          </div>
        </aside>

        {/* Main Scrollable Studio Workspace */}
        <main className="min-w-0 flex-1 overflow-x-clip px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-12">
          <div className="mx-auto min-w-0 max-w-5xl space-y-6">
            {notice ? (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent-text)]"
              >
                <span>{notice}</span>
                <button
                  type="button"
                  aria-label="Dismiss notice"
                  onClick={() => setNotice(null)}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-chip)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-surface)]/40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : null}

            {errorBanner ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--status-danger)]/40 bg-[var(--bg-subtle)] px-4 py-3 text-sm text-[var(--status-danger)]"
              >
                <span className="min-w-0 flex-1">{errorBanner}</span>
                <div className="flex shrink-0 items-center gap-2">
                  {!data ? (
                    <Button variant="secondary" onClick={() => void loadOverview()}>
                      Retry
                    </Button>
                  ) : null}
                  <button
                    type="button"
                    aria-label="Dismiss error"
                    onClick={() => setErrorBanner(null)}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-chip)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-surface)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : null}

            {loading && !data ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
                {["kpi-1", "kpi-2", "kpi-3", "kpi-4"].map((skeletonId) => (
                  <div
                    key={skeletonId}
                    className="card-surface h-28 animate-pulse rounded-[var(--radius-card)] bg-[var(--bg-subtle)]"
                  />
                ))}
              </div>
            ) : data ? (
              <>
                {section === "overview" ? (
                  <div className="min-w-0 space-y-6">
                    {/* Row 1: Executive Pulse KPIs */}
                    <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => selectSection("analytics")}
                        className="card-surface card-interactive min-w-0 rounded-[var(--radius-card)] p-5 text-left"
                      >
                        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          7-Day Visits
                        </p>
                        <p className="mt-2 font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                          {data.analytics?.viewsLast7Days ?? 0}
                        </p>
                        <p className="mt-1 truncate font-mono text-xs text-[var(--accent-text)] tabular-nums">
                          {trafficDelta >= 0 ? `+${trafficDelta}` : trafficDelta} vs prior 7d
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectSection("analytics")}
                        className="card-surface card-interactive min-w-0 rounded-[var(--radius-card)] p-5 text-left"
                      >
                        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Visitors & Conversion
                        </p>
                        <p className="mt-2 font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                          {data.analytics?.uniqueSessions ?? 0}
                        </p>
                        <p className="mt-1 break-words font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                          {data.analytics?.enquiryConversionRatePct ?? 0}% enquiry rate ·{" "}
                          {data.analytics?.pagesPerSession ?? 0} pg/visit
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          selectSection(counts.newEnquiries > 0 ? "enquiries" : "planner")
                        }
                        className="card-surface card-interactive min-w-0 rounded-[var(--radius-card)] p-5 text-left"
                      >
                        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Pending Actions
                        </p>
                        <p className="mt-2 font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                          {counts.pendingTotal}
                        </p>
                        <p className="mt-1 break-words font-mono text-xs text-[var(--accent-text)] tabular-nums">
                          {counts.newEnquiries} leads · {counts.pendingCvs} CVs · {counts.drafts} drafts · {counts.scheduledSocial} social
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectSection("settings")}
                        className="card-surface card-interactive min-w-0 rounded-[var(--radius-card)] p-5 text-left"
                      >
                        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Studio AI & Cloud
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <span
                            className={`rounded-[var(--radius-chip)] px-2 py-0.5 font-mono text-[11px] ${
                              data.integrationStatus?.groqConfigured
                                ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                                : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                            }`}
                          >
                            Groq {data.integrationStatus?.groqConfigured ? "Ready" : "Off"}
                          </span>
                          <span
                            className={`rounded-[var(--radius-chip)] px-2 py-0.5 font-mono text-[11px] ${
                              data.integrationStatus?.deepgramConfigured
                                ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                                : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                            }`}
                          >
                            Voice {data.integrationStatus?.deepgramConfigured ? "Ready" : "Off"}
                          </span>
                          <span
                            className={`rounded-[var(--radius-chip)] px-2 py-0.5 font-mono text-[11px] ${
                              data.integrationStatus?.convexConfigured
                                ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                                : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                            }`}
                          >
                            Convex
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-[var(--text-muted)]">
                          Configure API keys & starter pack →
                        </p>
                      </button>
                    </div>

                    {/* Row 2: Needs Attention Queue + 7-Day Traffic Sparkline */}
                    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                      <section className="card-surface min-w-0 space-y-4 rounded-[var(--radius-card)] p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="text-base font-semibold text-[var(--text-primary)]">
                              Needs Your Attention
                            </h2>
                            <p className="text-xs text-[var(--text-secondary)]">
                              Unread enquiries, pending CV extractions, and unpublished drafts.
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => selectSection("planner")}
                          >
                            Open Planner
                          </Button>
                        </div>

                        {counts.pendingTotal === 0 ? (
                          <div className="flex flex-col justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:flex-row sm:items-center">
                            <div className="flex min-w-0 items-center gap-3">
                              <CheckCircle2
                                className="h-5 w-5 shrink-0 text-[var(--accent-text)]"
                                strokeWidth={1.75}
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[var(--text-primary)]">
                                  Inbox & draft queue are clear
                                </p>
                                <p className="text-xs text-[var(--text-muted)]">
                                  Capture a new post or project idea whenever inspiration hits.
                                </p>
                              </div>
                            </div>
                            <Button type="button" onClick={() => selectSection("planner")} className="shrink-0">
                              New Idea
                            </Button>
                          </div>
                        ) : (
                          <div className="min-w-0 space-y-2.5">
                            {data.enquiries
                              .filter((e) => e.status === "new")
                              .slice(0, 3)
                              .map((enquiry) => (
                                <button
                                  key={enquiry.id}
                                  type="button"
                                  onClick={() => selectSection("enquiries")}
                                  className="flex min-h-11 w-full min-w-0 items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                                      New {enquiry.type === "mentorship" ? "1-on-1 training" : enquiry.type} enquiry from{" "}
                                      {enquiry.fullName}
                                    </p>
                                    <p className="truncate text-xs text-[var(--text-muted)]">
                                      {enquiry.email}
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-[var(--accent-text)]">
                                    Review <ArrowRight className="h-3.5 w-3.5" />
                                  </span>
                                </button>
                              ))}

                            {data.cvUploads
                              .filter((c) => c.status === "pending")
                              .slice(0, 2)
                              .map((cv) => (
                                <button
                                  key={cv.id}
                                  type="button"
                                  onClick={() => selectSection("cv")}
                                  className="flex min-h-11 w-full min-w-0 items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                                      Pending CV extraction: {cv.fileName}
                                    </p>
                                    <p className="truncate text-xs text-[var(--text-muted)]">
                                      Approve extracted skills & highlights
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-[var(--accent-text)]">
                                    Inspect <ArrowRight className="h-3.5 w-3.5" />
                                  </span>
                                </button>
                              ))}

                            {[
                              ...data.insights
                                .filter((i) => i.status === "draft" || i.status === "scheduled")
                                .map((item) => ({ kind: "Insight", item })),
                              ...data.projects
                                .filter((p) => p.status === "draft")
                                .map((item) => ({ kind: "Project", item })),
                            ]
                              .slice(0, 3)
                              .map((draft) => (
                                <button
                                  key={draft.item.id}
                                  type="button"
                                  onClick={() => selectSection("planner")}
                                  className="flex min-h-11 w-full min-w-0 items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                                      {draft.kind} ({draft.item.status}): {draft.item.title}
                                    </p>
                                    <p className="truncate text-xs text-[var(--text-muted)]">
                                      {draft.item.summary}
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-[var(--accent-text)]">
                                    Edit <ArrowRight className="h-3.5 w-3.5" />
                                  </span>
                                </button>
                              ))}

                            {(data.socialPosts ?? [])
                              .filter((s) => s.status === "scheduled" || s.status === "draft")
                              .slice(0, 2)
                              .map((post) => (
                                <button
                                  key={post.id}
                                  type="button"
                                  onClick={() => selectSection("social")}
                                  className="flex min-h-11 w-full min-w-0 items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                                      Social {post.status} ({post.platform})
                                    </p>
                                    <p className="truncate text-xs text-[var(--text-muted)]">
                                      {post.content}
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-[var(--accent-text)]">
                                    Open Social <ArrowRight className="h-3.5 w-3.5" />
                                  </span>
                                </button>
                              ))}
                          </div>
                        )}

                        {data.integrationStatus &&
                        (!data.integrationStatus.deepgramConfigured ||
                          !data.integrationStatus.groqConfigured) ? (
                          <button
                            type="button"
                            onClick={() => selectSection("settings")}
                            className="flex min-h-11 w-full min-w-0 items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-left transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
                          >
                            <span className="flex min-w-0 flex-1 items-center gap-2 text-xs text-[var(--text-secondary)]">
                              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--status-warning)]" />
                              <span className="truncate">
                                Add{" "}
                                {!data.integrationStatus.groqConfigured &&
                                !data.integrationStatus.deepgramConfigured
                                  ? "Groq & Deepgram API keys"
                                  : !data.integrationStatus.deepgramConfigured
                                    ? "Deepgram API key for voice dictation"
                                    : "Groq API key for smart CV & social drafting"}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-xs text-[var(--accent-text)]">
                              Settings →
                            </span>
                          </button>
                        ) : null}
                      </section>

                      <section className="card-surface flex min-w-0 flex-col justify-between space-y-4 rounded-[var(--radius-card)] p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="text-base font-semibold text-[var(--text-primary)]">
                              7-Day Traffic Snapshot
                            </h2>
                            <p className="text-xs text-[var(--text-secondary)]">
                              Top routes & daily page engagement.
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => selectSection("analytics")}
                          >
                            Full Report
                          </Button>
                        </div>

                        <div className="flex h-28 min-w-0 items-end gap-1.5">
                          {(data.analytics?.dailyTrend ?? []).map((day) => {
                            const heightPct = Math.max(10, Math.round((day.views / maxTrend) * 100));
                            return (
                              <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                                <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                  {day.views}
                                </span>
                                <div className="flex h-16 w-full items-end rounded bg-[var(--bg-subtle)] p-1">
                                  <div
                                    className="w-full rounded-sm bg-[var(--accent)]"
                                    style={{ height: `${heightPct}%` }}
                                  />
                                </div>
                                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                  {day.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="min-w-0 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                          {(data.analytics?.topPages ?? []).slice(0, 3).map((page) => (
                            <div
                              key={page.path}
                              className="flex min-w-0 items-center justify-between gap-2 text-xs"
                            >
                              <span className="min-w-0 truncate text-[var(--text-secondary)]">
                                <strong className="font-medium text-[var(--text-primary)]">
                                  {page.label}
                                </strong>{" "}
                                <span className="font-mono text-[var(--text-muted)]">{page.path}</span>
                              </span>
                              <span className="shrink-0 font-mono font-semibold text-[var(--accent-text)] tabular-nums">
                                {page.views}
                              </span>
                            </div>
                          ))}
                        </div>
                      </section>
                    </div>

                    {/* Row 3: Portfolio Content & Audience Inventory Matrix */}
                    <section className="card-surface min-w-0 rounded-[var(--radius-card)] p-5">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-semibold text-[var(--text-primary)]">
                          Portfolio Inventory
                        </h2>
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          All live sections sync immediately
                        </span>
                      </div>

                      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {[
                          {
                            label: "Projects",
                            total: data.projects.length,
                            detail: `${data.projects.filter((p) => p.status === "published").length} live · ${data.projects.filter((p) => p.featured).length} featured`,
                            target: "projects" as AdminSection,
                          },
                          {
                            label: "Insights & Videos",
                            total: data.insights.length,
                            detail: `${data.insights.filter((i) => i.status === "published").length} live · ${data.insights.filter((i) => i.status === "draft").length} draft`,
                            target: "insights" as AdminSection,
                          },
                          {
                            label: "Free Resources",
                            total: data.resources.length,
                            detail: `${data.resources.filter((r) => r.status === "published").length} published`,
                            target: "resources" as AdminSection,
                          },
                          {
                            label: "Skills & Groups",
                            total: data.skills.length,
                            detail: `${data.skills.filter((s) => s.isVisible).length} visible on site`,
                            target: "skills" as AdminSection,
                          },
                          {
                            label: "Social Queue",
                            total: data.socialPosts?.length ?? 0,
                            detail: `${(data.socialPosts ?? []).filter((s) => s.status === "scheduled").length} scheduled · ${(data.socialPosts ?? []).filter((s) => s.status === "published").length} sent`,
                            target: "social" as AdminSection,
                          },
                          {
                            label: "Newsletter & Testimonials",
                            total: (data.newsletterSubscribers ?? []).filter((n) => n.status === "active").length,
                            detail: `subscribers · ${data.testimonials.filter((t) => t.status === "published").length} testimonials`,
                            target: "newsletter" as AdminSection,
                          },
                        ].map((row) => (
                          <button
                            key={row.label}
                            type="button"
                            onClick={() => selectSection(row.target)}
                            className="flex min-h-11 w-full min-w-0 items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-left transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                {row.label}
                              </p>
                              <p className="truncate font-mono text-xs text-[var(--text-muted)]">
                                {row.detail}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-xl font-bold text-[var(--accent-text)] tabular-nums">
                              {row.total}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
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
                    onJumpToSection={(target) => selectSection(target)}
                    onEditItem={(kind, id) => {
                      const targetSection = kind === "project" ? "projects" : "insights";
                      setEditingTarget({ section: targetSection, id });
                      selectSection(targetSection);
                    }}
                    onAskDelete={handleAskDelete}
                    onDraftSocialFromSource={(source) => {
                      setSocialPrefill(source);
                      selectSection("social");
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
                  <ProjectsAdminPanel
                    items={data.projects}
                    callbacks={callbacks}
                    initialEditId={editingTarget?.section === "projects" ? editingTarget.id : null}
                    onConsumeInitialEdit={() => setEditingTarget(null)}
                  />
                ) : null}
                {section === "insights" ? (
                  <InsightsAdminPanel
                    items={data.insights}
                    callbacks={callbacks}
                    initialEditId={editingTarget?.section === "insights" ? editingTarget.id : null}
                    onConsumeInitialEdit={() => setEditingTarget(null)}
                  />
                ) : null}
                {section === "resources" ? (
                  <ResourcesAdminPanel items={data.resources} callbacks={callbacks} />
                ) : null}
                {section === "skills" ? (
                  <SkillsAdminPanel items={data.skills} callbacks={callbacks} />
                ) : null}
                {section === "testimonials" ? (
                  <TestimonialsAdminPanel
                    items={data.testimonials}
                    profile={data.profile}
                    callbacks={callbacks}
                  />
                ) : null}
                {section === "enquiries" ? (
                  <EnquiriesAdminPanel items={data.enquiries} callbacks={callbacks} />
                ) : null}
                {section === "newsletter" ? (
                  <AdminNewsletterPanel
                    refreshVersion={newsletterRefreshVersion}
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
            ) : (
              <EmptyState
                title="Could not load studio data"
                description={errorBanner ?? "Check your connection and retry loading your studio workspace."}
                action={<Button onClick={() => void loadOverview()}>Retry</Button>}
              />
            )}
          </div>
        </main>
      </div>

      {/* Dedicated Mobile Studio Bottom Dock (<1024px) */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-3 lg:hidden"
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      >
        <nav
          aria-label="Mobile studio navigation"
          className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-1.5 shadow-[var(--shadow-card-hover)] backdrop-blur-lg"
        >
          {MOBILE_PRIMARY_TABS.map(({ value, label, icon: Icon }) => {
            const active = section === value && !mobileMoreOpen;
            return (
              <button
                key={value}
                type="button"
                onClick={() => selectSection(value)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium select-none touch-manipulation transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.95] ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            aria-expanded={mobileMoreOpen}
            aria-controls="studio-mobile-more-sheet"
            onClick={() => setMobileMoreOpen((prev) => !prev)}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium select-none touch-manipulation transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.95] ${
              mobileMoreOpen || !MOBILE_PRIMARY_TABS.some((t) => t.value === section)
                ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            {mobileMoreOpen ? (
              <X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* Mobile "More Studio Sections & Account" Bottom Sheet */}
      {mobileMoreOpen ? (
        <div
          id="studio-mobile-more-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Studio workspace directory"
          className="fixed inset-0 z-40 flex items-end bg-black/45 lg:hidden"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="sheet-enter max-h-[60dvh] w-full overflow-y-auto rounded-t-2xl border-t border-[var(--border-subtle)] bg-[var(--bg-popover)] px-4 pb-8 pt-4 overscroll-contain"
            style={{ paddingBottom: "calc(2rem + env(safe-area-inset-bottom))" }}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)]" />
            <div className="flex items-center justify-between gap-2 pb-3">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs text-[var(--text-muted)]">STUDIO SECTIONS</p>
                <p className="truncate font-mono text-[11px] text-[var(--text-secondary)]">
                  {adminEmail}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close studio menu"
                onClick={() => setMobileMoreOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)]"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="space-y-4">
              {STUDIO_NAV_GROUPS.slice(1).map((group) => (
                <div key={group.group} className="space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    {group.group}
                  </p>
                  <div className="grid gap-2">
                    {group.items.map(({ value, label, description, icon: Icon }) => {
                      const active = section === value;
                      const badgeCount = badgeForSection(value);
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => selectSection(value)}
                          className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-[var(--radius-control)] border px-3.5 py-2.5 text-left transition-colors duration-150 ${
                            active
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold">{label}</p>
                              <p className="truncate text-xs text-[var(--text-secondary)]">
                                {description}
                              </p>
                            </div>
                          </div>
                          {badgeCount !== undefined ? (
                            <span className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs tabular-nums">
                              {badgeCount}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3">
                <Link
                  href="/"
                  onClick={() => setMobileMoreOpen(false)}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <span>View Portfolio</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => void handleSignOut()}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--status-danger)]"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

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
