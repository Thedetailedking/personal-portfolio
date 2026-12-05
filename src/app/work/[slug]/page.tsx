import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { AnalyticsTracker } from "@/components/portfolio/analytics-tracker";
import { Button } from "@/components/ui/button";
import { HttpError } from "@/lib/http-error";
import { getPublicProjectBySlug } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const project = await getPublicProjectBySlug(slug);
    return {
      title: project.seoTitle ?? project.title,
      description: project.seoDescription ?? project.summary,
      openGraph: {
        type: "article",
        title: project.seoTitle ?? project.title,
        description: project.seoDescription ?? project.summary,
      },
    };
  } catch {
    return { title: "Project Not Found" };
  }
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params;

  let project;
  try {
    project = await getPublicProjectBySlug(slug);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  const sections = [
    { index: "01", title: "Problem Addressed", body: project.problem },
    { index: "02", title: "Approach Taken", body: project.approach },
    { index: "03", title: "Implementation", body: project.implementation },
    { index: "04", title: "Results & Outcomes", body: project.results },
  ];

  return (
    <article className="mx-auto max-w-3xl space-y-10">
      <AnalyticsTracker
        eventType="project_view"
        entitySlug={project.slug}
        entityTitle={project.title}
      />
      <div>
        <Link
          href="/work"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--accent-text)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to Work</span>
        </Link>

        <p className="mt-4 font-mono text-xs font-medium text-[var(--accent-text)]">
          {project.category}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {project.title}
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">{project.summary}</p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {project.technologies.map((tech) => (
            <span
              key={tech}
              className="rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]"
            >
              {tech}
            </span>
          ))}
        </div>

        {project.liveUrl ? (
          <div className="mt-6">
            <Button href={project.liveUrl} external>
              <span>Visit Live Project</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>
        ) : null}

        {project.coverImage ? (
          <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
            <Image
              src={project.coverImage}
              alt={project.title}
              fill
              unoptimized
              className="object-cover"
            />
          </div>
        ) : null}
      </div>

      <div className="space-y-6">
        {sections.map((section) => (
          <section
            key={section.index}
            className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <p className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
              {section.index} / CASE STUDY
            </p>
            <h2 className="mt-1.5 text-xl font-semibold text-[var(--text-primary)]">
              {section.title}
            </h2>
            <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">{section.body}</p>
          </section>
        ))}
      </div>

      {project.screenshots.length > 0 ? (
        <section className="space-y-4">
          <p className="font-mono text-xs text-[var(--accent-text)]">05 / PRODUCT SCREENS</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {project.screenshots.map((shotUrl, idx) => (
              <div
                key={`${shotUrl}-${idx}`}
                className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
              >
                <Image
                  src={shotUrl}
                  alt={`${project.title} screenshot ${idx + 1}`}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Interested in a similar system for your team?
        </h2>
        <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
          Reach out to discuss your requirements, architecture, and timeline.
        </p>
        <div className="mt-4">
          <Button href="/contact?tab=organization">Discuss an Engagement</Button>
        </div>
      </div>
    </article>
  );
}
