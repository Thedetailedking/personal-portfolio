"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { BarChart3, ExternalLink, Eye, Pencil, Plus, RefreshCw, Trash2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomDateTimePicker } from "@/components/ui/custom-datetime-picker";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { AnalyticsSummary, VideoMetric } from "@/lib/schemas/studio";
import { formatAdminError, INPUT_CLASSES, TEXTAREA_CLASSES } from "./admin-types";
import { appendDictatedText, VoiceDictationButton } from "./voice-dictation-button";

interface AnalyticsStudioPanelProps {
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

const VIDEO_PLATFORMS = [
  { value: "youtube", label: "YouTube" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "x", label: "X / Twitter" },
  { value: "tiktok", label: "TikTok" },
  { value: "instagram", label: "Instagram" },
  { value: "other", label: "Other" },
];

function formatChartShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatChartFullDate(isoDate: string, isToday: boolean): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const formatted = parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return isToday ? `Today · ${formatted}` : formatted;
}

export function AnalyticsStudioPanel({ onNotify, onError }: AnalyticsStudioPanelProps) {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [videoMetrics, setVideoMetrics] = useState<VideoMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [trendRange, setTrendRange] = useState("7d");
  const [selectedDayDate, setSelectedDayDate] = useState<string | null>(null);
  const trendScrollRef = useRef<HTMLDivElement>(null);
  const latestBarRef = useRef<HTMLButtonElement>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<VideoMetric["platform"]>("youtube");
  const [url, setUrl] = useState("");
  const [views, setViews] = useState("0");
  const [likes, setLikes] = useState("0");
  const [comments, setComments] = useState("0");
  const [recordedAt, setRecordedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<VideoMetric | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    const res = await fetch("/api/admin/analytics", { cache: "no-store" });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.summary) {
      throw new Error(formatAdminError(body, "Failed to load analytics"));
    }
    return body as { summary: AnalyticsSummary; videoMetrics: VideoMetric[] };
  }, []);

  useEffect(() => {
    let active = true;
    fetchAnalytics()
      .then((data) => {
        if (!active) return;
        setSummary(data.summary);
        setVideoMetrics(data.videoMetrics ?? []);
      })
      .catch((error) => {
        if (!active) return;
        onError(error instanceof Error ? error.message : "Could not load analytics");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAnalytics, onError]);

  async function refresh() {
    setLoading(true);
    try {
      const data = await fetchAnalytics();
      setSummary(data.summary);
      setVideoMetrics(data.videoMetrics ?? []);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Failed to refresh analytics");
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setTitle("");
    setPlatform("youtube");
    setUrl("");
    setViews("0");
    setLikes("0");
    setComments("0");
    setRecordedAt(new Date().toISOString().slice(0, 10));
    setNotes("");
  }

  function startEdit(metric: VideoMetric) {
    setEditingId(metric.id);
    setShowForm(true);
    setTitle(metric.title);
    setPlatform(metric.platform);
    setUrl(metric.url);
    setViews(String(metric.views));
    setLikes(String(metric.likes));
    setComments(String(metric.comments));
    setRecordedAt(metric.recordedAt);
    setNotes(metric.notes ?? "");
  }

  async function handleSaveMetric(event: FormEvent) {
    event.preventDefault();
    if (!recordedAt.trim()) {
      onError("Please choose the date recorded.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        platform,
        url: url.trim(),
        views: Number(views) || 0,
        likes: Number(likes) || 0,
        comments: Number(comments) || 0,
        recordedAt: recordedAt.trim(),
        notes: notes.trim() || undefined,
      };
      const endpoint = editingId ? `/api/admin/video-metrics/${editingId}` : "/api/admin/video-metrics";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(formatAdminError(body, "Could not save video metric"));
      }
      onNotify(editingId ? "Video metric updated." : "Video metric logged.");
      resetForm();
      await refresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Failed to save video metric");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/video-metrics/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(formatAdminError(body, "Failed to delete video metric"));
      }
      onNotify("Video metric deleted.");
      setDeleteTarget(null);
      await refresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  }

  const trendSeries = useMemo(
    () =>
      trendRange === "30d" && (summary?.dailyTrend30Days?.length ?? 0) > 0
        ? summary?.dailyTrend30Days ?? []
        : summary?.dailyTrend ?? [],
    [summary, trendRange],
  );
  const maxTrend = Math.max(1, ...trendSeries.map((d) => d.views));
  const latestDay = trendSeries[trendSeries.length - 1] ?? null;
  const activeDay =
    trendSeries.find((d) => d.date === selectedDayDate) ?? latestDay;

  useEffect(() => {
    const scrollEl = trendScrollRef.current;
    if (scrollEl) {
      scrollEl.scrollLeft = scrollEl.scrollWidth;
    }
    if (typeof latestBarRef.current?.scrollIntoView === "function") {
      latestBarRef.current.scrollIntoView({ block: "nearest", inline: "end" });
    }
  }, [trendRange, trendSeries]);

  function handleSelectTrendRange(nextRange: string) {
    setTrendRange(nextRange);
    setSelectedDayDate(null);
  }

  const viewsDelta = summary ? summary.viewsLast7Days - summary.viewsPrevious7Days : 0;
  const totalVideoViews = summary?.videoSummary.totalViews ?? 0;
  const totalVideoInteractions =
    (summary?.videoSummary.totalLikes ?? 0) + (summary?.videoSummary.totalComments ?? 0);
  const videoEngagementPct =
    totalVideoViews > 0 ? ((totalVideoInteractions / totalVideoViews) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            Traffic, Funnel & Video Analytics
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            First-party portfolio visits, page depth, enquiry conversion rate, top routes, and cross-platform video engagement.
          </p>
        </div>
        <Button type="button" variant="secondary" disabled={loading} onClick={refresh}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.75} />
          Refresh Data
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Views (Last 7d)
            </span>
            <Eye className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
            {summary?.viewsLast7Days ?? 0}
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--accent-text)] tabular-nums">
            {viewsDelta >= 0 ? `+${viewsDelta}` : viewsDelta} vs prior 7d · {summary?.viewsLast30Days ?? 0} (30d)
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Unique Visitors
            </span>
            <BarChart3 className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
            {summary?.uniqueSessions ?? 0}
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)] tabular-nums">
            {summary?.pagesPerSession ?? 0} page views/visitor · excludes admin
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Enquiries & Funnel
            </span>
            <span className="rounded-[var(--radius-chip)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-text)] tabular-nums">
              {summary?.enquiryConversionRatePct ?? 0}% conv
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
            {summary?.enquiryBreakdown.total ?? 0}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
            {summary?.enquiryBreakdown.byType.mentorship ?? 0} 1-on-1 training ·{" "}
            {summary?.enquiryBreakdown.byType.organization ?? 0} org ·{" "}
            {summary?.enquiryBreakdown.byType.general ?? 0} general
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Video Reach & Engagement
            </span>
            <Video className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
            {totalVideoViews.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)] tabular-nums">
            {(summary?.videoSummary.totalLikes ?? 0).toLocaleString()} likes ·{" "}
            {(summary?.videoSummary.totalComments ?? 0).toLocaleString()} comments ({videoEngagementPct}%)
          </p>
        </div>
      </div>

      {/* Traffic chart + Top pages */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Portfolio Traffic Trend
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Daily page views. Starts on Today; tap any bar to inspect that day.
              </p>
            </div>
            <SegmentedTabs
              ariaLabel="Traffic trend range"
              selected={trendRange}
              onSelect={handleSelectTrendRange}
              options={[
                { value: "7d", label: "7 Days" },
                { value: "30d", label: "30 Days" },
              ]}
            />
          </div>

          {trendSeries.length > 0 && activeDay ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2">
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {formatChartShortDate(trendSeries[0]!.date)} –{" "}
                {formatChartShortDate(trendSeries[trendSeries.length - 1]!.date)}
              </span>
              <span className="font-mono text-xs font-semibold text-[var(--accent-text)] tabular-nums">
                {formatChartFullDate(activeDay.date, activeDay.date === latestDay?.date)}:{" "}
                {activeDay.views} {activeDay.views === 1 ? "view" : "views"}
              </span>
            </div>
          ) : null}

          <div
            ref={trendScrollRef}
            className="mt-4 flex items-end gap-1.5 overflow-x-auto pb-1.5 [scrollbar-width:thin]"
          >
            {trendSeries.map((day, idx) => {
              const isLatest = idx === trendSeries.length - 1;
              const isSelected = activeDay?.date === day.date;
              const heightPct = day.views > 0 ? Math.max(14, Math.round((day.views / maxTrend) * 100)) : 0;
              return (
                <button
                  key={day.date}
                  ref={isLatest ? latestBarRef : undefined}
                  type="button"
                  onClick={() => setSelectedDayDate(day.date)}
                  onMouseEnter={() => setSelectedDayDate(day.date)}
                  title={`${formatChartFullDate(day.date, isLatest)}: ${day.views} views`}
                  aria-pressed={isSelected}
                  className={`group flex min-h-[148px] shrink-0 flex-col items-center gap-1.5 rounded-[var(--radius-control)] px-1 py-1 text-center touch-manipulation transition-colors duration-150 ${
                    trendRange === "30d" ? "min-w-[44px]" : "min-w-[42px] flex-1"
                  } ${
                    isSelected
                      ? "bg-[var(--accent-soft)]/50 ring-1 ring-[var(--accent)]"
                      : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isSelected
                        ? "font-semibold text-[var(--accent-text)]"
                        : day.views > 0
                          ? "text-[var(--text-secondary)]"
                          : "text-[var(--text-muted)]/60"
                    }`}
                  >
                    {day.views > 0 ? day.views : "–"}
                  </span>
                  <div className="flex h-24 w-full items-end rounded bg-[var(--bg-subtle)] p-1">
                    {day.views > 0 ? (
                      <div
                        className={`w-full rounded-sm bg-[var(--accent)] transition-opacity duration-150 ${
                          isSelected ? "opacity-100" : "opacity-80 group-hover:opacity-100"
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    ) : (
                      <div className="h-[3px] w-full rounded-full bg-[var(--border-subtle)]" />
                    )}
                  </div>
                  <span
                    className={`font-mono text-[10px] whitespace-nowrap ${
                      isSelected
                        ? "font-semibold text-[var(--text-primary)]"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    {formatChartShortDate(day.date)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Top Viewed Pages & Content
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Last 30 days · public page loads & content reads (admin excluded).
          </p>
          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Top Routes
              </p>
              {(summary?.topPages ?? []).length === 0 ? (
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  No visits recorded yet. Public page visits appear automatically here.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {summary?.topPages.map((row) => (
                    <li key={row.path}>
                      <a
                        href={row.path}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-h-11 items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs transition-colors duration-150 hover:border-[var(--accent)]"
                      >
                        <span className="flex min-w-0 flex-1 items-center gap-2">
                          <span className="min-w-0 truncate font-medium text-[var(--text-primary)]">
                            {row.label || (row.path === "/" ? "Home Page" : row.path)}
                          </span>
                          <span className="max-w-[45%] truncate font-mono text-[11px] text-[var(--text-muted)]">
                            {row.path}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono font-semibold text-[var(--accent-text)] tabular-nums">
                          {row.views}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Top Projects
                </p>
                <ul className="mt-2 space-y-1">
                  {(summary?.topProjects ?? []).length === 0 ? (
                    <li className="text-xs text-[var(--text-muted)]">No project clicks yet.</li>
                  ) : (
                    summary?.topProjects.map((item) => (
                      <li key={item.slug} className="flex justify-between gap-2 text-xs">
                        <span className="truncate text-[var(--text-secondary)]">{item.title}</span>
                        <span className="font-mono text-[var(--text-primary)] tabular-nums">
                          {item.views}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Top Insights & Resources
                </p>
                <ul className="mt-2 space-y-1">
                  {(summary?.topInsights ?? []).map((item) => (
                    <li key={item.slug} className="flex justify-between gap-2 text-xs">
                      <span className="truncate text-[var(--text-secondary)]">{item.title}</span>
                      <span className="font-mono text-[var(--text-primary)] tabular-nums">
                        {item.views}
                      </span>
                    </li>
                  ))}
                  {(summary?.topResources ?? []).map((item) => (
                    <li key={item.title} className="flex justify-between gap-2 text-xs">
                      <span className="truncate text-[var(--text-secondary)]">{item.title}</span>
                      <span className="font-mono text-[var(--accent-text)] tabular-nums">
                        {item.clicks}
                      </span>
                    </li>
                  ))}
                  {(summary?.topInsights.length ?? 0) + (summary?.topResources.length ?? 0) === 0 ? (
                    <li className="text-xs text-[var(--text-muted)]">No engagement recorded yet.</li>
                  ) : null}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video metrics ledger */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">
              Manual Video Reach & Engagement Ledger
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Log stats from YouTube, LinkedIn, X, TikTok, or Instagram so every content metric lives in one place.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Log Video Metric
          </Button>
        </div>

        {showForm ? (
          <form
            onSubmit={handleSaveMetric}
            className="space-y-4 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Video Title</span>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="How I Built Clinical RAG with Strict Guardrails"
                  className={INPUT_CLASSES}
                />
              </label>
              <CustomSelect
                label="Platform"
                value={platform}
                options={VIDEO_PLATFORMS}
                onChange={(val) => setPlatform(val as VideoMetric["platform"])}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Video URL</span>
                <input
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className={INPUT_CLASSES}
                />
              </label>
              <CustomDateTimePicker
                label="Date Recorded"
                mode="date"
                value={recordedAt}
                onChange={setRecordedAt}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Views</span>
                <input
                  required
                  type="number"
                  min={0}
                  value={views}
                  onChange={(e) => setViews(e.target.value)}
                  className={INPUT_CLASSES}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Likes</span>
                <input
                  type="number"
                  min={0}
                  value={likes}
                  onChange={(e) => setLikes(e.target.value)}
                  className={INPUT_CLASSES}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Comments</span>
                <input
                  type="number"
                  min={0}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className={INPUT_CLASSES}
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Notes (optional)</span>
                <VoiceDictationButton
                  label="Dictate Note"
                  onTranscript={(text) => setNotes((prev) => appendDictatedText(prev, text))}
                  onError={onError}
                />
              </div>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key retention takeaway or campaign note..."
                className={TEXTAREA_CLASSES}
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update Metric" : "Save Video Metric"}
              </Button>
              <Button type="button" variant="secondary" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {videoMetrics.length === 0 ? (
          <EmptyState
            title="No video metrics logged yet"
            description="Track reach across YouTube, LinkedIn, X, TikTok, or Instagram so every video result sits alongside your website analytics."
          />
        ) : (
          <div className="grid min-w-0 gap-4 md:grid-cols-2">
            {videoMetrics.map((metric) => (
              <div
                key={metric.id}
                className="flex min-w-0 flex-col justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                      {metric.platform}
                    </span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {metric.recordedAt}
                    </span>
                  </div>
                  <h4 className="break-words text-base font-semibold text-[var(--text-primary)]">
                    {metric.title}
                  </h4>
                  <div className="flex flex-wrap gap-4 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    <span>{metric.views.toLocaleString()} views</span>
                    <span>{metric.likes.toLocaleString()} likes</span>
                    <span>{metric.comments.toLocaleString()} comments</span>
                  </div>
                  {metric.notes ? (
                    <p className="break-words text-xs text-[var(--text-muted)]">{metric.notes}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <a
                    href={metric.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline"
                  >
                    Open Video
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </a>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => startEdit(metric)}
                      className="px-3 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setDeleteTarget(metric)}
                      className="px-3 text-xs text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete video metric?"
        description={`Remove "${deleteTarget?.title ?? ""}" from your analytics ledger?`}
        confirmLabel="Delete"
        destructive
        pending={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
