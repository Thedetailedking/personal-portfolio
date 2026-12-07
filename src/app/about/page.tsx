import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, GraduationCap } from "lucide-react";
import { CareerJourneyShowcase } from "@/components/portfolio/career-journey";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import { groupSkillsByCategory, summarizeSkillGroups } from "@/lib/skill-groups";
import { getPublicSiteProfile, listPublicSkills } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description:
    "Background, product approach, and capabilities of Augustine Ezekiel, AI Engineer and Product Developer.",
};

export default async function AboutPage() {
  const [profile, skills] = await Promise.all([getPublicSiteProfile(), listPublicSkills()]);
  const grouped = summarizeSkillGroups(groupSkillsByCategory(skills), 8);
  const journeyStages = profile.careerJourney ?? [];
  const experienceItems = profile.experienceEntries ?? [];
  const educationItems = profile.educationEntries ?? [];

  return (
    <div className="min-w-0 space-y-14">
      <section className="grid min-w-0 items-start gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:gap-12">
        <div className="min-w-0">
          <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
            01 / ABOUT
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Building AI products that solve real problems and feel great to use
          </h1>
          <div className="mt-5 space-y-4 text-base leading-7 text-[var(--text-secondary)]">
            {profile.aboutStory.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="/work">
              <span>View Case Studies</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
            <Button href="/contact" variant="secondary">
              <span>Get in Touch</span>
            </Button>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="card-surface overflow-hidden rounded-[var(--radius-card)] p-2">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-control)] bg-[var(--bg-subtle)]">
              <Image
                src={profile.portraitPath}
                alt={`Portrait of ${profile.name}`}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 360px"
                className="object-cover object-top"
              />
            </div>
          </div>

          <dl className="card-surface divide-y divide-[var(--border-subtle)] rounded-[var(--radius-card)]">
            {profile.highlights.map((item) => (
              <div key={item.label} className="p-4">
                <dt className="font-mono text-xs text-[var(--accent-text)]">{item.label}</dt>
                <dd className="mt-1 text-sm leading-6 text-[var(--text-primary)]">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {journeyStages.length > 0 ? (
        <section className="space-y-6">
          <SectionHeader
            index="02"
            label="Progression"
            title="How My Craft Evolved"
            description="From HTML and CSS in 2020 through UI/UX design, marketing, workflow automation, and complete AI products."
          />
          <CareerJourneyShowcase stages={journeyStages} />
        </section>
      ) : null}

      {experienceItems.length > 0 || educationItems.length > 0 ? (
        <section className="space-y-6">
          <SectionHeader
            index="03"
            label="Background"
            title="Experience & Education"
            description="How my work grew from web design and marketing into building complete AI products and training others."
          />
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <div className="card-surface min-w-0 space-y-4 rounded-[var(--radius-card)] p-5">
              <div className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-wider text-[var(--accent-text)]">
                <Briefcase className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Experience</span>
              </div>
              <div className="space-y-4">
                {experienceItems.map((exp, idx) => (
                  <div
                    key={`${exp.role}-${idx}`}
                    className="border-t border-[var(--border-subtle)] pt-3 first:border-t-0 first:pt-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{exp.role}</h3>
                      <span className="font-mono text-xs text-[var(--text-muted)]">{exp.period}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-[var(--accent-text)]">
                      {exp.organization}
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
                      {exp.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-surface min-w-0 space-y-4 rounded-[var(--radius-card)] p-5">
              <div className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-wider text-[var(--accent-text)]">
                <GraduationCap className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Education & Credentials</span>
              </div>
              <div className="space-y-4">
                {educationItems.map((edu, idx) => (
                  <div
                    key={`${edu.credential}-${idx}`}
                    className="border-t border-[var(--border-subtle)] pt-3 first:border-t-0 first:pt-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {edu.credential}
                      </h3>
                      <span className="font-mono text-xs text-[var(--text-muted)]">{edu.period}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-[var(--accent-text)]">
                      {edu.institution}
                    </p>
                    {edu.details ? (
                      <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
                        {edu.details}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="space-y-6">
        <SectionHeader
          index="04"
          label="Capabilities"
          title="Skills & Areas of Expertise"
          description="Grouped by how I contribute to engineering teams and business workflows."
          action={
            <Button href="/skills" variant="secondary">
              <span>All Skills ({skills.length})</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          }
        />
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {grouped.map((group) => (
            <div
              key={group.key}
              className="card-surface min-w-0 rounded-[var(--radius-card)] p-5"
            >
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{group.label}</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {group.items.map((skill) => (
                  <li
                    key={skill.id}
                    className="rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {skill.name}
                  </li>
                ))}
                {group.overflowCount > 0 ? (
                  <li>
                    <Link
                      href="/skills"
                      className="inline-flex min-h-11 items-center rounded-[var(--radius-chip)] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 font-mono text-xs font-medium text-[var(--accent-text)] [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                    >
                      +{group.overflowCount} more
                    </Link>
                  </li>
                ) : null}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
