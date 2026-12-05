import type { Metadata } from "next";
import { Building2, Check, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EnquiryForm } from "@/components/ui/enquiry-form";
import { SectionHeader } from "@/components/ui/section-header";
import { getPublicSiteProfile } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mentorship",
  description:
    "1-on-1 personal AI & software engineering mentorship (₦100,000) and custom organizational engagements with Augustine Ezekiel.",
};

const MENTORSHIP_INCLUDES = [
  "1-on-1 personal guidance tailored to your field and development goals",
  "Weekly live teaching and mentorship meetings",
  "Practical code, architecture, and portfolio project reviews",
  "Access to a private communication group after payment confirmation",
];

const ONBOARDING_STEPS = [
  { step: "01", title: "Submit enquiry", text: "Share your current background and learning goals below." },
  { step: "02", title: "Review & reply", text: "Augustine reviews your submission and reaches out directly." },
  { step: "03", title: "Confirm payment", text: "Schedule details and the ₦100,000 fee are discussed and confirmed." },
  { step: "04", title: "Onboarding", text: "You join the private communication group and begin weekly sessions." },
];

export default async function MentorshipPage() {
  const profile = await getPublicSiteProfile();
  const mentorshipIncludes =
    profile.mentorshipIncludes && profile.mentorshipIncludes.length > 0
      ? profile.mentorshipIncludes
      : MENTORSHIP_INCLUDES;
  const onboardingSteps =
    profile.mentorshipSteps && profile.mentorshipSteps.length > 0
      ? profile.mentorshipSteps
      : ONBOARDING_STEPS;

  return (
    <div className="space-y-14">
      <header className="max-w-2xl">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          04 / MENTORSHIP
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Personal Mentorship & Organizational Engagements
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
          Direct, structured guidance to help individuals build real AI engineering capability—and
          practical workshops or product delivery for organizations.
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-[1.15fr_0.85fr]">
        <div className="card-surface rounded-[var(--radius-card)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)]">
              <Users className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Personal Mentorship (1-on-1)</span>
            </span>
            <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono text-sm font-semibold text-[var(--accent-text)] tabular-nums">
              {profile.mentorshipFeeNgn} / person
            </span>
          </div>

          <h2 className="mt-4 text-2xl font-bold text-[var(--text-primary)]">
            What is included
          </h2>
          <ul className="mt-4 space-y-3">
            {mentorshipIncludes.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm leading-6 text-[var(--text-secondary)]">
                <Check
                  className="mt-1 h-4 w-4 shrink-0 text-[var(--accent-text)]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
            <p className="font-mono text-xs text-[var(--text-muted)]">HOW ONBOARDING WORKS</p>
            <ol className="mt-3 grid gap-3 sm:grid-cols-2">
              {onboardingSteps.map((item) => (
                <li
                  key={item.step}
                  className="rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3.5"
                >
                  <p className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                    {item.step} · {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">{item.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="card-surface flex flex-col justify-between rounded-[var(--radius-card)] p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)]">
              <Building2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Schools, Companies & Teams</span>
            </span>
            <h2 className="mt-3 text-xl font-bold text-[var(--text-primary)]">
              Organizational Engagements
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              Available for staff training, organizational mentorship, AI implementation, workflow
              automation, and software development.
            </p>
            <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
              Requirements and pricing are scoped privately based on your team size and goals.
            </p>
          </div>
          <div className="mt-6">
            <Button href="/contact?tab=organization" variant="secondary" className="w-full">
              Submit Organizational Enquiry
            </Button>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <SectionHeader
          index="05"
          label="Apply"
          title="Personal Mentorship Enquiry"
          description="Fill out the form below to start the conversation. Payment and onboarding are confirmed directly after review."
        />
        <div className="card-surface max-w-2xl rounded-[var(--radius-card)] p-6">
          <EnquiryForm type="mentorship" submitLabel="Submit mentorship enquiry" />
        </div>
      </section>
    </div>
  );
}
