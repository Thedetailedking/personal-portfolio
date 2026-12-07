"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, ExternalLink, Pencil, Plus, Send, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomDateTimePicker } from "@/components/ui/custom-datetime-picker";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { SocialAccountPublic, SocialPlatform, SocialPost } from "@/lib/schemas/studio";
import { formatAdminError, INPUT_CLASSES, TEXTAREA_CLASSES } from "./admin-types";
import { clearSavedDraft, readSavedDraft, saveDraftValue } from "./use-draft-autosave";
import { appendDictatedText, VoiceDictationButton } from "./voice-dictation-button";

export interface SocialSourcePrefill {
  sourceType: "project" | "insight";
  sourceId: string;
  title: string;
  summary: string;
  url: string;
}

interface SocialStudioPanelProps {
  prefill: SocialSourcePrefill | null;
  onClearPrefill: () => void;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

const PLATFORMS: Array<{ value: SocialPlatform; label: string }> = [
  { value: "linkedin", label: "LinkedIn" },
  { value: "x", label: "X / Twitter" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
];

const SOCIAL_COMPOSER_DRAFT_KEY = "ae_studio_social_composer_v2";

export function SocialStudioPanel({
  prefill,
  onClearPrefill,
  onNotify,
  onError,
}: SocialStudioPanelProps) {
  const [accounts, setAccounts] = useState<SocialAccountPublic[]>([]);
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [queueFilter, setQueueFilter] = useState("all");

  // Account form
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [accPlatform, setAccPlatform] = useState<SocialPlatform>("linkedin");
  const [accHandle, setAccHandle] = useState("");
  const [accProfileUrl, setAccProfileUrl] = useState("");
  const [accMode, setAccMode] = useState<"manual_handoff" | "webhook_bridge">("manual_handoff");
  const [accWebhookUrl, setAccWebhookUrl] = useState("");
  const [accNotes, setAccNotes] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  // Post composer + generator + inline queue editing
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postPlatform, setPostPlatform] = useState<SocialPlatform>("linkedin");
  const [sourceType, setSourceType] = useState<"project" | "insight" | "custom">(
    prefill?.sourceType ?? "custom",
  );
  const [sourceId, setSourceId] = useState<string | undefined>(prefill?.sourceId);
  const [draftTitle, setDraftTitle] = useState(prefill?.title ?? "");
  const [draftSummary, setDraftSummary] = useState(prefill?.summary ?? "");
  const [draftUrl, setDraftUrl] = useState(prefill?.url ?? "");
  const [postContent, setPostContent] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [generating, setGenerating] = useState(false);
  const [savingPost, setSavingPost] = useState(false);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    title: string;
    endpoint: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (prefill || editingPostId) return;
    const timer = window.setTimeout(() => {
      const saved = readSavedDraft<{ postContent?: string; scheduledFor?: string }>(
        SOCIAL_COMPOSER_DRAFT_KEY,
      );
      if (saved?.postContent) {
        setPostContent(saved.postContent);
        if (saved.scheduledFor) setScheduledFor(saved.scheduledFor);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [prefill, editingPostId]);

  useEffect(() => {
    if (editingPostId) return;
    if (!postContent.trim() && !scheduledFor) {
      clearSavedDraft(SOCIAL_COMPOSER_DRAFT_KEY);
      return;
    }
    saveDraftValue(SOCIAL_COMPOSER_DRAFT_KEY, { postContent, scheduledFor });
  }, [editingPostId, postContent, scheduledFor]);

  const fetchAll = useCallback(async () => {
    const [accRes, postRes] = await Promise.all([
      fetch("/api/admin/social-accounts", { cache: "no-store" }),
      fetch("/api/admin/social-posts", { cache: "no-store" }),
    ]);
    const accBody = await accRes.json().catch(() => null);
    const postBody = await postRes.json().catch(() => null);
    if (!accRes.ok || !postRes.ok) {
      throw new Error(
        formatAdminError(accBody ?? postBody, "Could not load social accounts or queue"),
      );
    }
    return {
      accounts: (accBody?.items ?? []) as SocialAccountPublic[],
      posts: (postBody?.items ?? []) as SocialPost[],
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchAll()
      .then((data) => {
        if (!active) return;
        setAccounts(data.accounts);
        setPosts(data.posts);
      })
      .catch((error) => {
        if (!active) return;
        onError(error instanceof Error ? error.message : "Failed to load Social Studio");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAll, onError]);

  async function refresh() {
    try {
      const data = await fetchAll();
      setAccounts(data.accounts);
      setPosts(data.posts);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Refresh failed");
    }
  }

  async function handleSaveAccount(event: FormEvent) {
    event.preventDefault();
    setSavingAccount(true);
    try {
      const res = await fetch("/api/admin/social-accounts", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          platform: accPlatform,
          handle: accHandle.trim(),
          profileUrl: accProfileUrl.trim(),
          connected: true,
          automationMode: accMode,
          webhookUrl: accMode === "webhook_bridge" ? accWebhookUrl.trim() || undefined : undefined,
          notes: accNotes.trim() || undefined,
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(formatAdminError(body, "Failed to save social account"));
      onNotify(
        `Saved ${accPlatform} account (${accMode === "webhook_bridge" ? "Webhook Bridge" : "Manual Handoff"}).`,
      );
      setShowAccountForm(false);
      setAccHandle("");
      setAccProfileUrl("");
      setAccWebhookUrl("");
      setAccNotes("");
      await refresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Could not save account");
    } finally {
      setSavingAccount(false);
    }
  }

  async function handleGenerateDraft() {
    if (!draftTitle.trim() || draftSummary.trim().length < 10) {
      onError("Enter a topic title and at least 10 characters of context to generate copy.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/social-posts/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: draftTitle.trim(),
          summary: draftSummary.trim(),
          kind: sourceType === "project" ? "project" : "insight",
          url: draftUrl.trim() || undefined,
          platforms: [postPlatform],
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(formatAdminError(body, "Could not generate social copy"));
      const generated = body?.drafts?.[postPlatform];
      if (generated) {
        setPostContent(generated);
        onNotify(
          body.engine === "groq"
            ? `Drafted ${postPlatform} post with Groq AI.`
            : `Drafted ${postPlatform} post using clean studio template.`,
        );
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : "Draft generation failed");
    } finally {
      setGenerating(false);
    }
  }

  function startEditQueuedPost(post: SocialPost) {
    setEditingPostId(post.id);
    setPostPlatform(post.platform);
    setSourceType(post.sourceType);
    setSourceId(post.sourceId);
    setPostContent(post.content);
    setScheduledFor(post.scheduledFor ?? "");
  }

  function resetComposer() {
    setEditingPostId(null);
    setPostContent("");
    setScheduledFor("");
    clearSavedDraft(SOCIAL_COMPOSER_DRAFT_KEY);
    onClearPrefill();
  }

  async function handleSavePost(event: FormEvent) {
    event.preventDefault();
    setSavingPost(true);
    try {
      const scheduledIso = scheduledFor ? new Date(scheduledFor).toISOString() : undefined;
      if (editingPostId) {
        const res = await fetch(`/api/admin/social-posts/${editingPostId}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            platform: postPlatform,
            content: postContent.trim(),
            status: scheduledIso ? "scheduled" : "draft",
            scheduledFor: scheduledIso,
          }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(formatAdminError(body, "Could not update social post"));
        onNotify("Queued social post updated.");
      } else {
        const res = await fetch("/api/admin/social-posts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            platform: postPlatform,
            sourceType,
            sourceId,
            content: postContent.trim(),
            status: scheduledIso ? "scheduled" : "draft",
            scheduledFor: scheduledIso,
          }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(formatAdminError(body, "Could not save social post"));
        onNotify("Social post added to distribution queue.");
      }
      resetComposer();
      await refresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Failed to save post");
    } finally {
      setSavingPost(false);
    }
  }

  async function handleDispatch(post: SocialPost) {
    setDispatchingId(post.id);
    try {
      const res = await fetch(`/api/admin/social-posts/${post.id}/dispatch`, {
        method: "POST",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(formatAdminError(body, "Dispatch failed"));
      const updated = body?.item as SocialPost | undefined;
      if (updated?.status === "published") {
        onNotify(`Dispatched ${post.platform} post to your configured webhook.`);
      } else {
        onNotify(
          `Marked ${post.platform} post as Manual Ready — copy it below and post directly to your account.`,
        );
      }
      await refresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Dispatch failed");
    } finally {
      setDispatchingId(null);
    }
  }

  async function copyPost(post: SocialPost) {
    try {
      await navigator.clipboard.writeText(post.content);
      setCopiedId(post.id);
      onNotify("Post copy copied to clipboard.");
      setTimeout(() => setCopiedId((prev) => (prev === post.id ? null : prev)), 2000);
    } catch {
      onError("Clipboard permission blocked — select and copy manually.");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(deleteTarget.endpoint, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(formatAdminError(body, "Delete failed"));
      }
      onNotify(`Removed ${deleteTarget.title}.`);
      setDeleteTarget(null);
      await refresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  }

  const filteredPosts =
    queueFilter === "all" ? posts : posts.filter((post) => post.status === queueFilter);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            Social Distribution Studio
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Connect social channels for one-click Copy & Manual Handoff, or attach a Make/Zapier/n8n webhook URL for automated publishing.
          </p>
        </div>
        <Button type="button" onClick={() => setShowAccountForm((prev) => !prev)}>
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          {showAccountForm ? "Hide Channel Form" : "Connect Channel"}
        </Button>
      </div>

      {/* Social Accounts */}
      {showAccountForm ? (
        <form
          onSubmit={handleSaveAccount}
          className="space-y-4 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <CustomSelect
              label="Platform"
              value={accPlatform}
              options={PLATFORMS}
              onChange={(val) => setAccPlatform(val as SocialPlatform)}
            />
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Handle</span>
              <input
                required
                value={accHandle}
                onChange={(e) => setAccHandle(e.target.value)}
                placeholder="@augustineezekiel"
                className={INPUT_CLASSES}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Profile URL</span>
              <input
                required
                value={accProfileUrl}
                onChange={(e) => setAccProfileUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className={INPUT_CLASSES}
              />
            </label>
            <CustomSelect
              label="Publishing Mode"
              value={accMode}
              options={[
                { value: "manual_handoff", label: "Manual Handoff (copy-ready)" },
                { value: "webhook_bridge", label: "Webhook Bridge (Zapier / Make / n8n)" },
              ]}
              onChange={(val) => setAccMode(val as "manual_handoff" | "webhook_bridge")}
            />
          </div>

          {accMode === "webhook_bridge" ? (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Automation Webhook URL (stored encrypted)
              </span>
              <input
                required
                value={accWebhookUrl}
                onChange={(e) => setAccWebhookUrl(e.target.value)}
                placeholder="https://hook.eu2.make.com/..."
                className={INPUT_CLASSES}
              />
            </label>
          ) : null}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Notes (optional)</span>
            <input
              value={accNotes}
              onChange={(e) => setAccNotes(e.target.value)}
              placeholder="Best posting cadence or content format"
              className={INPUT_CLASSES}
            />
          </label>

          <div className="flex gap-3">
            <Button type="submit" disabled={savingAccount}>
              {savingAccount ? "Saving..." : "Save Channel"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setShowAccountForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="flex min-w-0 flex-col justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold uppercase text-[var(--accent-text)]">
                  {acc.platform}
                </span>
                <span className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                  {acc.automationMode === "webhook_bridge" && acc.hasWebhook
                    ? "Webhook Bridge"
                    : "Manual Handoff"}
                </span>
              </div>
              <p className="mt-1 break-all text-sm font-semibold text-[var(--text-primary)]">{acc.handle}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
              <a
                href={acc.profileUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 text-xs text-[var(--accent-text)] hover:underline"
              >
                Open Profile
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
              </a>
              <button
                type="button"
                onClick={() =>
                  setDeleteTarget({
                    title: `${acc.platform} channel`,
                    endpoint: `/api/admin/social-accounts/${acc.id}`,
                  })
                }
                className="inline-flex min-h-11 items-center gap-1 text-xs text-[var(--status-danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSavePost}
        className="space-y-4 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {editingPostId ? "Edit Queued Social Post" : "Compose or Repurpose Social Post"}
          </h3>
          {prefill || editingPostId ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSourceType("custom");
                setSourceId(undefined);
                resetComposer();
              }}
              className="px-2.5 text-xs"
            >
              {editingPostId ? "Cancel Edit" : "Clear Linked Source"}
            </Button>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <CustomSelect
            label="Target Platform"
            value={postPlatform}
            options={PLATFORMS}
            onChange={(val) => setPostPlatform(val as SocialPlatform)}
          />
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Topic / Source Title (for AI drafting)
            </span>
            <input
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Clinical Documentation Copilot launch"
              className={INPUT_CLASSES}
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_240px]">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Context / Takeaway (for AI drafting)
              </span>
              <VoiceDictationButton
                label="Dictate Context"
                onTranscript={(text) => setDraftSummary((prev) => appendDictatedText(prev, text))}
                onError={onError}
              />
            </div>
            <input
              value={draftSummary}
              onChange={(e) => setDraftSummary(e.target.value)}
              placeholder="What problem it solves, concrete metrics, or lesson learned..."
              className={INPUT_CLASSES}
            />
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Link URL (optional)</span>
            <input
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://..."
              className={INPUT_CLASSES}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={generating}
            onClick={handleGenerateDraft}
          >
            <Sparkles className="h-4 w-4" strokeWidth={1.75} />
            {generating ? "Drafting..." : "Draft with Groq AI / Template"}
          </Button>
          <span className="text-xs text-[var(--text-muted)]">
            Uses your Groq key from Settings when configured.
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="social-post-copy" className="text-xs font-medium text-[var(--text-secondary)]">
              Post Copy
            </label>
            <VoiceDictationButton
              label="Dictate Post"
              onTranscript={(text) => setPostContent((prev) => appendDictatedText(prev, text))}
              onError={onError}
            />
          </div>
          <textarea
            id="social-post-copy"
            required
            rows={4}
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="Write, dictate, or refine your social post copy before queuing..."
            className={`${TEXTAREA_CLASSES} min-h-[112px] max-h-[260px] resize-y overflow-y-auto`}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-[300px_1fr] sm:items-end">
          <CustomDateTimePicker
            label="Schedule Time (optional)"
            mode="datetime"
            value={scheduledFor}
            onChange={setScheduledFor}
            placeholder="Schedule date & time..."
          />
          <div className="flex justify-end gap-2">
            {editingPostId ? (
              <Button type="button" variant="secondary" onClick={resetComposer}>
                Cancel
              </Button>
            ) : null}
            <Button type="submit" disabled={savingPost || !postContent.trim()}>
              {savingPost
                ? "Saving..."
                : editingPostId
                  ? "Update Queue Item"
                  : scheduledFor
                    ? "Schedule Post"
                    : "Save to Queue"}
            </Button>
          </div>
        </div>
      </form>

      {/* Queue */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">
            Distribution Queue ({loading ? "..." : posts.length})
          </h3>
          <SegmentedTabs
            ariaLabel="Filter social queue by status"
            selected={queueFilter}
            onSelect={setQueueFilter}
            options={[
              { value: "all", label: "All", count: posts.length },
              {
                value: "draft",
                label: "Drafts",
                count: posts.filter((p) => p.status === "draft").length,
              },
              {
                value: "scheduled",
                label: "Scheduled",
                count: posts.filter((p) => p.status === "scheduled").length,
              },
              {
                value: "manual_ready",
                label: "Manual Ready",
                count: posts.filter((p) => p.status === "manual_ready").length,
              },
              {
                value: "published",
                label: "Published",
                count: posts.filter((p) => p.status === "published").length,
              },
            ]}
          />
        </div>

        {filteredPosts.length === 0 ? (
          <EmptyState
            title="No social posts in this view"
            description="Generate copy from any Project or Insight in Content Planner, or compose directly above."
          />
        ) : (
          <div className="space-y-3">
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                className="min-w-0 space-y-3 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                      {post.platform}
                    </span>
                    <span className="rounded-[var(--radius-chip)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--accent-text)]">
                      {post.status.replace("_", " ")}
                    </span>
                    {post.scheduledFor ? (
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        Scheduled {new Date(post.scheduledFor).toLocaleString()}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => startEditQueuedPost(post)}
                      className="px-3 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => copyPost(post)}
                      className="px-3 text-xs"
                    >
                      {copiedId === post.id ? (
                        <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                      ) : (
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                      {copiedId === post.id ? "Copied" : "Copy Text"}
                    </Button>
                    <Button
                      type="button"
                      disabled={dispatchingId === post.id}
                      onClick={() => handleDispatch(post)}
                      className="px-3 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {dispatchingId === post.id ? "Sending..." : "Publish / Handoff"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        setDeleteTarget({
                          title: `${post.platform} post`,
                          endpoint: `/api/admin/social-posts/${post.id}`,
                        })
                      }
                      className="px-3 text-xs text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Delete
                    </Button>
                  </div>
                </div>
                <p className="break-words whitespace-pre-line text-sm text-[var(--text-primary)]">{post.content}</p>
                {post.statusNote ? (
                  <p className="break-words text-xs text-[var(--text-muted)]">{post.statusNote}</p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Remove ${deleteTarget?.title ?? "item"}?`}
        description="This action cannot be undone."
        confirmLabel="Remove"
        destructive
        pending={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
