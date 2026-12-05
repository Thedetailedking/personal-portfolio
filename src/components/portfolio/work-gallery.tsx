"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { Project } from "@/lib/schemas/content";

export function WorkGallery({ projects }: { projects: Project[] }) {
  const [selectedCategory, setSelectedCategory] = useState("all");

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const project of projects) {
      counts.set(project.category, (counts.get(project.category) ?? 0) + 1);
    }
    return [
      { value: "all", label: "All", count: projects.length },
      ...Array.from(counts.entries()).map(([category, count]) => ({
        value: category,
        label: category,
        count,
      })),
    ];
  }, [projects]);

  const filtered = useMemo(() => {
    if (selectedCategory === "all") return projects;
    return projects.filter((project) => project.category === selectedCategory);
  }, [projects, selectedCategory]);

  return (
    <div className="min-w-0 space-y-6">
      <SegmentedTabs
        options={categories}
        selected={selectedCategory}
        onSelect={setSelectedCategory}
        ariaLabel="Filter projects by category"
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No projects in this category yet"
          description="Try another category or view all published case studies."
          action={
            <Button variant="secondary" onClick={() => setSelectedCategory("all")}>
              Show all projects
            </Button>
          }
        />
      ) : (
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          {filtered.map((project) => (
            <article
              key={project.id}
              className="card-interactive group flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-6"
            >
              <div className="min-w-0">
                {project.coverImage ? (
                  <div className="relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                    <Image
                      src={project.coverImage}
                      alt={project.title}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.02]"
                    />
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[var(--accent-text)]">
                    {project.category}
                  </span>
                  {project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 px-1 font-mono text-xs text-[var(--text-muted)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--accent-text)]"
                    >
                      <span>Live</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </a>
                  ) : null}
                </div>

                <h2 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
                  <Link href={`/work/${project.slug}`}>{project.title}</Link>
                </h2>
                <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                  {project.summary}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-xs text-[var(--text-secondary)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
                <Link
                  href={`/work/${project.slug}`}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-text)]"
                >
                  <span>Read full case study</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-1"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
