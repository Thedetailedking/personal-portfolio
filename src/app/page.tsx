import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  FolderGit2,
  PlayCircle,
  Quote,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import type { Skill } from "@/lib/schemas/content";
import {
  getPublicSiteProfile,
  listPublicInsights,
  listPublicProjects,
  listPublicResources,
  listPublicSkills,
  listPublicTestimonials,
} from "@/server/content/content-service";

export const dynamic = "force-dynamic";

const SKILL_CATEGORY_LABELS: Record<Skill["category"], string> = {
  ai_engineering: "AI Engineering",
  ai_automation: "AI Automation",
  product_development: "Product Development",
  workflow_automation: "Workflow Automation",
};

const INSIGHT_TYPE_LABELS = {
  article: "Article",
  short_post: "Short post",
  video: "External video",
} as const;

export default async function HomePage() {
  const [profile, projects, skills, insights, resources, testimonials] = await Promise.all([
    getPublicSiteProfile(),
    listPublicProjects({ featuredOnly: true }),
    listPublicSkills(),
    listPublicInsights(),
    listPublicResources(),
    listPublicTestimonials(),
  ]);

  const groupedSkills = Object.entries(SKILL_CATEGORY_LABELS).map(([key, label]) => ({
    key,
    label,
    items: skills.filter((skill) => skill.category === key),
  }));

  return (
    <div className="space-y-16 md:space-y-20">
      {/* 1. Hero / Professional Introduction */}
      <section className="grid items-center gap-8 pt-2 md:grid-cols-[1.25fr_0.75fr] md:gap-12">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <span
              className="h-2 w-2 rounded-full bg-[var(--accent)]"
              aria-hidden="true"
            />
            <span>{profile.availabilityLabel}</span>
          </div>

          <h1 className="mt-5 text-[34px] font-bold leading-[1.08] tracking-tight text-[var(--text-primary)] sm:text-5xl">
            {profile.name}
          </h1>
          <p className="mt-3 font-mono text-sm font-medium text-[var(--accent-text)]">
            {profile.role}
          </p>
          <p className="mt-4 max-w-xl text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
            {profile.tagline}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button href="/work" className="w-full sm:w-auto">
              <span>Explore Work</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
            <Button href="/contact" variant="secondary" className="w-full sm:w-auto">
              <span>Start a Conversation</span>
            </Button>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[300px] md:mx-0 md:ml-auto md:max-w-[320px]">
          <div className="card-surface overflow-hidden rounded-[var(--radius-card)] p-2">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-control)] bg-[var(--bg-subtle)]">
              <Image
                src={profile.portraitPath}
                alt={`Studio portrait of ${profile.name}`}
                fill
                priority
                unoptimized
                sizes="(max-width: 768px) 300px, 320px"
                className="object-cover object-top"
              />
            </div>
            <div className="flex items-center justify-between px-2 pb-1 pt-2.5">
              <span className="font-mono text-xs text-[var(--text-muted)]">
                {profile.location}
              </span>
              <Link
                href="/about"
                className="font-mono text-xs font-medium text-[var(--accent-text)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
              >
                About →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Projects */}
      <section className="space-y-6">
        <SectionHeader
          index="01"
          label="Work"
          title="Featured Projects & Case Studies"
          description="Practical AI systems, automations, and software products designed for measurable results."
          action={
            <Button href="/work" variant="secondary">
              <span>All Projects</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          }
        />

        <div className="grid gap-4 md:grid-cols-3">
          {projects.slice(0, 3).map((project) => (
            <Link
              key={project.id}
              href={`/work/${project.slug}`}
              className="card-interactive group flex flex-col justify-between rounded-[var(--radius-card)] p-5"
            >
              <div>
                {project.coverImage ? (
                  <div className="relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                    <Image
                      src={project.coverImage}
                      alt={project.title}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.02]"
                    />
                  </div>
                ) : null}
                <p className="font-mono text-xs text-[var(--accent-text)]">{project.category}</p>
                <h3 className="mt-2 text-lg font-semibold leading-snug text-[var(--text-primary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[var(--accent-text)]">
                  {project.title}
                </h3>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-[var(--text-secondary)]">
                  {project.summary}
                </p>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {project.technologies.slice(0, 2).map((tech) => (
                    <span
                      key={tech}
                      className="rounded-[var(--radius-chip)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)]">
                  <span>Case study</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-1"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Skills & Capabilities */}
      <section className="space-y-6">
        <SectionHeader
          index="02"
          label="Capabilities"
          title="Skills & Technical Focus"
          description="Core engineering capabilities across applied AI, automation, and full-stack product delivery."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          {groupedSkills.map((group) => (
            <div
              key={group.key}
              className="card-surface rounded-[var(--radius-card)] p-5"
            >
              <h3 className="text-base font-semibold text-[var(--text-primary)]">{group.label}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {group.items.map((skill) => (
                  <li
                    key={skill.id}
                    className="rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {skill.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Latest Insights */}
      <section className="space-y-6">
        <SectionHeader
          index="03"
          label="Insights"
          title="Latest Articles, Notes & Videos"
          description="Lessons from building and evaluating real-world AI systems."
          action={
            <Button href="/insights" variant="secondary">
              <span>All Insights</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          }
        />

        <div className="card-surface divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[var(--radius-card)]">
          {insights.slice(0, 3).map((item) => {
            const isVideo = item.type === "video" && item.externalUrl;
            const inner = (
              <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-xs text-[var(--accent-text)]">
                    {isVideo ? (
                      <PlayCircle className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    )}
                    <span>{INSIGHT_TYPE_LABELS[item.type]}</span>
                    {item.platform ? <span>· {item.platform}</span> : null}
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-[var(--text-secondary)]">
                    {item.summary}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[var(--accent-text)]">
                  <span>{isVideo ? "Watch" : "Read"}</span>
                  {isVideo ? (
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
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
                className="block transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)]"
              >
                {inner}
              </a>
            ) : (
              <Link
                key={item.id}
                href={`/insights/${item.slug}`}
                className="block transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)]"
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. Free Resources */}
      <section className="space-y-6">
        <SectionHeader
          index="04"
          label="Resources"
          title="Free Tools, Code & Guides"
          description="Open repositories, walkthroughs, and checklists—accessible immediately with no signup gate."
          action={
            <Button href="/resources" variant="secondary">
              <span>Browse Resources</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          }
        />

        <div className="grid gap-4 md:grid-cols-3">
          {resources.slice(0, 3).map((resource) => (
            <a
              key={resource.id}
              href={resource.accessUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="card-interactive group flex flex-col justify-between rounded-[var(--radius-card)] p-5"
            >
              <div>
                {resource.previewImage ? (
                  <div className="relative mb-3 aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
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
                  <span className="font-mono text-xs text-[var(--accent-text)]">
                    {resource.category}
                  </span>
                  <FolderGit2
                    className="h-4 w-4 text-[var(--text-muted)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[var(--accent-text)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-2 text-base font-semibold text-[var(--text-primary)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[var(--accent-text)]">
                  {resource.title}
                </h3>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-[var(--text-secondary)]">
                  {resource.description}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)]">
                <span>Open resource</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-200 ease-[var(--ease-out-expo)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* 6. Mentorship & Organizational Engagements */}
      <section className="space-y-6">
        <SectionHeader
          index="05"
          label="Engagements"
          title="Mentorship & Organizational Work"
          description="Structured 1-on-1 guidance for individuals and practical AI delivery for organizations."
        />

        <div className="grid gap-4 md:grid-cols-2">
          <div className="card-surface flex flex-col justify-between rounded-[var(--radius-card)] p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)]">
                  <Users className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Personal Mentorship</span>
                </span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-text)] tabular-nums">
                  {profile.mentorshipFeeNgn}
                </span>
              </div>
              <h3 className="mt-3 text-xl font-semibold text-[var(--text-primary)]">
                1-on-1 Weekly Live Mentorship
              </h3>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                Tailored guidance for your field and engineering goals, weekly live teaching and
                mentorship meetings, plus access to the private communication group after payment
                confirmation.
              </p>
            </div>
            <div className="mt-6">
              <Button href="/mentorship" className="w-full sm:w-auto">
                <span>View Mentorship Details</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="card-surface flex flex-col justify-between rounded-[var(--radius-card)] p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)]">
                  <Building2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Organizations & Teams</span>
                </span>
                <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  Custom Scope
                </span>
              </div>
              <h3 className="mt-3 text-xl font-semibold text-[var(--text-primary)]">
                AI Implementation & Staff Training
              </h3>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                Partnering with companies, schools, and teams on practical AI implementation,
                workflow automation, software development, and organizational training. Scope and
                pricing are discussed privately.
              </p>
            </div>
            <div className="mt-6">
              <Button href="/contact?tab=organization" variant="secondary" className="w-full sm:w-auto">
                <span>Discuss an Engagement</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Testimonials */}
      <section className="space-y-6">
        <SectionHeader
          index="06"
          label="Testimonials"
          title="What Teams & Mentees Say"
        />

        <div className="grid gap-4 md:grid-cols-3">
          {testimonials.map((item) => (
            <figure
              key={item.id}
              className="card-surface flex flex-col justify-between rounded-[var(--radius-card)] p-5"
            >
              <div>
                <Quote
                  className="h-5 w-5 text-[var(--accent-text)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <blockquote className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                  “{item.quote}”
                </blockquote>
              </div>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-[var(--border-subtle)] pt-3">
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
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {item.authorName}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {item.role} · {item.organization}
                  </p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 8. Contact Invitation */}
      <section className="card-surface rounded-[var(--radius-card)] p-6 sm:p-8">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          07 / CONTACT
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Have a role, AI project, or mentorship goal in mind?
        </h2>
        <p className="mt-2 max-w-2xl text-base leading-6 text-[var(--text-secondary)]">
          Choose the dedicated enquiry form that fits your request—general contact, personal
          mentorship, or organizational engagement.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button href="/contact" className="w-full sm:w-auto">
            <span>Go to Contact Forms</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Button>
          <Button href="/mentorship" variant="secondary" className="w-full sm:w-auto">
            <span>Mentorship Program</span>
          </Button>
        </div>
      </section>
    </div>
  );
}
