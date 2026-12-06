"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Calendar, Eye, ExternalLink, Lightbulb, Pencil, RotateCcw, Send, Sparkles, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { estimateReadingTimeMinutes, slugifyTitle } from "@/lib/ai-cv";
import type { Insight, Project } from "@/lib/schemas/content";
import { formatAdminError, INPUT_CLASSES, TEXTAREA_CLASSES } from "./admin-types";
import { clearSavedDraft, readSavedDraft, saveDraftValue } from "./use-draft-autosave";
import { appendDictatedText, VoiceDictationButton } from "./voice-dictation-button";

interface ContentPlannerPanelProps {
  projects: Project[];
  insights: Insight[];
  onRefresh: () => Promise<void>;
  onJumpToSection: (section: "projects" | "insights" | "social") => void;
  onEditItem?: (kind: "project" | "insight", id: string) => void;
  onAskDelete?: (opts: { title: string; description: string; endpoint: string }) => void;
  onDraftSocialFromSource: (source: {
    sourceType: "project" | "insight";
    sourceId: string;
    title: string;
    summary: string;
    url: string;
  }) => void;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

type PlannerItem =
  | { kind: "project"; item: Project }
  | { kind: "insight"; item: Insight };

const QUICK_IDEA_STORAGE_KEY = "ae_studio_quick_idea_v2";

function tomorrowIsoTimestamp(): string {
  return new Date(Date.now() + 86400 * 1000).toISOString();
}

function buildFallbackDraftSlug(): string {
  return `draft-${Date.now()}`;
}

export function ContentPlannerPanel({
  projects,
  insights,
  onRefresh,
  onJumpToSection,
  onEditItem,
  onAskDelete,
  onDraftSocialFromSource,
  onNotify,
  onError,
}: ContentPlannerPanelProps) {
  const [stageFilter, setStageFilter] = useState("all");
  const [kindFilter, setKindFilter] = useState("all");
  const [ideaKind, setIdeaKind] = useState<"insight" | "project">("insight");
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaNote, setIdeaNote] = useState("");
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [savingIdea, setSavingIdea] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<PlannerItem | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = readSavedDraft<{
        ideaKind?: "insight" | "project";
        ideaTitle?: string;
        ideaNote?: string;
      }>(QUICK_IDEA_STORAGE_KEY);
      if (saved && (saved.ideaTitle?.trim() || saved.ideaNote?.trim())) {
        if (saved.ideaKind === "insight" || saved.ideaKind === "project") {
          setIdeaKind(saved.ideaKind);
        }
        if (saved.ideaTitle) setIdeaTitle(saved.ideaTitle);
        if (saved.ideaNote) setIdeaNote(saved.ideaNote);
        setRestoredDraft(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ideaTitle.trim() && !ideaNote.trim()) {
      clearSavedDraft(QUICK_IDEA_STORAGE_KEY);
      return;
    }
    saveDraftValue(QUICK_IDEA_STORAGE_KEY, { ideaKind, ideaTitle, ideaNote });
  }, [ideaKind, ideaTitle, ideaNote]);

  useEffect(() => {
    if (!previewItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPreviewItem(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewItem]);

  const combined: PlannerItem[] = [
    ...projects.map((item) => ({ kind: "project" as const, item })),
    ...insights.map((item) => ({ kind: "insight" as const, item })),
  ].sort((a, b) => (b.item.publishedAt ?? "").localeCompare(a.item.publishedAt ?? ""));

  const filtered = combined
    .filter((entry) => (kindFilter === "all" ? true : entry.kind === kindFilter))
    .filter((entry) => (stageFilter === "all" ? true : entry.item.status === stageFilter));

  async function handleQuickCapture(event: FormEvent) {
    event.preventDefault();
    const cleanTitle = ideaTitle.trim();
    if (!cleanTitle) return;
    setSavingIdea(true);
    try {
      const slug = slugifyTitle(cleanTitle) || buildFallbackDraftSlug();
      const rawNote = ideaNote.trim();
      const validSummary =
        rawNote.length >= 10
          ? rawNote.slice(0, 380)
          : rawNote.length > 0
            ? `${rawNote} — draft captured in Content Studio.`
            : "Working draft outline captured in Content Studio.";

      if (ideaKind === "project") {
        const res = await fetch("/api/projects", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            slug,
            title: cleanTitle,
            summary: validSummary,
            category: "AI Engineering",
            technologies: ["TypeScript", "Next.js"],
            problem: rawNote.length >= 10 ? rawNote : `Draft problem scope for ${cleanTitle}.`,
            approach: "Draft architectural approach — refine before publishing.",
            implementation: "Draft implementation notes — add details before publishing.",
            results: "Draft expected outcomes — document metrics before publishing.",
            featured: false,
            status: "draft",
          }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(formatAdminError(body, "Could not capture project draft"));
      } else {
        const res = await fetch("/api/insights", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            slug,
            title: cleanTitle,
            type: "article",
            summary: validSummary,
            body:
              rawNote.length >= 10
                ? rawNote
                : `Draft outline for ${cleanTitle}. Expand key engineering takeaways before publishing.`,
            tags: ["Engineering"],
            status: "draft",
          }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(formatAdminError(body, "Could not capture insight draft"));
      }
      setIdeaTitle("");
      setIdeaNote("");
      setRestoredDraft(false);
      clearSavedDraft(QUICK_IDEA_STORAGE_KEY);
      onNotify("Idea saved straight into your Drafts pipeline.");
      await onRefresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Failed to save draft idea");
    } finally {
      setSavingIdea(false);
    }
  }

  async function setEntryStatus(
    entry: PlannerItem,
    nextStatus: "draft" | "scheduled" | "published" | "archived",
  ) {
    setBusyId(entry.item.id);
    try {
      const endpoint =
        entry.kind === "project"
          ? `/api/admin/projects/${entry.item.id}`
          : `/api/admin/insights/${entry.item.id}`;
      const payload =
        nextStatus === "scheduled" && entry.kind === "insight"
          ? {
              status: "scheduled",
              publishedAt: tomorrowIsoTimestamp(),
            }
          : { status: nextStatus };

      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(formatAdminError(body, "Could not update status"));
      onNotify(`Moved "${entry.item.title}" to ${nextStatus}.`);
      await onRefresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Status update failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            Content Studio & Editorial Planner
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Capture full ideas or voice notes privately as Drafts, preview them cleanly, publish to the live site, and push to Social Studio.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => onJumpToSection("projects")}>
            Full Project Editor
          </Button>
          <Button type="button" variant="secondary" onClick={() => onJumpToSection("insights")}>
            Full Insight Editor
          </Button>
        </div>
      </div>

      {/* Multiline Quick Idea Capture Bar */}
      <form
        onSubmit={handleQuickCapture}
        className="space-y-4 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Lightbulb className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
            <span>Quick Idea Capture (saves privately as Draft)</span>
          </div>
          {restoredDraft ? (
            <button
              type="button"
              onClick={() => {
                setIdeaTitle("");
                setIdeaNote("");
                setRestoredDraft(false);
                clearSavedDraft(QUICK_IDEA_STORAGE_KEY);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs text-[var(--text-secondary)]"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
              <span>Restored unsaved draft · Clear</span>
            </button>
          ) : null}
        </div>

        <div className="grid gap-3 md:grid-cols-[200px_1fr]">
          <CustomSelect
            aria-label="Draft content type"
            value={ideaKind}
            options={[
              { value: "insight", label: "Insight / Post" },
              { value: "project", label: "Case Study / Project" },
            ]}
            onChange={(value) => setIdeaKind(value as "insight" | "project")}
          />
          <input
            required
            value={ideaTitle}
            onChange={(e) => setIdeaTitle(e.target.value)}
            placeholder="Working title or topic idea..."
            className={INPUT_CLASSES}
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="quick-idea-body"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Outline / Rough Body Notes
            </label>
            <VoiceDictationButton
              label="Dictate Note"
              onTranscript={(text) => setIdeaNote((prev) => appendDictatedText(prev, text))}
              onError={onError}
            />
          </div>
          <textarea
            id="quick-idea-body"
            rows={4}
            value={ideaNote}
            onChange={(e) => setIdeaNote(e.target.value)}
            placeholder="Write or dictate your full rough outline, takeaways, or problem statement here..."
            className={`${TEXTAREA_CLASSES} min-h-[108px] max-h-[260px] resize-y overflow-y-auto`}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs text-[var(--text-muted)]">
              ~{estimateReadingTimeMinutes(ideaNote)} min read · auto-saved locally while typing
            </span>
            <Button type="submit" disabled={savingIdea || !ideaTitle.trim()}>
              <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              {savingIdea ? "Saving..." : "Save as Draft"}
            </Button>
          </div>
        </div>
      </form>

      {/* Architectural Segmented Tabs (Replaces Pill Buttons) */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedTabs
          ariaLabel="Filter content by stage"
          selected={stageFilter}
          onSelect={setStageFilter}
          options={[
            { value: "all", label: "All Stages", count: combined.length },
            {
              value: "draft",
              label: "Drafts",
              count: combined.filter((c) => c.item.status === "draft").length,
            },
            {
              value: "scheduled",
              label: "Scheduled",
              count: combined.filter((c) => c.item.status === "scheduled").length,
            },
            {
              value: "published",
              label: "Published",
              count: combined.filter((c) => c.item.status === "published").length,
            },
            {
              value: "archived",
              label: "Archived",
              count: combined.filter((c) => c.item.status === "archived").length,
            },
          ]}
        />

        <SegmentedTabs
          ariaLabel="Filter content by kind"
          selected={kindFilter}
          onSelect={setKindFilter}
          options={[
            { value: "all", label: "All Types" },
            { value: "insight", label: "Insights" },
            { value: "project", label: "Projects" },
          ]}
        />
      </div>

      {/* Content Board */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No content in this stage"
          description="Use Quick Idea Capture above or switch tabs to plan, preview, and publish your work."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => {
            const liveHref =
              entry.kind === "project"
                ? `/work/${entry.item.slug}`
                : `/insights/${entry.item.slug}`;
            const summaryText = entry.item.summary;
            const origin =
              typeof window !== "undefined"
                ? window.location.origin
                : "https://augustine-portfolio.vercel.app";

            return (
              <div
                key={`${entry.kind}-${entry.item.id}`}
                className="min-w-0 space-y-4 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                      {entry.kind}
                    </span>
                    <span className="rounded-[var(--radius-chip)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--accent-text)]">
                      {entry.item.status}
                    </span>
                    {entry.kind === "insight" ? (
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {estimateReadingTimeMinutes(entry.item.body)} min read
                      </span>
                    ) : null}
                  </div>
                  <h3 className="break-words text-base font-semibold text-[var(--text-primary)]">
                    {entry.item.title}
                  </h3>
                  <p className="line-clamp-2 break-words text-sm text-[var(--text-secondary)]">
                    {summaryText}
                  </p>
                </div>

                {/* Uniform Action Bar on Mobile (2-col grid) & Desktop */}
                <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => onEditItem?.(entry.kind, entry.item.id)}
                      className="w-full px-3 text-xs sm:w-auto"
                    >
                      <Pencil className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      Edit
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setPreviewItem(entry)}
                      className="w-full px-3 text-xs sm:w-auto"
                    >
                      <Eye className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      Preview
                    </Button>

                    {entry.item.status !== "published" ? (
                      <Button
                        type="button"
                        disabled={busyId === entry.item.id}
                        onClick={() => setEntryStatus(entry, "published")}
                        className="w-full px-3 text-xs sm:w-auto"
                      >
                        Publish Live
                      </Button>
                    ) : (
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] sm:w-auto"
                      >
                        View Live
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      </a>
                    )}

                    {entry.kind === "insight" && entry.item.status === "draft" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busyId === entry.item.id}
                        onClick={() => setEntryStatus(entry, "scheduled")}
                        className="w-full px-3 text-xs sm:w-auto"
                      >
                        <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        Schedule
                      </Button>
                    ) : null}

                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        onDraftSocialFromSource({
                          sourceType: entry.kind,
                          sourceId: entry.item.id,
                          title: entry.item.title,
                          summary: summaryText,
                          url: `${origin}${liveHref}`,
                        })
                      }
                      className="w-full px-3 text-xs sm:w-auto"
                    >
                      <Send className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      Draft Socials
                    </Button>
                  </div>

                  {onAskDelete ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        onAskDelete({
                          title: `Delete "${entry.item.title}"?`,
                          description: `This permanently removes this ${entry.kind} from your portfolio.`,
                          endpoint:
                            entry.kind === "project"
                              ? `/api/admin/projects/${entry.item.id}`
                              : `/api/admin/insights/${entry.item.id}`,
                        })
                      }
                      className="w-full px-3 text-xs text-[var(--status-danger)] sm:w-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      Delete
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* In-Viewport Preview Modal / Mobile Bottom Sheet */}
      {previewItem ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewItem.item.title}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 sm:items-center sm:p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="popover-enter flex max-h-[82dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-popover)] shadow-[var(--shadow-card-hover)]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] p-4 sm:p-5">
              <div className="min-w-0">
                <span className="font-mono text-xs uppercase text-[var(--accent-text)]">
                  In-Studio Preview · {previewItem.kind} ({previewItem.item.status})
                </span>
                <h3 className="mt-0.5 break-words text-lg font-bold text-[var(--text-primary)]">
                  {previewItem.item.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewItem(null)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="min-w-0 flex-1 space-y-3 overflow-y-auto p-4 text-sm text-[var(--text-secondary)] sm:p-5 overscroll-contain">
              {previewItem.kind === "insight" ? (
                <>
                  <p className="break-words font-medium text-[var(--text-primary)]">
                    {previewItem.item.summary}
                  </p>
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    ~{estimateReadingTimeMinutes(previewItem.item.body)} min read ·{" "}
                    {previewItem.item.tags.join(", ") || "No tags"}
                  </p>
                  <p className="break-words whitespace-pre-line rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-4 text-sm leading-relaxed">
                    {previewItem.item.body || "No full body yet."}
                  </p>
                </>
              ) : (
                <>
                  <p className="break-words font-medium text-[var(--text-primary)]">
                    {previewItem.item.summary}
                  </p>
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    Category: {previewItem.item.category} · Stack:{" "}
                    {previewItem.item.technologies.join(", ")}
                  </p>
                  <div className="space-y-2 rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-4 text-xs leading-relaxed">
                    <p>
                      <strong className="text-[var(--text-primary)]">Problem:</strong>{" "}
                      {previewItem.item.problem}
                    </p>
                    <p>
                      <strong className="text-[var(--text-primary)]">Approach:</strong>{" "}
                      {previewItem.item.approach}
                    </p>
                    <p>
                      <strong className="text-[var(--text-primary)]">Results:</strong>{" "}
                      {previewItem.item.results}
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] p-4 sm:px-5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const target = previewItem;
                  setPreviewItem(null);
                  onEditItem?.(target.kind, target.item.id);
                }}
                className="px-3 text-xs"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                Open in Editor
              </Button>
              {previewItem.item.status !== "published" ? (
                <Button
                  type="button"
                  disabled={busyId === previewItem.item.id}
                  onClick={async () => {
                    const target = previewItem;
                    await setEntryStatus(target, "published");
                    setPreviewItem(null);
                  }}
                  className="px-3 text-xs"
                >
                  Publish Live
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPreviewItem(null)}
                className="px-3 text-xs"
              >
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
