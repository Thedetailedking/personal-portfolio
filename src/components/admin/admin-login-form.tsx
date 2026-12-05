"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminLoginFormProps {
  nextPath?: string;
}

export function AdminLoginForm({ nextPath = "/dashboard" }: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: { message?: string; code?: string };
        };
        if (response.status === 429) {
          const retryAfter = response.headers.get("Retry-After");
          setErrorMessage(
            retryAfter
              ? `${body.error?.message ?? "Too many failed attempts."} Try again in ${retryAfter}s.`
              : (body.error?.message ?? "Too many failed attempts. Please wait and try again."),
          );
        } else {
          setErrorMessage(body.error?.message ?? "Invalid email or password.");
        }
        return;
      }

      const safeDestination = nextPath.startsWith("/dashboard") ? nextPath : "/dashboard";
      router.push(safeDestination);
      router.refresh();
    } catch {
      setErrorMessage("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-[var(--status-danger)]/40 bg-[var(--bg-subtle)] px-4 py-3 text-sm text-[var(--status-danger)]"
        >
          {errorMessage}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="admin-email"
          className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
        >
          Admin email
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        />
      </div>

      <div>
        <label
          htmlFor="admin-password"
          className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
        >
          Password
        </label>
        <div className="relative flex items-center">
          <input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter admin password"
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2.5 pl-3.5 pr-12 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          />
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-1 inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <Button type="submit" disabled={submitting} className="w-full">
        <Lock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        <span>{submitting ? "Signing in..." : "Sign in to Studio"}</span>
        <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </Button>
    </form>
  );
}
