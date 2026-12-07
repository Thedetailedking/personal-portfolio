"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { SearchResponse, SearchResultItem } from "@/lib/schemas/phase4";

export function SearchExperience({
  initialQuery = "",
  autoFocus = false,
  onNavigate,
}: {
  initialQuery?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function clearQuery() {
    setQuery("");
    setResults([]);
    setLoading(false);
    setErrorMessage(null);
    inputRef.current?.focus();
  }

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setErrorMessage(null);
      fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then(async (res) => {
          if (!res.ok) {
            const body = (await res.json().catch(() => null)) as {
              error?: { message?: string };
            } | null;
            throw new Error(body?.error?.message ?? "Search request failed");
          }
          const payload = (await res.json()) as SearchResponse;
          setResults(payload.results);
        })
        .catch((error) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setErrorMessage(error instanceof Error ? error.message : "Could not complete search");
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const trimmed = query.trim();

  return (
    <div className="space-y-4">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--text-muted)]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          role="searchbox"
          aria-label="Search projects, insights, and resources"
          value={query}
          onChange={(event) => {
            const nextQuery = event.target.value;
            setQuery(nextQuery);
            if (nextQuery.trim().length < 2) {
              setResults([]);
              setLoading(false);
              setErrorMessage(null);
            }
          }}
          placeholder="Search projects, articles, videos, or free tools..."
          className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2.5 pl-10 pr-12 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        />
        {query.length > 0 ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={clearQuery}
            className="absolute right-1 inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] text-[var(--text-muted)] transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        ) : null}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-[var(--status-danger)]/40 bg-[var(--bg-subtle)] px-4 py-3 text-sm text-[var(--status-danger)]"
        >
          {errorMessage}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2.5" aria-busy="true">
          {["search-skel-1", "search-skel-2", "search-skel-3"].map((skelId) => (
            <div
              key={skelId}
              className="h-20 animate-pulse rounded-[var(--radius-card)] bg-[var(--bg-subtle)]"
            />
          ))}
        </div>
      ) : trimmed.length < 2 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Type at least 2 characters to search across case studies, insights, and free resources.
        </p>
      ) : results.length === 0 ? (
        <EmptyState
          title="No matching results"
          description={`Nothing matched "${trimmed}". Try a broader term like AI, RAG, or automation.`}
          action={
            <Button variant="secondary" onClick={clearQuery}>
              Clear search
            </Button>
          }
        />
      ) : (
        <ul className="space-y-2.5">
          {results.map((item) => {
            const content = (
              <div className="card-surface card-interactive flex items-center justify-between gap-4 rounded-[var(--radius-card)] p-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs text-[var(--accent-text)]">
                      {item.typeLabel}
                    </span>
                    {item.meta ? (
                      <span className="font-mono text-xs text-[var(--text-muted)]">{item.meta}</span>
                    ) : null}
                  </div>
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                    {item.title}
                  </p>
                  <p className="line-clamp-2 text-xs leading-5 text-[var(--text-secondary)] sm:text-sm">
                    {item.summary}
                  </p>
                </div>
                {item.external ? (
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-[var(--accent-text)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                ) : (
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[var(--accent-text)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
              </div>
            );

            return (
              <li key={`${item.type}-${item.id}`}>
                {item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onNavigate}
                    className="block min-h-11"
                  >
                    {content}
                  </a>
                ) : (
                  <Link href={item.href} onClick={onNavigate} className="block min-h-11">
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function SearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global portfolio search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-12 sm:pt-20"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="popover-enter max-h-[82dvh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-popover)] p-5 shadow-[var(--shadow-card-hover)] overscroll-contain sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
            SEARCH PORTFOLIO
          </p>
          <button
            type="button"
            aria-label="Close search"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <SearchExperience autoFocus onNavigate={onClose} />
      </div>
    </div>
  );
}
