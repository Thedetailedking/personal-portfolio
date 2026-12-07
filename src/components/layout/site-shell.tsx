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
  Search,
  User,
  Users,
  X,
} from "lucide-react";
import type { SiteProfile } from "@/lib/schemas/admin";
import { isStudioOrAdminPath } from "@/lib/intro-gate";
import { OWNER_PROFILE } from "@/lib/site-profile";
import { NewsletterSignup } from "@/components/portfolio/newsletter-signup";
import { AnalyticsTracker } from "@/components/portfolio/analytics-tracker";
import { SearchDialog } from "@/components/portfolio/search-dialog";
import { IntroReveal } from "./intro-reveal";
import { ThemeToggle } from "./theme-toggle";

const DESKTOP_NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/work", label: "Work" },
  { href: "/insights", label: "Insights" },
  { href: "/resources", label: "Resources" },
  { href: "/training", label: "Training" },
  { href: "/contact", label: "Contact" },
];

const MOBILE_PRIMARY_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/work", label: "Work", icon: Briefcase },
  { href: "/insights", label: "Insights", icon: BookOpen },
  { href: "/resources", label: "Resources", icon: FolderGit2 },
];

const MOBILE_MORE_NAV = [
  { href: "/about", label: "About", description: "Story, journey, experience & education", icon: User },
  { href: "/skills", label: "Skills", description: "All grouped capabilities & tools", icon: Briefcase },
  {
    href: "/training",
    label: "Training",
    description: "Result-based 1-on-1 training & org engagements",
    icon: Users,
  },
  {
    href: "/contact",
    label: "Contact",
    description: "General, 1-on-1 training & business enquiries",
    icon: Mail,
  },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteShell({
  children,
  profile,
}: {
  children: ReactNode;
  profile?: SiteProfile;
}) {
  const activeProfile = profile ?? OWNER_PROFILE;
  const pathname = usePathname();
  const isStudioOrAdminRoute = isStudioOrAdminPath(pathname);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (isStudioOrAdminRoute && typeof document !== "undefined") {
      delete document.documentElement.dataset.introPending;
    }
  }, [isStudioOrAdminRoute]);

  useEffect(() => {
    if (isStudioOrAdminRoute) return;
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [isStudioOrAdminRoute]);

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

  if (isStudioOrAdminRoute) {
    return (
      <div className="min-h-[100dvh] w-full max-w-full overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] w-full max-w-full flex-col overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <IntroReveal />
      <AnalyticsTracker />

      <div id="site-shell-content" className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        {/* Refined Sticky Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/88 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 md:h-[72px]">
            <Link
              href="/"
              className="group inline-flex min-h-11 min-w-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-[var(--text-primary)]"
            >
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-foreground)] transition-transform duration-200 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
                aria-hidden="true"
              >
                AE
              </span>
              <span className="truncate font-[var(--font-display)] text-[15px] font-bold tracking-tight">
                {activeProfile.name}
              </span>
            </Link>

            {/* Centered Quiet Pill Navigation Rail on Desktop */}
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-[var(--shadow-card)] md:flex"
            >
              {DESKTOP_NAV.map((item) => {
                const active = isRouteActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-9 items-center rounded-full px-3.5 text-[13px] font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.97] ${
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
              <button
                type="button"
                aria-label="Search portfolio"
                onClick={() => setSearchOpen(true)}
                className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-secondary)] shadow-[var(--shadow-card)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]"
              >
                <Search className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">Search</span>
              </button>
              <ThemeToggle />
            </div>
          </div>
        </header>

        {/* Main Content Region with Fluid Route Entrance */}
        <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-16 md:pt-10">
          <div key={pathname} className="page-enter min-w-0">
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-24 md:pb-10">
          <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
            {!pathname.startsWith("/dashboard") && !pathname.startsWith("/admin") ? (
              <NewsletterSignup />
            ) : null}
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {activeProfile.name}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {activeProfile.role} · {activeProfile.location}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {activeProfile.socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex min-h-11 items-center gap-1 text-sm text-[var(--text-secondary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--accent-text)]"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Modern Floating Mobile Bottom Dock (<768px) */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-3 md:hidden"
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      >
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 p-1.5 shadow-[var(--shadow-card-hover)] backdrop-blur-lg"
        >
          {MOBILE_PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
            const active = isRouteActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium select-none touch-manipulation transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.95] ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            aria-expanded={moreOpen}
            aria-controls="mobile-more-sheet"
            onClick={() => setMoreOpen((open) => !open)}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium select-none touch-manipulation transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.95] ${
              moreOpen
                ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            {moreOpen ? (
              <X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>More</span>
          </button>
        </nav>
      </div>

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
            className="sheet-enter max-h-[60dvh] w-full overflow-y-auto rounded-t-2xl border-t border-[var(--border-subtle)] bg-[var(--bg-popover)] px-4 pb-8 pt-4 overscroll-contain"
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
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setSearchOpen(true);
                }}
                className="flex min-h-14 w-full items-center gap-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 text-left text-[var(--text-primary)]"
              >
                <Search className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Search</p>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    Search projects, insights & resources
                  </p>
                </div>
              </button>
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

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
