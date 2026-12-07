"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import type { Testimonial } from "@/lib/schemas/content";

export function TestimonialsShowcase({
  testimonials,
}: {
  testimonials: Testimonial[];
}) {
  const [page, setPage] = useState(0);
  const perPage = 3;
  const totalPages = Math.max(1, Math.ceil(testimonials.length / perPage));
  const needsSlider = testimonials.length > perPage;

  const visibleItems = useMemo(() => {
    if (!needsSlider) return testimonials;
    const safePage = Math.min(page, totalPages - 1);
    const start = safePage * perPage;
    return testimonials.slice(start, start + perPage);
  }, [needsSlider, page, totalPages, testimonials]);

  if (testimonials.length === 0) {
    return null;
  }

  const safePage = Math.min(page, totalPages - 1);

  return (
    <div className="min-w-0 space-y-5">
      <div className="grid min-w-0 gap-4 md:grid-cols-3">
        {visibleItems.map((item) => (
          <figure
            key={item.id}
            className="card-surface flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-5 transition-transform duration-200 ease-[var(--ease-out-expo)]"
          >
            <div className="min-w-0">
              <Quote
                className="h-5 w-5 text-[var(--accent-text)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <blockquote className="mt-3 break-words text-sm leading-6 text-[var(--text-secondary)]">
                “{item.quote}”
              </blockquote>
            </div>
            <figcaption className="mt-5 flex min-w-0 items-center gap-3 border-t border-[var(--border-subtle)] pt-3">
              {item.avatarUrl ? (
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                  <Image
                    src={item.avatarUrl}
                    alt={item.authorName}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ) : null}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {item.authorName}
                </p>
                <p className="truncate text-xs text-[var(--text-muted)]">
                  {item.role} · {item.organization}
                </p>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>

      {needsSlider ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Testimonial pages">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const active = idx === safePage;
              return (
                <button
                  key={`testimonial-page-${idx + 1}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show testimonials group ${idx + 1} of ${totalPages}`}
                  onClick={() => setPage(idx)}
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
              {safePage * perPage + 1}–{Math.min((safePage + 1) * perPage, testimonials.length)} of{" "}
              {testimonials.length}
            </span>
            <button
              type="button"
              aria-label="Previous testimonials"
              onClick={() => setPage((prev) => (prev - 1 + totalPages) % totalPages)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              aria-label="Next testimonials"
              onClick={() => setPage((prev) => (prev + 1) % totalPages)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
