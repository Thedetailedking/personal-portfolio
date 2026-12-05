import type { Metadata } from "next";
import { ResourcesLibrary } from "@/components/portfolio/resources-library";
import { listPublicResources } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Resources",
  description: "Free AI engineering starter kits, videos, and downloadable checklists by Augustine Ezekiel.",
};

export default async function ResourcesPage() {
  const resources = await listPublicResources();

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          03 / RESOURCES
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Free Resources & Tools
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
          Repositories, walkthroughs, and checklists you can use immediately—no email wall or
          mandatory newsletter signup required.
        </p>
      </header>

      <ResourcesLibrary resources={resources} />
    </div>
  );
}
