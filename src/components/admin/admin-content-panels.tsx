"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryPicker } from "@/components/ui/category-picker";
import { CustomDateTimePicker } from "@/components/ui/custom-datetime-picker";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import { deriveYouTubeThumbnail, estimateReadingTimeMinutes, slugifyTitle } from "@/lib/ai-cv";
import type { SiteProfile } from "@/lib/schemas/admin";
import {
  DEFAULT_PROJECT_CATEGORIES,
  DEFAULT_RESOURCE_CATEGORIES,
  DEFAULT_SKILL_CATEGORIES,
  type Insight,
  type Project,
  type Resource,
  type Skill,
  type Testimonial,
} from "@/lib/schemas/content";
import { formatCategoryLabel } from "@/lib/skill-groups";
import { formatAdminError, INPUT_CLASSES, TEXTAREA_CLASSES } from "./admin-types";
import { MediaUploadField, ScreenshotsListField } from "./media-upload-field";
import { appendDictatedText, VoiceDictationButton } from "./voice-dictation-button";

interface PanelCallbacks {
  onRefresh: () => Promise<void>;
  onAskDelete: (opts: { title: string; description: string; endpoint: string }) => void;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

async function submitJson(
  url: string,
  method: "POST" | "PATCH" | "PUT",
  payload: unknown,
  fallbackError: string,
): Promise<void> {
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(formatAdminError(body, fallbackError));
  }
}

function CustomToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex min-h-11 items-center gap-2.5 rounded-[var(--radius-control)] border px-3.5 py-2 text-sm font-medium transition-colors duration-150 ${
        checked
          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
          : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
      }`}
    >
      <span
        className={`inline-flex h-5 w-5 items-center justify-center rounded border ${
          checked
            ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
            : "border-[var(--border-strong)] bg-[var(--bg-subtle)]"
        }`}
        aria-hidden="true"
      >
        {checked ? <Check className="h-3.5 w-3.5" strokeWidth={2.25} /> : null}
      </span>
      <span>{label}</span>
    </button>
  );
}

// --- 1. Projects Panel ---

const PROJECT_STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const PROJECT_VISUAL_MODE_OPTIONS = [
  { value: "auto", label: "Auto (Cover Image if set)" },
  { value: "image", label: "Cover Screenshot" },
  { value: "code_preview", label: "Animated Code / System Visual" },
  { value: "none", label: "Minimal (No Visual)" },
];

const PROJECT_VISUAL_PRESET_OPTIONS = [
  { value: "pipeline_flow", label: "AI Pipeline Architecture" },
  { value: "eval_matrix", label: "Evaluation Harness Matrix" },
  { value: "automation_grid", label: "Workflow Automation Engine" },
  { value: "product_ui", label: "Full-Stack Product UI" },
];

export function ProjectsAdminPanel({
  items,
  callbacks,
  initialEditId,
  onConsumeInitialEdit,
}: {
  items: Project[];
  callbacks: PanelCallbacks;
  initialEditId?: string | null;
  onConsumeInitialEdit?: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState("AI Engineering");
  const [technologies, setTechnologies] = useState("TypeScript, Next.js, Convex");
  const [problem, setProblem] = useState("");
  const [approach, setApproach] = useState("");
  const [implementation, setImplementation] = useState("");
  const [results, setResults] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [featured, setFeatured] = useState(false);
  const [visualMode, setVisualMode] = useState<NonNullable<Project["visualMode"]>>("auto");
  const [visualPreset, setVisualPreset] =
    useState<NonNullable<Project["visualPreset"]>>("pipeline_flow");
  const [status, setStatus] = useState<Project["status"]>("draft");

  function openCreate() {
    setEditingId(null);
    setCreating(true);
    setSlug("");
    setTitle("");
    setSummary("");
    setCategory("AI Engineering");
    setTechnologies("TypeScript, Next.js");
    setProblem("");
    setApproach("");
    setImplementation("");
    setResults("");
    setLiveUrl("");
    setCoverImage("");
    setScreenshots([]);
    setSeoTitle("");
    setSeoDescription("");
    setFeatured(false);
    setVisualMode("auto");
    setVisualPreset("pipeline_flow");
    setStatus("draft");
  }

  function openEdit(item: Project) {
    setCreating(false);
    setEditingId(item.id);
    setSlug(item.slug);
    setTitle(item.title);
    setSummary(item.summary);
    setCategory(item.category);
    setTechnologies(item.technologies.join(", "));
    setProblem(item.problem);
    setApproach(item.approach);
    setImplementation(item.implementation);
    setResults(item.results);
    setLiveUrl(item.liveUrl ?? "");
    setCoverImage(item.coverImage ?? "");
    setScreenshots(item.screenshots ?? []);
    setSeoTitle(item.seoTitle ?? "");
    setSeoDescription(item.seoDescription ?? "");
    setFeatured(item.featured);
    setVisualMode(item.visualMode ?? "auto");
    setVisualPreset(item.visualPreset ?? "pipeline_flow");
    setStatus(item.status);
  }

  useEffect(() => {
    if (!initialEditId) return;
    const match = items.find((item) => item.id === initialEditId);
    if (!match) return;
    const timer = window.setTimeout(() => {
      openEdit(match);
      onConsumeInitialEdit?.();
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialEditId, items, onConsumeInitialEdit]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        slug: slug.trim(),
        title: title.trim(),
        summary: summary.trim(),
        category: category.trim(),
        technologies: technologies
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        problem: problem.trim(),
        approach: approach.trim(),
        implementation: implementation.trim(),
        results: results.trim(),
        liveUrl: liveUrl.trim() || undefined,
        coverImage: coverImage.trim() || undefined,
        screenshots,
        seoTitle: seoTitle.trim() || undefined,
        seoDescription: seoDescription.trim() || undefined,
        featured,
        visualMode,
        visualPreset,
        status,
      };
      if (editingId) {
        await submitJson(
          `/api/admin/projects/${editingId}`,
          "PATCH",
          payload,
          "Could not update project",
        );
        callbacks.onNotify("Project updated.");
      } else {
        await submitJson("/api/projects", "POST", payload, "Could not create project");
        callbacks.onNotify("Project created.");
      }
      setCreating(false);
      setEditingId(null);
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to save project");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Projects & Case Studies</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Draft, publish, feature, and configure SEO for portfolio case studies.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>New Project</span>
        </Button>
      </div>

      {creating || editingId ? (
        <form
          onSubmit={handleSubmit}
          className="card-surface space-y-4 rounded-[var(--radius-card)] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {editingId ? "Edit Project" : "Create Project"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditingId(null);
              }}
              aria-label="Close form"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-muted)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="proj-title"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Title
              </label>
              <input
                id="proj-title"
                required
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  if (creating && !editingId) {
                    setSlug(slugifyTitle(next));
                  }
                }}
                className={INPUT_CLASSES}
                placeholder="AI Operations Triage Engine"
              />
            </div>
            <div>
              <label
                htmlFor="proj-slug"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Slug
              </label>
              <input
                id="proj-slug"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className={INPUT_CLASSES}
                placeholder="ai-operations-triage-engine"
              />
            </div>
            <CategoryPicker
              label="Category"
              value={category}
              presets={DEFAULT_PROJECT_CATEGORIES}
              existingValues={items.map((item) => item.category)}
              onChange={setCategory}
              placeholder="e.g., Agentic Systems"
            />
            <CustomSelect
              label="Publication Status"
              value={status}
              options={PROJECT_STATUS_OPTIONS}
              onChange={(val) => setStatus(val as Project["status"])}
            />
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="proj-summary"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Short Summary
              </label>
              <VoiceDictationButton
                label="Dictate Summary"
                onTranscript={(text) => setSummary((prev) => appendDictatedText(prev, text))}
                onError={callbacks.onError}
              />
            </div>
            <textarea
              id="proj-summary"
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className={TEXTAREA_CLASSES}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="proj-technologies"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Technologies (comma-separated)
              </label>
              <input
                id="proj-technologies"
                required
                value={technologies}
                onChange={(e) => setTechnologies(e.target.value)}
                className={INPUT_CLASSES}
              />
            </div>
            <div>
              <label
                htmlFor="proj-live-url"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Live URL (optional)
              </label>
              <input
                id="proj-live-url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                className={INPUT_CLASSES}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="proj-problem"
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  Problem
                </label>
                <VoiceDictationButton
                  label="Dictate"
                  onTranscript={(text) => setProblem((prev) => appendDictatedText(prev, text))}
                  onError={callbacks.onError}
                />
              </div>
              <textarea
                id="proj-problem"
                required
                rows={3}
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                className={TEXTAREA_CLASSES}
              />
            </div>
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="proj-approach"
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  Approach
                </label>
                <VoiceDictationButton
                  label="Dictate"
                  onTranscript={(text) => setApproach((prev) => appendDictatedText(prev, text))}
                  onError={callbacks.onError}
                />
              </div>
              <textarea
                id="proj-approach"
                required
                rows={3}
                value={approach}
                onChange={(e) => setApproach(e.target.value)}
                className={TEXTAREA_CLASSES}
              />
            </div>
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="proj-implementation"
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  Implementation
                </label>
                <VoiceDictationButton
                  label="Dictate"
                  onTranscript={(text) =>
                    setImplementation((prev) => appendDictatedText(prev, text))
                  }
                  onError={callbacks.onError}
                />
              </div>
              <textarea
                id="proj-implementation"
                required
                rows={3}
                value={implementation}
                onChange={(e) => setImplementation(e.target.value)}
                className={TEXTAREA_CLASSES}
              />
            </div>
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="proj-results"
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  Results & Outcomes
                </label>
                <VoiceDictationButton
                  label="Dictate"
                  onTranscript={(text) => setResults((prev) => appendDictatedText(prev, text))}
                  onError={callbacks.onError}
                />
              </div>
              <textarea
                id="proj-results"
                required
                rows={3}
                value={results}
                onChange={(e) => setResults(e.target.value)}
                className={TEXTAREA_CLASSES}
              />
            </div>
          </div>

          <MediaUploadField
            label="Cover Image"
            value={coverImage}
            onChange={setCoverImage}
            onNotify={callbacks.onNotify}
            onError={callbacks.onError}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <CustomSelect
              label="Card Visual Mode"
              value={visualMode}
              options={PROJECT_VISUAL_MODE_OPTIONS}
              onChange={(val) => setVisualMode(val as NonNullable<Project["visualMode"]>)}
            />
            <CustomSelect
              label="Animated Code Visual Style"
              value={visualPreset}
              options={PROJECT_VISUAL_PRESET_OPTIONS}
              onChange={(val) => setVisualPreset(val as NonNullable<Project["visualPreset"]>)}
            />
          </div>

          <ScreenshotsListField
            urls={screenshots}
            onChange={setScreenshots}
            onNotify={callbacks.onNotify}
            onError={callbacks.onError}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="proj-seo-title"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                SEO Title (optional)
              </label>
              <input
                id="proj-seo-title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className={INPUT_CLASSES}
              />
            </div>
            <div>
              <label
                htmlFor="proj-seo-description"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                SEO Description (optional)
              </label>
              <input
                id="proj-seo-description"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className={INPUT_CLASSES}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <CustomToggle label="Featured on Homepage" checked={featured} onChange={setFeatured} />
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setCreating(false);
                  setEditingId(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Save Changes" : "Create Project"}
              </Button>
            </div>
          </div>
        </form>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create your first project case study to showcase on your portfolio."
          action={<Button onClick={openCreate}>New Project</Button>}
        />
      ) : (
        <div className="grid gap-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="card-surface flex flex-col justify-between gap-4 rounded-[var(--radius-card)] p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs text-[var(--accent-text)]">
                    {item.status}
                  </span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">{item.category}</span>
                  {item.featured ? (
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-xs text-[var(--text-primary)]">
                      Featured
                    </span>
                  ) : null}
                </div>
                <p className="truncate text-base font-semibold text-[var(--text-primary)]">
                  {item.title}
                </p>
                <p className="line-clamp-2 text-sm text-[var(--text-secondary)]">{item.summary}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Move ${item.title} up`}
                  disabled={idx === 0 || saving}
                  onClick={async () => {
                    const prev = items[idx - 1];
                    if (!prev) return;
                    setSaving(true);
                    try {
                      await Promise.all([
                        submitJson(`/api/admin/projects/${item.id}`, "PATCH", { sortOrder: idx }, "Could not reorder project"),
                        submitJson(`/api/admin/projects/${prev.id}`, "PATCH", { sortOrder: idx + 1 }, "Could not reorder project"),
                      ]);
                      callbacks.onNotify("Project order updated.");
                      await callbacks.onRefresh();
                    } catch (error) {
                      callbacks.onError(error instanceof Error ? error.message : "Failed to reorder project");
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${item.title} down`}
                  disabled={idx === items.length - 1 || saving}
                  onClick={async () => {
                    const next = items[idx + 1];
                    if (!next) return;
                    setSaving(true);
                    try {
                      await Promise.all([
                        submitJson(`/api/admin/projects/${item.id}`, "PATCH", { sortOrder: idx + 2 }, "Could not reorder project"),
                        submitJson(`/api/admin/projects/${next.id}`, "PATCH", { sortOrder: idx + 1 }, "Could not reorder project"),
                      ]);
                      callbacks.onNotify("Project order updated.");
                      await callbacks.onRefresh();
                    } catch (error) {
                      callbacks.onError(error instanceof Error ? error.message : "Failed to reorder project");
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-40"
                >
                  <ArrowDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <Button variant="secondary" onClick={() => openEdit(item)}>
                  <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    callbacks.onAskDelete({
                      title: `Delete "${item.title}"?`,
                      description: "This permanently removes the project case study.",
                      endpoint: `/api/admin/projects/${item.id}`,
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-[var(--status-danger)]" strokeWidth={1.75} />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- 2. Insights Panel ---

const INSIGHT_TYPE_OPTIONS = [
  { value: "article", label: "Article" },
  { value: "short_post", label: "Short post" },
  { value: "video", label: "External video" },
];

const INSIGHT_STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "scheduled", label: "Scheduled" },
  { value: "archived", label: "Archived" },
];

export function InsightsAdminPanel({
  items,
  callbacks,
  initialEditId,
  onConsumeInitialEdit,
}: {
  items: Insight[];
  callbacks: PanelCallbacks;
  initialEditId?: string | null;
  onConsumeInitialEdit?: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const [slug, setSlug] = useState("");
  const [type, setType] = useState<Insight["type"]>("article");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [platform, setPlatform] = useState("YouTube");
  const [tags, setTags] = useState("AI Engineering");
  const [status, setStatus] = useState<Insight["status"]>("draft");
  const [publishedAt, setPublishedAt] = useState("");

  function openCreate() {
    setEditingId(null);
    setCreating(true);
    setSlug("");
    setType("article");
    setTitle("");
    setSummary("");
    setBody("");
    setExternalUrl("");
    setThumbnailUrl("");
    setPlatform("YouTube");
    setTags("AI Engineering");
    setStatus("draft");
    setPublishedAt("");
  }

  function openEdit(item: Insight) {
    setCreating(false);
    setEditingId(item.id);
    setSlug(item.slug);
    setType(item.type);
    setTitle(item.title);
    setSummary(item.summary);
    setBody(item.body ?? "");
    setExternalUrl(item.externalUrl ?? "");
    setThumbnailUrl(item.thumbnailUrl ?? "");
    setPlatform(item.platform ?? "YouTube");
    setTags(item.tags.join(", "));
    setStatus(item.status);
    setPublishedAt(item.publishedAt ?? "");
  }

  useEffect(() => {
    if (!initialEditId) return;
    const match = items.find((item) => item.id === initialEditId);
    if (!match) return;
    const timer = window.setTimeout(() => {
      openEdit(match);
      onConsumeInitialEdit?.();
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialEditId, items, onConsumeInitialEdit]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const isoDate = publishedAt.trim() ? new Date(publishedAt).toISOString() : undefined;
      const payload = {
        slug: slug.trim(),
        type,
        title: title.trim(),
        summary: summary.trim(),
        body: type === "video" ? undefined : body.trim(),
        externalUrl: type === "video" ? externalUrl.trim() : externalUrl.trim() || undefined,
        thumbnailUrl: thumbnailUrl.trim() || undefined,
        platform: type === "video" ? platform.trim() || "YouTube" : undefined,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        status,
        publishedAt: isoDate,
      };
      if (editingId) {
        await submitJson(
          `/api/admin/insights/${editingId}`,
          "PATCH",
          payload,
          "Could not update insight",
        );
        callbacks.onNotify("Insight updated.");
      } else {
        await submitJson("/api/insights", "POST", payload, "Could not create insight");
        callbacks.onNotify("Insight created.");
      }
      setCreating(false);
      setEditingId(null);
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to save insight");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Insights & Videos</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Publish articles, short posts, external video links, and scheduled posts.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>New Insight</span>
        </Button>
      </div>

      {creating || editingId ? (
        <form
          onSubmit={handleSubmit}
          className="card-surface space-y-4 rounded-[var(--radius-card)] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {editingId ? "Edit Insight" : "Create Insight"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditingId(null);
              }}
              aria-label="Close form"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-muted)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <CustomSelect
              label="Format"
              value={type}
              options={INSIGHT_TYPE_OPTIONS}
              onChange={(val) => setType(val as Insight["type"])}
            />
            <CustomSelect
              label="Status"
              value={status}
              options={INSIGHT_STATUS_OPTIONS}
              onChange={(val) => setStatus(val as Insight["status"])}
            />
            <div>
              <label
                htmlFor="insight-title"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Title
              </label>
              <input
                id="insight-title"
                required
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  if (creating && !editingId) {
                    setSlug(slugifyTitle(next));
                  }
                }}
                className={INPUT_CLASSES}
              />
            </div>
            <div>
              <label
                htmlFor="insight-slug"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Slug
              </label>
              <input
                id="insight-slug"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className={INPUT_CLASSES}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="insight-summary"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Summary
              </label>
              <VoiceDictationButton
                label="Dictate Summary"
                onTranscript={(text) => setSummary((prev) => appendDictatedText(prev, text))}
                onError={callbacks.onError}
              />
            </div>
            <textarea
              id="insight-summary"
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className={TEXTAREA_CLASSES}
            />
          </div>

          {type === "video" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="insight-external-url"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  External Video URL
                </label>
                <input
                  id="insight-external-url"
                  required
                  value={externalUrl}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    setExternalUrl(nextUrl);
                    const yt = deriveYouTubeThumbnail(nextUrl);
                    if (yt && !thumbnailUrl) setThumbnailUrl(yt);
                  }}
                  className={INPUT_CLASSES}
                  placeholder="https://youtube.com/watch?v=..."
                />
              </div>
              <div>
                <label
                  htmlFor="insight-platform"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Platform
                </label>
                <input
                  id="insight-platform"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className={INPUT_CLASSES}
                />
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="insight-body"
                    className="text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Body Content
                  </label>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    ~{estimateReadingTimeMinutes(body)} min read
                  </span>
                </div>
                <VoiceDictationButton
                  label="Dictate Article"
                  onTranscript={(text) => setBody((prev) => appendDictatedText(prev, text))}
                  onError={callbacks.onError}
                />
              </div>
              <textarea
                id="insight-body"
                required
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className={TEXTAREA_CLASSES}
              />
            </div>
          )}

          <MediaUploadField
            label="Thumbnail / Cover Image (auto-filled for YouTube links)"
            value={thumbnailUrl}
            onChange={setThumbnailUrl}
            onNotify={callbacks.onNotify}
            onError={callbacks.onError}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="insight-tags"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Tags (comma-separated)
              </label>
              <input
                id="insight-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className={INPUT_CLASSES}
              />
            </div>
            <CustomDateTimePicker
              label="Publish / Schedule Date (optional)"
              mode="datetime"
              value={publishedAt}
              onChange={setPublishedAt}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setCreating(false);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Insight"}
            </Button>
          </div>
        </form>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="No insights yet"
          description="Publish your first article, short post, or video entry."
          action={<Button onClick={openCreate}>New Insight</Button>}
        />
      ) : (
        <div className="grid gap-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="card-surface flex flex-col justify-between gap-4 rounded-[var(--radius-card)] p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs text-[var(--accent-text)]">
                    {item.status}
                  </span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">{item.type}</span>
                </div>
                <p className="truncate text-base font-semibold text-[var(--text-primary)]">
                  {item.title}
                </p>
                <p className="line-clamp-2 text-sm text-[var(--text-secondary)]">{item.summary}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Move ${item.title} up`}
                  disabled={idx === 0 || saving}
                  onClick={async () => {
                    const prev = items[idx - 1];
                    if (!prev) return;
                    setSaving(true);
                    try {
                      await Promise.all([
                        submitJson(`/api/admin/insights/${item.id}`, "PATCH", { sortOrder: idx }, "Could not reorder insight"),
                        submitJson(`/api/admin/insights/${prev.id}`, "PATCH", { sortOrder: idx + 1 }, "Could not reorder insight"),
                      ]);
                      callbacks.onNotify("Insight order updated.");
                      await callbacks.onRefresh();
                    } catch (error) {
                      callbacks.onError(error instanceof Error ? error.message : "Failed to reorder insight");
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${item.title} down`}
                  disabled={idx === items.length - 1 || saving}
                  onClick={async () => {
                    const next = items[idx + 1];
                    if (!next) return;
                    setSaving(true);
                    try {
                      await Promise.all([
                        submitJson(`/api/admin/insights/${item.id}`, "PATCH", { sortOrder: idx + 2 }, "Could not reorder insight"),
                        submitJson(`/api/admin/insights/${next.id}`, "PATCH", { sortOrder: idx + 1 }, "Could not reorder insight"),
                      ]);
                      callbacks.onNotify("Insight order updated.");
                      await callbacks.onRefresh();
                    } catch (error) {
                      callbacks.onError(error instanceof Error ? error.message : "Failed to reorder insight");
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-40"
                >
                  <ArrowDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <Button variant="secondary" onClick={() => openEdit(item)}>
                  <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    callbacks.onAskDelete({
                      title: `Delete "${item.title}"?`,
                      description: "This permanently removes the insight entry.",
                      endpoint: `/api/admin/insights/${item.id}`,
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-[var(--status-danger)]" strokeWidth={1.75} />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- 3. Resources Panel ---

const RESOURCE_TYPE_OPTIONS = [
  { value: "repository", label: "Repository" },
  { value: "tool", label: "Tool" },
  { value: "download", label: "Download" },
  { value: "video", label: "Explanatory Video" },
];

const RESOURCE_STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "hidden", label: "Hidden" },
];

export function ResourcesAdminPanel({
  items,
  callbacks,
}: {
  items: Resource[];
  callbacks: PanelCallbacks;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Starter Kit");
  const [type, setType] = useState<Resource["type"]>("repository");
  const [accessUrl, setAccessUrl] = useState("");
  const [previewImage, setPreviewImage] = useState("");
  const [instructions, setInstructions] = useState("");
  const [status, setStatus] = useState<Resource["status"]>("published");

  function openCreate() {
    setEditingId(null);
    setCreating(true);
    setTitle("");
    setDescription("");
    setCategory("Starter Kit");
    setType("repository");
    setAccessUrl("");
    setPreviewImage("");
    setInstructions("");
    setStatus("published");
  }

  function openEdit(item: Resource) {
    setCreating(false);
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category);
    setType(item.type);
    setAccessUrl(item.accessUrl);
    setPreviewImage(item.previewImage ?? "");
    setInstructions(item.instructions ?? "");
    setStatus(item.status);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        type,
        accessUrl: accessUrl.trim(),
        previewImage: previewImage.trim() || undefined,
        instructions: instructions.trim() || undefined,
        status,
      };
      if (editingId) {
        await submitJson(
          `/api/admin/resources/${editingId}`,
          "PATCH",
          payload,
          "Could not update resource",
        );
        callbacks.onNotify("Resource updated.");
      } else {
        await submitJson("/api/resources", "POST", payload, "Could not create resource");
        callbacks.onNotify("Resource created.");
      }
      setCreating(false);
      setEditingId(null);
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to save resource");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Free Resources</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage open-source repos, tools, downloads, and explanatory videos.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>New Resource</span>
        </Button>
      </div>

      {creating || editingId ? (
        <form
          onSubmit={handleSubmit}
          className="card-surface space-y-4 rounded-[var(--radius-card)] p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="resource-title"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Title
              </label>
              <input
                id="resource-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASSES}
              />
            </div>
            <CategoryPicker
              label="Category"
              value={category}
              presets={DEFAULT_RESOURCE_CATEGORIES}
              existingValues={items.map((item) => item.category)}
              onChange={setCategory}
              placeholder="e.g., Prompt Templates"
            />
            <CustomSelect
              label="Type"
              value={type}
              options={RESOURCE_TYPE_OPTIONS}
              onChange={(val) => setType(val as Resource["type"])}
            />
            <CustomSelect
              label="Status"
              value={status}
              options={RESOURCE_STATUS_OPTIONS}
              onChange={(val) => setStatus(val as Resource["status"])}
            />
          </div>

          <div>
            <label
              htmlFor="resource-access-url"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Access URL
            </label>
            <input
              id="resource-access-url"
              required
              value={accessUrl}
              onChange={(e) => setAccessUrl(e.target.value)}
              className={INPUT_CLASSES}
              placeholder="https://github.com/..."
            />
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="resource-description"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Description
              </label>
              <VoiceDictationButton
                label="Dictate"
                onTranscript={(text) => setDescription((prev) => appendDictatedText(prev, text))}
                onError={callbacks.onError}
              />
            </div>
            <textarea
              id="resource-description"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={TEXTAREA_CLASSES}
            />
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="resource-instructions"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Instructions (optional)
              </label>
              <VoiceDictationButton
                label="Dictate"
                onTranscript={(text) => setInstructions((prev) => appendDictatedText(prev, text))}
                onError={callbacks.onError}
              />
            </div>
            <textarea
              id="resource-instructions"
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className={TEXTAREA_CLASSES}
            />
          </div>

          <MediaUploadField
            label="Preview Image (optional)"
            value={previewImage}
            onChange={setPreviewImage}
            onNotify={callbacks.onNotify}
            onError={callbacks.onError}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setCreating(false);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Resource"}
            </Button>
          </div>
        </form>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="No resources yet"
          description="Share open repositories, downloads, or tools with visitors."
          action={<Button onClick={openCreate}>New Resource</Button>}
        />
      ) : (
        <div className="grid gap-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="card-surface flex flex-col justify-between gap-4 rounded-[var(--radius-card)] p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs text-[var(--accent-text)]">
                    {item.status}
                  </span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">{item.type}</span>
                </div>
                <p className="truncate text-base font-semibold text-[var(--text-primary)]">
                  {item.title}
                </p>
                <p className="break-all font-mono text-xs text-[var(--text-muted)]">{item.accessUrl}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Move ${item.title} up`}
                  disabled={idx === 0 || saving}
                  onClick={async () => {
                    const prev = items[idx - 1];
                    if (!prev) return;
                    setSaving(true);
                    try {
                      await Promise.all([
                        submitJson(`/api/admin/resources/${item.id}`, "PATCH", { sortOrder: idx }, "Could not reorder resource"),
                        submitJson(`/api/admin/resources/${prev.id}`, "PATCH", { sortOrder: idx + 1 }, "Could not reorder resource"),
                      ]);
                      callbacks.onNotify("Resource order updated.");
                      await callbacks.onRefresh();
                    } catch (error) {
                      callbacks.onError(error instanceof Error ? error.message : "Failed to reorder resource");
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${item.title} down`}
                  disabled={idx === items.length - 1 || saving}
                  onClick={async () => {
                    const next = items[idx + 1];
                    if (!next) return;
                    setSaving(true);
                    try {
                      await Promise.all([
                        submitJson(`/api/admin/resources/${item.id}`, "PATCH", { sortOrder: idx + 2 }, "Could not reorder resource"),
                        submitJson(`/api/admin/resources/${next.id}`, "PATCH", { sortOrder: idx + 1 }, "Could not reorder resource"),
                      ]);
                      callbacks.onNotify("Resource order updated.");
                      await callbacks.onRefresh();
                    } catch (error) {
                      callbacks.onError(error instanceof Error ? error.message : "Failed to reorder resource");
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-40"
                >
                  <ArrowDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <Button variant="secondary" onClick={() => openEdit(item)}>
                  <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    callbacks.onAskDelete({
                      title: `Delete "${item.title}"?`,
                      description: "This removes the resource from your library.",
                      endpoint: `/api/admin/resources/${item.id}`,
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-[var(--status-danger)]" strokeWidth={1.75} />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- 4. Skills Panel ---

export function SkillsAdminPanel({
  items,
  callbacks,
}: {
  items: Skill[];
  callbacks: PanelCallbacks;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("ai_engineering");
  const [sortOrder, setSortOrder] = useState("1");
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState<string>("ai_engineering");
  const [editSortOrder, setEditSortOrder] = useState("0");

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await submitJson(
        "/api/skills",
        "POST",
        {
          name: name.trim(),
          category,
          sortOrder: Number.parseInt(sortOrder, 10) || 0,
          isVisible: true,
        },
        "Could not add skill",
      );
      setName("");
      callbacks.onNotify("Skill added.");
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to add skill");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(item: Skill) {
    setEditingId(item.id);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditSortOrder(String(item.sortOrder));
  }

  async function handleSaveEdit(event: FormEvent, id: string) {
    event.preventDefault();
    setSaving(true);
    try {
      await submitJson(
        `/api/admin/skills/${id}`,
        "PATCH",
        {
          name: editName.trim(),
          category: editCategory,
          sortOrder: Number.parseInt(editSortOrder, 10) || 0,
        },
        "Could not update skill",
      );
      setEditingId(null);
      callbacks.onNotify("Skill updated.");
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to update skill");
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisibility(item: Skill) {
    try {
      await submitJson(
        `/api/admin/skills/${item.id}`,
        "PATCH",
        { isVisible: !item.isVisible },
        "Could not toggle skill visibility",
      );
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to update skill");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Skills & Capabilities</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Add, edit, reorder, hide/show, or remove technical skills displayed on your portfolio.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="card-surface grid gap-3 rounded-[var(--radius-card)] p-4 sm:grid-cols-[1.4fr_1fr_90px_auto] sm:items-end"
      >
        <div>
          <label
            htmlFor="skill-add-name"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Skill Name
          </label>
          <input
            id="skill-add-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Evaluation Harnesses"
            className={INPUT_CLASSES}
          />
        </div>
        <CategoryPicker
          label="Category"
          value={category}
          presets={DEFAULT_SKILL_CATEGORIES}
          existingValues={items.map((item) => item.category)}
          onChange={setCategory}
          placeholder="e.g., LLM Evaluation"
        />
        <div>
          <label
            htmlFor="skill-add-order"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Order
          </label>
          <input
            id="skill-add-order"
            type="number"
            min={0}
            max={999}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className={INPUT_CLASSES}
          />
        </div>
        <Button type="submit" disabled={saving}>
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{saving ? "Adding..." : "Add Skill"}</span>
        </Button>
      </form>

      {items.length === 0 ? (
        <EmptyState
          title="No skills yet"
          description="Add your core engineering, AI, and product skills above."
        />
      ) : (
        <div className="grid gap-2.5">
          {items.map((item) => (
            <div key={item.id} className="card-surface rounded-[var(--radius-card)] p-3.5">
              {editingId === item.id ? (
                <form
                  onSubmit={(event) => void handleSaveEdit(event, item.id)}
                  className="grid gap-3 sm:grid-cols-[1.4fr_1fr_90px_auto] sm:items-end"
                >
                  <div>
                    <label
                      htmlFor={`skill-edit-name-${item.id}`}
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Skill Name
                    </label>
                    <input
                      id={`skill-edit-name-${item.id}`}
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className={INPUT_CLASSES}
                    />
                  </div>
                  <CategoryPicker
                    label="Category"
                    value={editCategory}
                    presets={DEFAULT_SKILL_CATEGORIES}
                    existingValues={items.map((row) => row.category)}
                    onChange={setEditCategory}
                    placeholder="e.g., LLM Evaluation"
                  />
                  <div>
                    <label
                      htmlFor={`skill-edit-order-${item.id}`}
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Order
                    </label>
                    <input
                      id={`skill-edit-order-${item.id}`}
                      type="number"
                      min={0}
                      max={999}
                      value={editSortOrder}
                      onChange={(e) => setEditSortOrder(e.target.value)}
                      className={INPUT_CLASSES}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" disabled={saving}>
                      Save
                    </Button>
                    <Button variant="secondary" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--text-primary)]">{item.name}</p>
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                      {formatCategoryLabel(item.category)} · order {item.sortOrder} ·{" "}
                      {item.isVisible ? "visible" : "hidden"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" onClick={() => startEdit(item)}>
                      <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Edit</span>
                    </Button>
                    <Button variant="secondary" onClick={() => void toggleVisibility(item)}>
                      {item.isVisible ? "Hide" : "Show"}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        callbacks.onAskDelete({
                          title: `Delete "${item.name}"?`,
                          description: "This permanently removes this skill entry.",
                          endpoint: `/api/admin/skills/${item.id}`,
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4 text-[var(--status-danger)]" strokeWidth={1.75} />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- 5. Testimonials Panel ---

const TESTIMONIAL_STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "hidden", label: "Hidden" },
];

export function TestimonialsAdminPanel({
  items,
  profile,
  callbacks,
}: {
  items: Testimonial[];
  profile?: SiteProfile;
  callbacks: PanelCallbacks;
}) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const showTestimonialsOnHome = profile?.showTestimonialsOnHome !== false;

  async function handleToggleTestimonialsVisibility(nextVisible: boolean) {
    if (!profile || togglingVisibility) return;
    setTogglingVisibility(true);
    try {
      const { portraitPath: _, updatedAt: __, ...editableProfile } = profile;
      void _;
      void __;
      await submitJson(
        "/api/admin/site-profile",
        "PUT",
        {
          ...editableProfile,
          showTestimonialsOnHome: nextVisible,
        },
        "Could not update testimonials visibility",
      );
      callbacks.onNotify(
        nextVisible
          ? "Testimonials section is now visible on your Home page."
          : "Testimonials section is now hidden from your Home page.",
      );
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(
        error instanceof Error ? error.message : "Failed to update testimonials visibility",
      );
    } finally {
      setTogglingVisibility(false);
    }
  }

  const [authorName, setAuthorName] = useState("");
  const [role, setRole] = useState("");
  const [organization, setOrganization] = useState("");
  const [quote, setQuote] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [status, setStatus] = useState<Testimonial["status"]>("published");

  function openCreate() {
    setEditingId(null);
    setCreating(true);
    setAuthorName("");
    setRole("");
    setOrganization("");
    setQuote("");
    setAvatarUrl("");
    setStatus("published");
  }

  function openEdit(item: Testimonial) {
    setCreating(false);
    setEditingId(item.id);
    setAuthorName(item.authorName);
    setRole(item.role);
    setOrganization(item.organization);
    setQuote(item.quote);
    setAvatarUrl(item.avatarUrl ?? "");
    setStatus(item.status);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        authorName: authorName.trim(),
        role: role.trim(),
        organization: organization.trim(),
        quote: quote.trim(),
        avatarUrl: avatarUrl.trim() || undefined,
        status,
      };
      if (editingId) {
        await submitJson(
          `/api/admin/testimonials/${editingId}`,
          "PATCH",
          payload,
          "Could not update testimonial",
        );
        callbacks.onNotify("Testimonial updated.");
      } else {
        await submitJson("/api/testimonials", "POST", payload, "Could not create testimonial");
        callbacks.onNotify("Testimonial created.");
      }
      setCreating(false);
      setEditingId(null);
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to save testimonial");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Testimonials</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Curate client, collaborator, and 1-on-1 learner endorsements.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>New Testimonial</span>
        </Button>
      </div>

      {profile ? (
        <div className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] p-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Homepage Visibility
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Hide the Testimonials section from your Home page until you have testimonials ready.
            </p>
          </div>
          <CustomToggle
            label={showTestimonialsOnHome ? "Visible on Home page" : "Hidden on Home page"}
            checked={showTestimonialsOnHome}
            onChange={(checked) => void handleToggleTestimonialsVisibility(checked)}
          />
        </div>
      ) : null}

      {creating || editingId ? (
        <form
          onSubmit={handleSubmit}
          className="card-surface space-y-4 rounded-[var(--radius-card)] p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="testimonial-author"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Name
              </label>
              <input
                id="testimonial-author"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className={INPUT_CLASSES}
              />
            </div>
            <div>
              <label
                htmlFor="testimonial-role"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Role
              </label>
              <input
                id="testimonial-role"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={INPUT_CLASSES}
              />
            </div>
            <div>
              <label
                htmlFor="testimonial-org"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Organization
              </label>
              <input
                id="testimonial-org"
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className={INPUT_CLASSES}
              />
            </div>
            <CustomSelect
              label="Status"
              value={status}
              options={TESTIMONIAL_STATUS_OPTIONS}
              onChange={(val) => setStatus(val as Testimonial["status"])}
            />
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="testimonial-quote"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Quote
              </label>
              <VoiceDictationButton
                label="Dictate Quote"
                onTranscript={(text) => setQuote((prev) => appendDictatedText(prev, text))}
                onError={callbacks.onError}
              />
            </div>
            <textarea
              id="testimonial-quote"
              required
              rows={3}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className={TEXTAREA_CLASSES}
            />
          </div>

          <MediaUploadField
            label="Author Photo / Avatar (optional)"
            value={avatarUrl}
            onChange={setAvatarUrl}
            onNotify={callbacks.onNotify}
            onError={callbacks.onError}
          />

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setCreating(false);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Testimonial"}
            </Button>
          </div>
        </form>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="No testimonials yet"
          description="Add feedback from teams, organizations, or training learners."
          action={<Button onClick={openCreate}>New Testimonial</Button>}
        />
      ) : (
        <div className="grid gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="card-surface flex min-w-0 flex-col justify-between gap-4 rounded-[var(--radius-card)] p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs text-[var(--accent-text)]">
                    {item.status}
                  </span>
                  <span className="break-words text-sm font-semibold text-[var(--text-primary)]">
                    {item.authorName}
                  </span>
                  <span className="min-w-0 break-words text-xs text-[var(--text-muted)]">
                    {item.role} · {item.organization}
                  </span>
                </div>
                <p className="line-clamp-2 break-words text-sm text-[var(--text-secondary)]">“{item.quote}”</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button variant="secondary" onClick={() => openEdit(item)}>
                  <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    callbacks.onAskDelete({
                      title: `Delete testimonial from ${item.authorName}?`,
                      description: "This removes the testimonial permanently.",
                      endpoint: `/api/admin/testimonials/${item.id}`,
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-[var(--status-danger)]" strokeWidth={1.75} />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
