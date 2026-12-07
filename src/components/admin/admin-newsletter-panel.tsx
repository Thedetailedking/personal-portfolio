"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { NewsletterBroadcastResult, PublicNewsletterSubscriber } from "@/lib/schemas/phase4";
import { formatAdminError, INPUT_CLASSES, TEXTAREA_CLASSES } from "./admin-types";

export function AdminNewsletterPanel({
  refreshVersion = 0,
  onAskDelete,
  onNotify,
  onError,
}: {
  refreshVersion?: number;
  onAskDelete: (opts: { title: string; description: string; endpoint: string }) => void;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [subscribers, setSubscribers] = useState<PublicNewsletterSubscriber[]>([]);
  const [loading, setLoading] = useState(true);

  const [subject, setSubject] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const loadSubscribers = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/newsletter", { cache: "no-store" });
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        throw new Error(formatAdminError(payload, "Failed to load subscribers"));
      }
      const data = (await res.json()) as { items: PublicNewsletterSubscriber[] };
      setSubscribers(data.items);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Could not load newsletter subscribers");
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/newsletter", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          const payload = await res.json().catch(() => null);
          throw new Error(formatAdminError(payload, "Failed to load subscribers"));
        }
        const data = (await res.json()) as { items: PublicNewsletterSubscriber[] };
        if (active) setSubscribers(data.items);
      })
      .catch((error) => {
        if (active) {
          onError(error instanceof Error ? error.message : "Could not load newsletter subscribers");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshVersion, onError]);

  async function handleSendBroadcast(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/admin/newsletter/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim(),
          previewText: previewText.trim() || undefined,
          body: body.trim(),
        }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        throw new Error(formatAdminError(payload, "Could not send newsletter"));
      }
      const result = (await res.json()) as NewsletterBroadcastResult;
      if (result.skippedReason) {
        onError(`Broadcast skipped: ${result.skippedReason}`);
      } else {
        onNotify(
          `Newsletter sent to ${result.sentCount}/${result.totalRecipients} active subscriber(s).`,
        );
        setSubject("");
        setPreviewText("");
        setBody("");
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : "Failed to send newsletter");
    } finally {
      setSending(false);
    }
  }

  const activeCount = subscribers.filter((s) => s.status === "active").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Newsletter & Subscribers</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {activeCount} active subscriber(s) · {subscribers.length} total
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadSubscribers()} disabled={loading}>
          Refresh Subscribers
        </Button>
      </div>

      <form
        onSubmit={handleSendBroadcast}
        className="card-surface space-y-4 rounded-[var(--radius-card)] p-5"
      >
        <h3 className="text-base font-semibold text-[var(--text-primary)]">
          Send Newsletter Update
        </h3>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="nl-subject"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Subject
            </label>
            <input
              id="nl-subject"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="New Case Study: AI Triage Engine"
              className={INPUT_CLASSES}
            />
          </div>
          <div>
            <label
              htmlFor="nl-preview"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Preview Text (optional)
            </label>
            <input
              id="nl-preview"
              value={previewText}
              onChange={(e) => setPreviewText(e.target.value)}
              placeholder="Lessons from building evaluation-first AI products."
              className={INPUT_CLASSES}
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="nl-body"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Message Body (separate paragraphs with a blank line)
          </label>
          <textarea
            id="nl-body"
            required
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share new articles, project breakdowns, or free tools..."
            className={TEXTAREA_CLASSES}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={sending || activeCount === 0}>
            <Send className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{sending ? "Sending..." : `Send to ${activeCount} Active`}</span>
          </Button>
        </div>
      </form>

      {loading ? (
        <div className="h-24 animate-pulse rounded-[var(--radius-card)] bg-[var(--bg-subtle)]" />
      ) : subscribers.length === 0 ? (
        <EmptyState
          title="No newsletter subscribers yet"
          description="Subscribers who sign up from the site footer appear here."
        />
      ) : (
        <div className="grid min-w-0 gap-2.5">
          {subscribers.map((sub) => (
            <div
              key={sub.id}
              className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] p-3.5"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--text-primary)]">{sub.email}</p>
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  {sub.status} · joined {new Date(sub.subscribedAt).toLocaleDateString()}
                </p>
              </div>
              <Button
                variant="ghost"
                onClick={() =>
                  onAskDelete({
                    title: `Remove ${sub.email}?`,
                    description: "This removes the subscriber from your list.",
                    endpoint: `/api/admin/newsletter/${sub.id}`,
                  })
                }
              >
                <Trash2 className="h-4 w-4 text-[var(--status-danger)]" strokeWidth={1.75} />
                <span>Remove</span>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
