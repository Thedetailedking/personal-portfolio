"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  FolderGit2,
  Home,
  Mail,
  Menu,
  User,
  Users,
  X,
} from "lucide-react";
import { OWNER_PROFILE } from "@/lib/site-profile";
import { IntroReveal } from "./intro-reveal";
import { ThemeToggle } from "./theme-toggle";

const DESKTOP_NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/work", label: "Work" },
  { href: "/insights", label: "Insights" },
  { href: "/resources", label: "Resources" },
  { href: "/mentorship", label: "Mentorship" },
  { href: "/contact", label: "Contact" },
];

const MOBILE_PRIMARY_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/work", label: "Work", icon: Briefcase },
  { href: "/insights", label: "Insights", icon: BookOpen },
  { href: "/resources", label: "Resources", icon: FolderGit2 },
];

const MOBILE_MORE_NAV = [
  { href: "/about", label: "About", description: "Background, approach & capabilities", icon: User },
  {
    href: "/mentorship",
    label: "Mentorship",
    description: "1-on-1 weekly guidance & org engagements",
    icon: Users,
  },
  {
    href: "/contact",
    label: "Contact",
    description: "General, mentorship & business enquiries",
    icon: Mail,
  },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <IntroReveal />

      {/* Persistent Top Bar (Compact on mobile, full navigation on desktop) */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6 md:h-16">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold tracking-tight text-[var(--text-primary)]"
          >
            <span
              className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]"
              aria-hidden="true"
            />
            <span>{OWNER_PROFILE.name}</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {DESKTOP_NAV.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-10 items-center rounded-[var(--radius-control)] px-3 text-sm font-medium transition-colors duration-150 ${
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                      : "text-[var(--text-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content Region */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-16 md:pt-10">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-24 md:pb-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">{OWNER_PROFILE.name}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {OWNER_PROFILE.role} · {OWNER_PROFILE.location}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {OWNER_PROFILE.socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 text-sm text-[var(--text-secondary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--accent-text)]"
              >
                <span>{social.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar (<768px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-5">
          {MOBILE_PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
            const active = isRouteActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium select-none touch-manipulation transition-colors duration-150 ${
                  active ? "text-[var(--accent-text)]" : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            aria-expanded={moreOpen}
            aria-controls="mobile-more-sheet"
            onClick={() => setMoreOpen((open) => !open)}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium select-none touch-manipulation transition-colors duration-150 ${
              moreOpen ? "text-[var(--accent-text)]" : "text-[var(--text-muted)]"
            }`}
          >
            {moreOpen ? (
              <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet for Secondary Pages */}
      {moreOpen ? (
        <div
          id="mobile-more-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="More pages"
          className="fixed inset-0 z-40 flex items-end bg-black/45 md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-full rounded-t-2xl border-t border-[var(--border-subtle)] bg-[var(--bg-popover)] px-4 pb-8 pt-4 overscroll-contain"
            style={{ paddingBottom: "calc(2rem + env(safe-area-inset-bottom))" }}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--border-strong)]" />
            <div className="flex items-center justify-between pb-3">
              <p className="font-mono text-xs text-[var(--text-muted)]">MORE PAGES</p>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMoreOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)]"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>
            <div className="space-y-2">
              {MOBILE_MORE_NAV.map(({ href, label, description, icon: Icon }) => {
                const active = isRouteActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex min-h-14 items-center gap-3 rounded-[var(--radius-control)] border px-3.5 py-3 transition-colors duration-150 ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{label}</p>
                      <p className="truncate text-xs text-[var(--text-secondary)]">{description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
