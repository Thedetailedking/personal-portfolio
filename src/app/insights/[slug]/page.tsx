import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { AnalyticsTracker } from "@/components/portfolio/analytics-tracker";
import { Button } from "@/components/ui/button";
import { estimateReadingTimeMinutes } from "@/lib/ai-cv";
import { HttpError } from "@/lib/http-error";
import { getPublicInsightBySlug } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

interface InsightPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: InsightPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const insight = await getPublicInsightBySlug(slug);
    return {
      title: insight.title,
      description: insight.summary,
      openGraph: {
        type: "article",
        title: insight.title,
        description: insight.summary,
      },
    };
  } catch {
    return { title: "Insight Not Found" };
  }
}

export default async function InsightDetailPage({ params }: InsightPageProps) {
  const { slug } = await params;

  let insight;
  try {
    insight = await getPublicInsightBySlug(slug);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  const paragraphs = (insight.body ?? "").split(/\n\n+/).filter(Boolean);

  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <AnalyticsTracker
        eventType="insight_view"
        entitySlug={insight.slug}
        entityTitle={insight.title}
      />
      <div>
        <Link
          href="/insights"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--accent-text)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to Insights</span>
        </Link>

        <p className="mt-4 font-mono text-xs text-[var(--accent-text)]">
          {insight.type === "article"
            ? "ARTICLE"
            : insight.type === "short_post"
              ? "SHORT POST"
              : "EXTERNAL VIDEO"}
          {insight.type !== "video" ? (
            <span> · {estimateReadingTimeMinutes(insight.body)} min read</span>
          ) : null}
          {insight.publishedAt
            ? ` · ${new Date(insight.publishedAt).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}`
            : ""}
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {insight.title}
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">{insight.summary}</p>

        {insight.thumbnailUrl ? (
          <div className="relative mt-6 aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
            <Image
              src={insight.thumbnailUrl}
              alt={insight.title}
              fill
              unoptimized
              className="object-cover"
            />
          </div>
        ) : null}
      </div>

      {insight.type === "video" && insight.externalUrl ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <p className="text-sm leading-6 text-[var(--text-secondary)]">
            This video is hosted on {insight.platform ?? "an external platform"}.
          </p>
          <div className="mt-4">
            <Button href={insight.externalUrl} external>
              <span>Watch on {insight.platform ?? "External Platform"}</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 border-t border-[var(--border-subtle)] pt-6 text-base leading-8 text-[var(--text-primary)]">
          {paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      )}
    </article>
  );
}
