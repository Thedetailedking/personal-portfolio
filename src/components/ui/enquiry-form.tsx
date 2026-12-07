"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "./button";

export type EnquiryFormType = "mentorship" | "organization" | "general";

interface EnquiryFormProps {
  type: EnquiryFormType;
  submitLabel?: string;
}

interface FieldError {
  field: string;
  message: string;
}

const ROLE_PLACEHOLDERS: Record<EnquiryFormType, string> = {
  mentorship: "e.g., Full-stack developer transitioning into AI engineering",
  organization: "e.g., AI workflow automation, staff training, or product build",
  general: "e.g., Speaking, engineering role, or collaboration",
};

const MESSAGE_PLACEHOLDERS: Record<EnquiryFormType, string> = {
  mentorship:
    "Share your current background, the exact skills or project target you want to achieve, and your timeline.",
  organization:
    "Tell me about your team, the problem you want to solve, and any timeline or goals.",
  general: "Share how I can help and the best way to reach you.",
};

export function EnquiryForm({ type, submitLabel }: EnquiryFormProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [roleOrGoal, setRoleOrGoal] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type,
          fullName,
          email,
          organizationName: organizationName || undefined,
          roleOrGoal: roleOrGoal || undefined,
          message,
          website,
        }),
      });

      const data = (await response.json()) as {
        received?: boolean;
        error?: { message?: string; details?: FieldError[] };
      };

      if (!response.ok) {
        if (Array.isArray(data.error?.details)) {
          const mapped: Record<string, string> = {};
          for (const issue of data.error.details) {
            mapped[issue.field] = issue.message;
          }
          setFieldErrors(mapped);
        }
        setErrorMessage(data.error?.message ?? "Could not submit your enquiry. Please try again.");
        setStatus("error");
        return;
      }

      setStatus("success");
      setFullName("");
      setEmail("");
      setOrganizationName("");
      setRoleOrGoal("");
      setMessage("");
      setWebsite("");
    } catch {
      setErrorMessage("Network error while sending your enquiry. Please retry.");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="rounded-[var(--radius-card)] border border-[var(--accent)] bg-[var(--accent-soft)] p-6"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Enquiry received
            </h3>
            <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
              Thank you for reaching out. Augustine will review your details and follow up by email.
            </p>
            <div className="mt-4">
              <Button variant="secondary" onClick={() => setStatus("idle")}>
                Send another message
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const inputClasses =
    "mt-1.5 block w-full min-h-11 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Hidden honeypot field to catch automated spam bots without annoying human visitors. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor={`website-${type}`}>Website</label>
        <input
          id={`website-${type}`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`fullName-${type}`}
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Full name
          </label>
          <input
            id={`fullName-${type}`}
            name="fullName"
            type="text"
            required
            autoComplete="name"
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClasses}
          />
          {fieldErrors.fullName ? (
            <p className="mt-1 text-xs text-[var(--status-danger)]">{fieldErrors.fullName}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`email-${type}`}
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Email address
          </label>
          <input
            id={`email-${type}`}
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClasses}
          />
          {fieldErrors.email ? (
            <p className="mt-1 text-xs text-[var(--status-danger)]">{fieldErrors.email}</p>
          ) : null}
        </div>
      </div>

      {type === "organization" ? (
        <div>
          <label
            htmlFor={`organization-${type}`}
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Organization or school
          </label>
          <input
            id={`organization-${type}`}
            name="organizationName"
            type="text"
            placeholder="Company, school, or team name"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            className={inputClasses}
          />
        </div>
      ) : null}

      <div>
        <label
          htmlFor={`roleOrGoal-${type}`}
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          {type === "mentorship"
            ? "Current role & learning goal"
            : type === "organization"
              ? "Engagement focus"
              : "Topic"}
        </label>
        <input
          id={`roleOrGoal-${type}`}
          name="roleOrGoal"
          type="text"
          placeholder={ROLE_PLACEHOLDERS[type]}
          value={roleOrGoal}
          onChange={(e) => setRoleOrGoal(e.target.value)}
          className={inputClasses}
        />
      </div>

      <div>
        <label
          htmlFor={`message-${type}`}
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          Details
        </label>
        <textarea
          id={`message-${type}`}
          name="message"
          rows={4}
          required
          placeholder={MESSAGE_PLACEHOLDERS[type]}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={`${inputClasses} min-h-[112px] resize-y`}
        />
        {fieldErrors.message ? (
          <p className="mt-1 text-xs text-[var(--status-danger)]">{fieldErrors.message}</p>
        ) : null}
      </div>

      {status === "error" && errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--status-danger)]/40 bg-[var(--bg-subtle)] px-3.5 py-3 text-sm text-[var(--status-danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="pt-1">
        <Button type="submit" disabled={status === "submitting"} className="w-full sm:w-auto">
          {status === "submitting" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
              <span>Sending…</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>{submitLabel ?? "Send enquiry"}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
