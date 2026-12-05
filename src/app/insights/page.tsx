import type { Metadata } from "next";
import { InsightsFeed } from "@/components/portfolio/insights-feed";
import { listPublicInsights } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Insights",
  description: "Articles, short engineering notes, and external videos by Augustine Ezekiel.",
};

export default async function InsightsPage() {
  const insights = await listPublicInsights();

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          02 / INSIGHTS
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Articles, Short Posts & Videos
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
          Practical notes on applied AI architecture, evaluation harnesses, and shipping reliable
          software. External videos open directly on their host platform.
        </p>
      </header>

      <InsightsFeed insights={insights} />
    </div>
  );
}
