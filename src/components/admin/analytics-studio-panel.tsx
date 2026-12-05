"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BarChart3, ExternalLink, Eye, Pencil, Plus, RefreshCw, Trash2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import type { AnalyticsSummary, VideoMetric } from "@/lib/schemas/studio";
import { formatAdminError, INPUT_CLASSES, TEXTAREA_CLASSES } from "./admin-types";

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

export function AnalyticsStudioPanel({ onNotify, onError }: AnalyticsStudioPanelProps) {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [videoMetrics, setVideoMetrics] = useState<VideoMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  const maxTrend = Math.max(1, ...(summary?.dailyTrend.map((d) => d.views) ?? [1]));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            Traffic, Funnel & Video Analytics
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Privacy-friendly first-party portfolio visits, top content, enquiry conversion, and cross-platform video reach.
          </p>
        </div>
        <Button type="button" variant="secondary" disabled={loading} onClick={refresh}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.75} />
          Refresh Data
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Views (Last 7d)
            </span>
            <Eye className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {summary?.viewsLast7Days ?? 0}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {summary?.viewsLast30Days ?? 0} in 30 days ({summary?.totalViews ?? 0} total)
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Unique Visitors
            </span>
            <BarChart3 className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {summary?.uniqueSessions ?? 0}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Cookie-free session tracking</p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Enquiries Pipeline
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {summary?.enquiryBreakdown.total ?? 0}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {summary?.enquiryBreakdown.byStatus.new ?? 0} new · {summary?.enquiryBreakdown.byStatus.contacted ?? 0} contacted
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Tracked Video Reach
            </span>
            <Video className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {(summary?.videoSummary.totalViews ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Across {summary?.videoSummary.totalEntries ?? 0} logged videos
          </p>
        </div>
      </div>

      {/* 7-day trend bar chart + Top pages */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            7-Day Portfolio Traffic
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Daily page views, project reads, insight reads, and resource clicks.
          </p>
          <div className="mt-5 flex h-44 items-end gap-2">
            {(summary?.dailyTrend ?? []).map((day) => {
              const heightPct = Math.max(8, Math.round((day.views / maxTrend) * 100));
              return (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                  <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                    {day.views}
                  </span>
                  <div className="flex h-28 w-full items-end rounded bg-[var(--bg-subtle)] p-1">
                    <div
                      className="w-full rounded-sm bg-[var(--accent)] transition-colors duration-150"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)]">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Top Viewed Pages & Content
          </h3>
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
                    <li
                      key={row.path}
                      className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-1.5 text-xs"
                    >
                      <span className="font-mono text-[var(--text-primary)]">{row.path}</span>
                      <span className="font-mono font-semibold text-[var(--accent-text)]">
                        {row.views}
                      </span>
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
                      <li key={item.slug} className="flex justify-between text-xs">
                        <span className="truncate text-[var(--text-secondary)]">{item.title}</span>
                        <span className="font-mono text-[var(--text-primary)]">{item.views}</span>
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
                    <li key={item.slug} className="flex justify-between text-xs">
                      <span className="truncate text-[var(--text-secondary)]">{item.title}</span>
                      <span className="font-mono text-[var(--text-primary)]">{item.views}</span>
                    </li>
                  ))}
                  {(summary?.topResources ?? []).map((item) => (
                    <li key={item.title} className="flex justify-between text-xs">
                      <span className="truncate text-[var(--text-secondary)]">{item.title}</span>
                      <span className="font-mono text-[var(--accent-text)]">{item.clicks}</span>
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
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Date Recorded</span>
                <input
                  required
                  type="date"
                  value={recordedAt}
                  onChange={(e) => setRecordedAt(e.target.value)}
                  className={INPUT_CLASSES}
                />
              </label>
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

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Notes (optional)</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key retention takeaway or campaign note..."
                className={TEXTAREA_CLASSES}
              />
            </label>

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
          <div className="grid gap-4 md:grid-cols-2">
            {videoMetrics.map((metric) => (
              <div
                key={metric.id}
                className="flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                      {metric.platform}
                    </span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {metric.recordedAt}
                    </span>
                  </div>
                  <h4 className="text-base font-semibold text-[var(--text-primary)]">{metric.title}</h4>
                  <div className="flex flex-wrap gap-4 font-mono text-xs text-[var(--text-secondary)]">
                    <span>{metric.views.toLocaleString()} views</span>
                    <span>{metric.likes.toLocaleString()} likes</span>
                    <span>{metric.comments.toLocaleString()} comments</span>
                  </div>
                  {metric.notes ? (
                    <p className="text-xs text-[var(--text-muted)]">{metric.notes}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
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
