"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { AnalyticsEvent } from "@/lib/schemas/studio";

const VISITOR_STORAGE_KEY = "ae_visitor_id";
const SESSION_STORAGE_KEY = "ae_analytics_session";

function getOrCreateVisitorKey(): string {
  if (typeof window === "undefined") return "server-visitor";
  const generateId = () =>
    typeof window.crypto?.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `vis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  try {
    // Persist across tabs and reloads in the same browser so tabs do not inflate Unique Visitors.
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = generateId();
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    try {
      const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (existing && existing.length >= 6) return existing;
      const generated = generateId();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
      return generated;
    } catch {
      return `vis-${Date.now()}`;
    }
  }
}

export function trackPortfolioEvent(payload: {
  eventType: AnalyticsEvent["eventType"];
  path: string;
  entitySlug?: string;
  entityTitle?: string;
}) {
  if (typeof window === "undefined") return;
  const sessionKey = getOrCreateVisitorKey();
  const body = JSON.stringify({
    ...payload,
    sessionKey,
  });

  if (typeof navigator.sendBeacon === "function") {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon("/api/analytics/track", blob)) {
      return;
    }
  }

  void fetch("/api/analytics/track", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

export function AnalyticsTracker({
  eventType = "page_view",
  entitySlug,
  entityTitle,
}: {
  eventType?: AnalyticsEvent["eventType"];
  entitySlug?: string;
  entityTitle?: string;
}) {
  const pathname = usePathname();
  const lastSentRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) {
      return;
    }
    const key = `${eventType}:${pathname}:${entitySlug ?? ""}`;
    if (lastSentRef.current === key) return;
    lastSentRef.current = key;

    trackPortfolioEvent({
      eventType,
      path: pathname,
      entitySlug,
      entityTitle,
    });
  }, [pathname, eventType, entitySlug, entityTitle]);

  return null;
}
