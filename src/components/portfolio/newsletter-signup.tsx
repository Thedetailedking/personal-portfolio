"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          website,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Could not subscribe. Please check your email.");
        return;
      }

      setSubscribed(true);
      setEmail("");
    } catch {
      setErrorMessage("Network error while subscribing. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="max-w-md">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)]">
            <Mail className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Newsletter (Optional)</span>
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Occasional updates when new AI engineering case studies, articles, or free tools ship.
          </p>
        </div>

        {subscribed ? (
          <div
            role="status"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--accent-soft)] px-4 py-2 text-sm font-medium text-[var(--accent-text)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Subscribed — thank you for joining.</span>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex w-full flex-col gap-2 sm:max-w-md sm:flex-row"
            noValidate
          >
            {/* Hidden honeypot field left blank by real visitors */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              className="hidden"
            />
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="min-h-11 flex-1 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:text-sm"
            />
            <Button type="submit" disabled={submitting} className="shrink-0">
              {submitting ? "Joining..." : "Subscribe"}
            </Button>
          </form>
        )}
      </div>

      {errorMessage ? (
        <p role="alert" className="mt-2 text-xs text-[var(--status-danger)]">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
