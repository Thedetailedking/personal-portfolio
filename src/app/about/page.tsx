import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import type { Skill } from "@/lib/schemas/content";
import { listPublicSkills } from "@/server/content/content-service";
import { OWNER_PROFILE } from "@/server/content/seed-data";

export const metadata: Metadata = {
  title: "About",
  description:
    "Background, problem-solving approach, and capabilities of Augustine Ezekiel — AI Engineer & Product Developer.",
};

const CATEGORY_LABELS: Record<Skill["category"], string> = {
  ai_engineering: "AI Engineering",
  ai_automation: "AI Automation",
  product_development: "Product Development",
  workflow_automation: "Workflow Automation",
};

export default async function AboutPage() {
  const skills = await listPublicSkills();
  const grouped = Object.entries(CATEGORY_LABELS).map(([key, label]) => ({
    key,
    label,
    items: skills.filter((item) => item.category === key),
  }));

  return (
    <div className="space-y-14">
      <section className="grid items-start gap-8 md:grid-cols-[1.2fr_0.8fr] md:gap-12">
        <div>
          <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
            01 / ABOUT
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Engineering AI systems that teams actually rely on
          </h1>
          <div className="mt-5 space-y-4 text-base leading-7 text-[var(--text-secondary)]">
            {OWNER_PROFILE.aboutStory.map((paragraph) => (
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

        <div className="space-y-4">
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-control)] bg-[var(--bg-subtle)]">
              <Image
                src={OWNER_PROFILE.portraitPath}
                alt={`Portrait of ${OWNER_PROFILE.name}`}
                fill
                sizes="(max-width: 768px) 100vw, 360px"
                className="object-cover object-top"
              />
            </div>
          </div>

          <dl className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {OWNER_PROFILE.highlights.map((item) => (
              <div key={item.label} className="p-4">
                <dt className="font-mono text-xs text-[var(--accent-text)]">{item.label}</dt>
                <dd className="mt-1 text-sm leading-6 text-[var(--text-primary)]">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="space-y-6">
        <SectionHeader
          index="02"
          label="Capabilities"
          title="Skills & Areas of Expertise"
          description="Grouped by how I contribute to engineering teams and business workflows."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {grouped.map((group) => (
            <div
              key={group.key}
              className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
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
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
