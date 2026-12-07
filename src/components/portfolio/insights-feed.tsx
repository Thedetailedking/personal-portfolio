"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, FileText, Play, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { estimateReadingTimeMinutes } from "@/lib/ai-cv";
import type { Insight } from "@/lib/schemas/content";

const TYPE_META = {
  article: { label: "Article", icon: BookOpen },
  short_post: { label: "Short post", icon: FileText },
  video: { label: "External video", icon: PlayCircle },
} as const;

export function InsightsFeed({ insights }: { insights: Insight[] }) {
  const [selectedType, setSelectedType] = useState("all");

  const filterOptions = useMemo(
    () => [
      { value: "all", label: "All", count: insights.length },
      {
        value: "article",
        label: "Articles",
        count: insights.filter((i) => i.type === "article").length,
      },
      {
        value: "short_post",
        label: "Short Posts",
        count: insights.filter((i) => i.type === "short_post").length,
      },
      {
        value: "video",
        label: "Videos",
        count: insights.filter((i) => i.type === "video").length,
      },
    ],
    [insights],
  );

  const filtered = useMemo(() => {
    if (selectedType === "all") return insights;
    return insights.filter((item) => item.type === selectedType);
  }, [insights, selectedType]);

  return (
    <div className="min-w-0 space-y-6">
      <SegmentedTabs
        options={filterOptions}
        selected={selectedType}
        onSelect={setSelectedType}
        ariaLabel="Filter insights by format"
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No insights in this format yet"
          description="Switch back to All to browse every published article, short post, and video."
          action={
            <Button variant="secondary" onClick={() => setSelectedType("all")}>
              Show all insights
            </Button>
          }
        />
      ) : (
        <div className="card-surface divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[var(--radius-card)]">
          {filtered.map((item) => {
            const meta = TYPE_META[item.type];
            const Icon = meta.icon;
            const isVideo = item.type === "video" && item.externalUrl;

            const content = (
              <div className="flex flex-col gap-3.5 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div
                  className={`flex min-w-0 flex-1 gap-3.5 ${
                    isVideo ? "flex-col sm:flex-row sm:items-center" : "flex-row items-start sm:items-center"
                  }`}
                >
                  {item.thumbnailUrl ? (
                    isVideo ? (
                      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] sm:w-40">
                        <Image
                          src={item.thumbnailUrl}
                          alt={item.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20"
                        >
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-black/65 text-white">
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" strokeWidth={1.75} />
                          </span>
                        </span>
                      </div>
                    ) : (
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] sm:h-24 sm:w-24">
                        <Image
                          src={item.thumbnailUrl}
                          alt={item.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    )
                  ) : null}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--accent-text)]">
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>{meta.label}</span>
                      {item.platform ? <span>· {item.platform}</span> : null}
                      {item.type !== "video" ? (
                        <span className="text-[var(--text-muted)]">
                          · {estimateReadingTimeMinutes(item.body)} min read
                        </span>
                      ) : null}
                      {item.publishedAt ? (
                        <span className="text-[var(--text-muted)] tabular-nums">
                          · {new Date(item.publishedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-1.5 text-lg font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
                      {item.summary}
                    </p>
                    {item.tags.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[var(--accent-text)]">
                  <span>{isVideo ? "Open video" : "Read"}</span>
                  {isVideo ? (
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform duration-200 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-1"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                </span>
              </div>
            );

            return isVideo ? (
              <a
                key={item.id}
                href={item.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group block transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)]"
              >
                {content}
              </a>
            ) : (
              <Link
                key={item.id}
                href={`/insights/${item.slug}`}
                className="group block transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)]"
              >
                {content}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
