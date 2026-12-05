"use client";

import { useState } from "react";
import { CheckCircle2, MailX } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NewsletterUnsubscribeCard({ token }: { token?: string }) {
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleUnsubscribe() {
    if (!token || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/newsletter/unsubscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Subscription link is invalid or expired.");
        return;
      }
      setDone(true);
    } catch {
      setErrorMessage("Network error while unsubscribing. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg py-8">
      <div className="card-surface space-y-5 rounded-[var(--radius-card)] p-6 sm:p-8">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--accent-text)]">
          {done ? (
            <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <MailX className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          )}
        </div>

        <div>
          <p className="font-mono text-xs text-[var(--accent-text)]">NEWSLETTER PREFERENCES</p>
          <h1 className="mt-1.5 text-2xl font-bold text-[var(--text-primary)]">
            {done ? "You have been unsubscribed" : "Unsubscribe from newsletter"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
            {done
              ? "You will no longer receive newsletter updates from Augustine Ezekiel."
              : token
                ? "Confirm below to stop receiving newsletter updates."
                : "Missing unsubscribe token in URL."}
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-[var(--radius-control)] border border-[var(--status-danger)]/40 bg-[var(--bg-subtle)] px-4 py-3 text-sm text-[var(--status-danger)]"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3">
          {!done && token ? (
            <Button onClick={() => void handleUnsubscribe()} disabled={submitting}>
              {submitting ? "Updating..." : "Confirm Unsubscribe"}
            </Button>
          ) : null}
          <Button href="/" variant="secondary">
            Return Home
          </Button>
        </div>
      </div>
    </div>
  );
}
