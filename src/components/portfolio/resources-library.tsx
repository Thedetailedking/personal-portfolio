"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { ArrowUpRight, Download, FolderGit2, PlayCircle, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { trackPortfolioEvent } from "@/components/portfolio/analytics-tracker";
import type { Resource } from "@/lib/schemas/content";

const RESOURCE_META = {
  repository: { label: "Repository", icon: FolderGit2 },
  video: { label: "Video", icon: PlayCircle },
  download: { label: "Download", icon: Download },
  tool: { label: "Tool", icon: Wrench },
} as const;

export function ResourcesLibrary({ resources }: { resources: Resource[] }) {
  const [selectedType, setSelectedType] = useState("all");

  const options = useMemo(
    () => [
      { value: "all", label: "All", count: resources.length },
      {
        value: "repository",
        label: "Code & Repos",
        count: resources.filter((r) => r.type === "repository").length,
      },
      {
        value: "video",
        label: "Videos",
        count: resources.filter((r) => r.type === "video").length,
      },
      {
        value: "download",
        label: "Downloads",
        count: resources.filter((r) => r.type === "download").length,
      },
      {
        value: "tool",
        label: "Tools",
        count: resources.filter((r) => r.type === "tool").length,
      },
    ],
    [resources],
  );

  const filtered = useMemo(() => {
    if (selectedType === "all") return resources;
    return resources.filter((resource) => resource.type === selectedType);
  }, [resources, selectedType]);

  return (
    <div className="min-w-0 space-y-6">
      <SegmentedTabs
        options={options}
        selected={selectedType}
        onSelect={setSelectedType}
        ariaLabel="Filter resources by type"
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No resources of this type yet"
          description="Try another filter or browse all free published resources."
          action={
            <Button variant="secondary" onClick={() => setSelectedType("all")}>
              Show all resources
            </Button>
          }
        />
      ) : (
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          {filtered.map((resource) => {
            const meta = RESOURCE_META[resource.type];
            const Icon = meta.icon;

            return (
              <article
                key={resource.id}
                className="card-interactive group flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-6"
              >
                <div className="min-w-0">
                  {resource.previewImage ? (
                    <div className="relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                      <Image
                        src={resource.previewImage}
                        alt={resource.title}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)]">
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>{meta.label}</span>
                    </span>
                    <span className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                      {resource.category}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-semibold text-[var(--text-primary)]">
                    {resource.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                    {resource.description}
                  </p>
                  {resource.instructions ? (
                    <p className="mt-3 rounded-[var(--radius-control)] bg-[var(--bg-subtle)] px-3 py-2 text-xs leading-5 text-[var(--text-secondary)]">
                      {resource.instructions}
                    </p>
                  ) : null}
                </div>

                <div className="mt-5 pt-2">
                  {(() => {
                    const isLocalDownload = resource.accessUrl.startsWith("/downloads/");
                    const ctaLabel = isLocalDownload
                      ? "Download File"
                      : resource.type === "video"
                        ? "Watch Video"
                        : resource.type === "repository"
                          ? "View Repository"
                          : resource.type === "tool"
                            ? "Open Tool"
                            : "Access Resource";

                    return (
                      <Button
                        href={resource.accessUrl}
                        external={!isLocalDownload}
                        download={isLocalDownload}
                        variant="secondary"
                        className="w-full sm:w-auto"
                        onClick={() =>
                          trackPortfolioEvent({
                            eventType: "resource_click",
                            path: "/resources",
                            entitySlug: resource.id,
                            entityTitle: resource.title,
                          })
                        }
                      >
                        <span>{ctaLabel}</span>
                        {isLocalDownload ? (
                          <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        )}
                      </Button>
                    );
                  })()}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
