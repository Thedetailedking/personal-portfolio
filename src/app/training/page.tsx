import type { Metadata } from "next";
import { Building2, Check, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EnquiryForm } from "@/components/ui/enquiry-form";
import { SectionHeader } from "@/components/ui/section-header";
import { getPublicSiteProfile } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getPublicSiteProfile();
  return {
    title: "Personal Training",
    description: `Private personal AI and software engineering training (${profile.mentorshipFeeNgn}) built around your learning goals, plus team workshops and software delivery.`,
  };
}

const TRAINING_INCLUDES = [
  "Personal training structured around your exact learning goal and real project ideas",
  "Weekly live teaching, guided build sessions, and direct feedback",
  "Practical code, architecture, and portfolio reviews",
  "Direct access to the private group after payment confirmation",
];

function buildDefaultOnboardingSteps(mentorshipFeeNgn: string) {
  return [
    { step: "01", title: "Submit enquiry", text: "Share your background and the exact goal you want to reach." },
    { step: "02", title: "Review & align", text: "I review your request and put together a clear training plan." },
    { step: "03", title: "Confirm payment", text: `Schedule details and the ${mentorshipFeeNgn} fee are confirmed.` },
    { step: "04", title: "Start training", text: "You join the private group and begin your weekly live sessions." },
  ];
}

export default async function TrainingPage() {
  const profile = await getPublicSiteProfile();
  const trainingIncludes =
    profile.mentorshipIncludes && profile.mentorshipIncludes.length > 0
      ? profile.mentorshipIncludes
      : TRAINING_INCLUDES;
  const onboardingSteps =
    profile.mentorshipSteps && profile.mentorshipSteps.length > 0
      ? profile.mentorshipSteps
      : buildDefaultOnboardingSteps(profile.mentorshipFeeNgn);

  return (
    <div className="min-w-0 space-y-14">
      <header className="max-w-2xl">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          04 / TRAINING
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Personal Training & Team Programs
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
          Private training built around what you actually want to learn and ship, plus practical workshops and software delivery for organizations.
        </p>
      </header>

      <section className="grid min-w-0 gap-6 md:grid-cols-[1.15fr_0.85fr]">
        <div className="card-surface min-w-0 rounded-[var(--radius-card)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)]">
              <Users className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Personal Training</span>
            </span>
            <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono text-sm font-semibold text-[var(--accent-text)] tabular-nums">
              {profile.mentorshipFeeNgn} / person
            </span>
          </div>

          <h2 className="mt-4 text-2xl font-bold text-[var(--text-primary)]">
            What you get
          </h2>
          <ul className="mt-4 space-y-3">
            {trainingIncludes.map((item) => (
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
            <p className="font-mono text-xs text-[var(--text-muted)]">HOW PERSONAL TRAINING WORKS</p>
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

        <div className="card-surface flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)]">
              <Building2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Schools, Companies & Teams</span>
            </span>
            <h2 className="mt-3 text-xl font-bold text-[var(--text-primary)]">
              Organizational Engagements
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              Available for staff training, practical workshops, AI tools, workflow automation, and custom web apps.
            </p>
            <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
              Scope and pricing are discussed privately based on your team size and goals.
            </p>
          </div>
          <div className="mt-6">
            <Button href="/contact?tab=organization" variant="secondary" className="w-full">
              Submit Team Enquiry
            </Button>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <SectionHeader
          index="05"
          label="Apply"
          title="Personal Training Enquiry"
          description="Share what you want to learn and what you hope to build so I can send your next steps."
        />
        <div className="card-surface max-w-2xl rounded-[var(--radius-card)] p-6">
          <EnquiryForm type="mentorship" submitLabel="Submit training enquiry" />
        </div>
      </section>
    </div>
  );
}
