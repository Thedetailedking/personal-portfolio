import type { Metadata } from "next";
import { WorkGallery } from "@/components/portfolio/work-gallery";
import { listPublicProjects } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Work",
  description: "Selected AI engineering, automation, and product case studies by Augustine Ezekiel.",
};

export default async function WorkPage() {
  const projects = await listPublicProjects();

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          01 / WORK
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Projects & Case Studies
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
          Each case study breaks down the real problem, architectural approach, implementation, and
          measurable outcomes—including internal business systems without public live links.
        </p>
      </header>

      <WorkGallery projects={projects} />
    </div>
  );
}
