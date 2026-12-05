import type { Metadata } from "next";
import { SearchExperience } from "@/components/portfolio/search-dialog";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search across projects, case studies, insights, external videos, and free resources by Augustine Ezekiel.",
};

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          06 / SEARCH
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Search Portfolio
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
          Find published case studies, articles, short posts, videos, and free engineering tools.
        </p>
      </header>

      <SearchExperience initialQuery={q ?? ""} autoFocus />
    </div>
  );
}
