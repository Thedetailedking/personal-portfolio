import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { SkillsDirectory } from "@/components/portfolio/skills-directory";
import { Button } from "@/components/ui/button";
import { groupSkillsByCategory } from "@/lib/skill-groups";
import { listPublicSkills } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Skills & Capabilities",
  description:
    "Full catalog of AI engineering, automation, UI/UX design, and software development skills.",
};

export default async function SkillsPage() {
  const skills = await listPublicSkills();
  const grouped = groupSkillsByCategory(skills);

  return (
    <div className="min-w-0 space-y-10">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
            CAPABILITIES / ALL SKILLS
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Skills & Technical Stack
          </h1>
          <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
            Every visible tool, framework, and capability across applied AI, product design, marketing automation, and engineering delivery.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button href="/work" variant="secondary">
            <span>View Case Studies</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Button>
          <Button href="/about" variant="secondary">
            <span>About & Journey</span>
          </Button>
        </div>
      </header>

      <SkillsDirectory groups={grouped} />
    </div>
  );
}
