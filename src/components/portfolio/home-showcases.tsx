"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  FolderGit2,
  PlayCircle,
  Wrench,
} from "lucide-react";
import type { Project, Resource } from "@/lib/schemas/content";
import { ProjectVisualStage } from "./project-visual-stage";
import { ResourceVisualStage } from "./resource-visual-stage";

function SliderControls({
  label,
  page,
  totalPages,
  perPage,
  totalItems,
  onSelectPage,
}: {
  label: string;
  page: number;
  totalPages: number;
  perPage: number;
  totalItems: number;
  onSelectPage: (nextPage: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1.5" role="tablist" aria-label={`${label} pages`}>
        {Array.from({ length: totalPages }).map((_, idx) => {
          const active = idx === page;
          return (
            <button
              key={`${label}-page-${idx + 1}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Show ${label.toLowerCase()} group ${idx + 1} of ${totalPages}`}
              onClick={() => onSelectPage(idx)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2 touch-manipulation"
            >
              <span
                className={`h-2 rounded-full transition-colors duration-150 ${
                  active ? "w-6 bg-[var(--accent)]" : "w-2 bg-[var(--border-strong)]"
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
          {page * perPage + 1}–{Math.min((page + 1) * perPage, totalItems)} of {totalItems}
        </span>
        <button
          type="button"
          aria-label={`Previous ${label.toLowerCase()}`}
          onClick={() => onSelectPage((page - 1 + totalPages) % totalPages)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          aria-label={`Next ${label.toLowerCase()}`}
          onClick={() => onSelectPage((page + 1) % totalPages)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}

export function FeaturedProjectsShowcase({ projects }: { projects: Project[] }) {
  const [page, setPage] = useState(0);
  const perPage = 3;
  const totalPages = Math.max(1, Math.ceil(projects.length / perPage));
  const needsSlider = projects.length > perPage;
  const safePage = Math.min(page, totalPages - 1);

  const visibleProjects = useMemo(() => {
    if (!needsSlider) return projects;
    const start = safePage * perPage;
    return projects.slice(start, start + perPage);
  }, [needsSlider, projects, safePage]);

  if (projects.length === 0) return null;

  return (
    <div className="min-w-0 space-y-5">
      <div className="grid min-w-0 gap-4 md:grid-cols-3">
        {visibleProjects.map((project) => (
          <Link
            key={project.id}
            href={`/work/${project.slug}`}
            className="card-interactive group flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-5"
          >
            <div className="min-w-0">
              <ProjectVisualStage project={project} className="mb-4" />
              <p className="font-mono text-xs text-[var(--accent-text)]">{project.category}</p>
              <h3 className="mt-2 text-base font-semibold leading-snug text-[var(--text-primary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[var(--accent-text)]">
                {project.title}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">
                {project.summary}
              </p>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex flex-wrap gap-1.5">
                {project.technologies.slice(0, 2).map((tech) => (
                  <span
                    key={tech}
                    className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)]">
                <span>Case study</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-200 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-1"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {needsSlider ? (
        <SliderControls
          label="Featured projects"
          page={safePage}
          totalPages={totalPages}
          perPage={perPage}
          totalItems={projects.length}
          onSelectPage={setPage}
        />
      ) : null}
    </div>
  );
}

export function ResourcesShowcase({ resources }: { resources: Resource[] }) {
  const [page, setPage] = useState(0);
  const perPage = 3;
  const totalPages = Math.max(1, Math.ceil(resources.length / perPage));
  const needsSlider = resources.length > perPage;
  const safePage = Math.min(page, totalPages - 1);

  const visibleResources = useMemo(() => {
    if (!needsSlider) return resources;
    const start = safePage * perPage;
    return resources.slice(start, start + perPage);
  }, [needsSlider, resources, safePage]);

  if (resources.length === 0) return null;

  return (
    <div className="min-w-0 space-y-5">
      <div className="grid min-w-0 gap-4 md:grid-cols-3">
        {visibleResources.map((resource) => {
          const isLocalDownload = resource.accessUrl.startsWith("/downloads/");
          const ResourceIcon =
            resource.type === "video"
              ? PlayCircle
              : resource.type === "download"
                ? Download
                : resource.type === "tool"
                  ? Wrench
                  : FolderGit2;
          const ctaText = isLocalDownload
            ? "Download file"
            : resource.type === "video"
              ? "Watch video"
              : resource.type === "tool"
                ? "Open tool"
                : "Open resource";

          return (
            <a
              key={resource.id}
              href={resource.accessUrl}
              target={isLocalDownload ? undefined : "_blank"}
              rel={isLocalDownload ? undefined : "noopener noreferrer"}
              download={isLocalDownload ? true : undefined}
              className="card-interactive group flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-5"
            >
              <div className="min-w-0">
                <ResourceVisualStage resource={resource} className="mb-3.5" />
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[var(--accent-text)]">
                    {resource.category}
                  </span>
                  <ResourceIcon
                    className="h-4 w-4 text-[var(--text-muted)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[var(--accent-text)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-[var(--text-primary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[var(--accent-text)]">
                  {resource.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">
                  {resource.description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 border-t border-[var(--border-subtle)] pt-3 text-xs font-medium text-[var(--accent-text)]">
                <span>{ctaText}</span>
                {isLocalDownload ? (
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-200 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
              </span>
            </a>
          );
        })}
      </div>

      {needsSlider ? (
        <SliderControls
          label="Free resources"
          page={safePage}
          totalPages={totalPages}
          perPage={perPage}
          totalItems={resources.length}
          onSelectPage={setPage}
        />
      ) : null}
    </div>
  );
}
