import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Building2,
  FolderGit2,
  GraduationCap,
  PlayCircle,
  Users,
} from "lucide-react";
import { ProjectVisualStage } from "@/components/portfolio/project-visual-stage";
import { TestimonialsShowcase } from "@/components/portfolio/testimonials-showcase";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { groupSkillsByCategory, summarizeSkillGroups } from "@/lib/skill-groups";
import {
  getPublicSiteProfile,
  listPublicInsights,
  listPublicProjects,
  listPublicResources,
  listPublicSkills,
  listPublicTestimonials,
} from "@/server/content/content-service";

export const dynamic = "force-dynamic";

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

  const groupedSkills = groupSkillsByCategory(skills);
  const summarizedSkills = summarizeSkillGroups(groupedSkills, 6);
  const experienceItems = (profile.experienceEntries ?? []).slice(0, 3);
  const educationItems = (profile.educationEntries ?? []).slice(0, 2);

  return (
    <div className="min-w-0 space-y-16 md:space-y-20">
      {/* 1. Hero / Professional Introduction */}
      <section className="grid min-w-0 items-center gap-8 pt-2 md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] md:gap-12">
        <div className="min-w-0">
          <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]"
              aria-hidden="true"
            />
            <span className="truncate">{profile.availabilityLabel}</span>
          </div>

          <h1 className="mt-5 break-words text-[34px] font-bold leading-[1.08] tracking-tight text-[var(--text-primary)] sm:text-5xl">
            {profile.name}
          </h1>
          <p className="mt-3 break-words font-mono text-sm font-medium text-[var(--accent-text)]">
            {profile.role}
          </p>
          <p className="mt-4 max-w-xl break-words text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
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
                className="inline-flex min-h-11 items-center font-mono text-xs font-medium text-[var(--accent-text)] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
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

        {projects.length === 0 ? (
          <EmptyState
            title="Featured projects coming soon"
            description="Selected case studies will appear here once published."
            action={
              <Button href="/work" variant="secondary">
                Explore Work Archive
              </Button>
            }
          />
        ) : (
          <div className="grid min-w-0 gap-4 md:grid-cols-3">
            {projects.slice(0, 3).map((project) => (
              <Link
                key={project.id}
                href={`/work/${project.slug}`}
                className="card-interactive group flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-5"
              >
                <div className="min-w-0">
                  <ProjectVisualStage project={project} className="mb-4" />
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
        )}
      </section>

      {/* 3. Skills & Capabilities (Capped Preview + Dedicated /skills Route) */}
      <section className="space-y-6">
        <SectionHeader
          index="02"
          label="Capabilities"
          title="Skills & Technical Focus"
          description="Core highlights per discipline—open the dedicated Skills view to inspect the full stack."
          action={
            <Button href="/skills" variant="secondary">
              <span>All Skills ({skills.length})</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          }
        />

        {summarizedSkills.length === 0 ? (
          <EmptyState
            title="Skills catalog updating"
            description="Capabilities will appear here as soon as skills are published."
          />
        ) : (
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {summarizedSkills.map((group) => (
              <div
                key={group.key}
                className="card-surface min-w-0 rounded-[var(--radius-card)] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">{group.label}</h3>
                  <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                    {group.totalCount}
                  </span>
                </div>
                <ul className="mt-3 flex flex-wrap items-center gap-2">
                  {group.items.map((skill) => (
                    <li
                      key={skill.id}
                      className="rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {skill.name}
                    </li>
                  ))}
                  {group.overflowCount > 0 ? (
                    <li>
                      <Link
                        href="/skills"
                        className="inline-flex min-h-11 items-center rounded-[var(--radius-chip)] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 font-mono text-xs font-medium text-[var(--accent-text)] [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                      >
                        +{group.overflowCount} more
                      </Link>
                    </li>
                  ) : null}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3B. Experience & Education */}
      {experienceItems.length > 0 || educationItems.length > 0 ? (
        <section className="space-y-6">
          <SectionHeader
            index="03"
            label="Background"
            title="Experience & Education"
            description="Practical engineering delivery paired with continuous technical research and growth."
            action={
              <Button href="/about" variant="secondary">
                <span>Full Journey & Bio</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            }
          />

          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <div className="card-surface min-w-0 space-y-4 rounded-[var(--radius-card)] p-5">
              <div className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-wider text-[var(--accent-text)]">
                <Briefcase className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Experience</span>
              </div>
              <div className="space-y-4">
                {experienceItems.map((exp, idx) => (
                  <div
                    key={`${exp.role}-${idx}`}
                    className="border-t border-[var(--border-subtle)] pt-3 first:border-t-0 first:pt-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{exp.role}</h3>
                      <span className="font-mono text-xs text-[var(--text-muted)]">{exp.period}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-[var(--accent-text)]">
                      {exp.organization}
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
                      {exp.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-surface min-w-0 space-y-4 rounded-[var(--radius-card)] p-5">
              <div className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-wider text-[var(--accent-text)]">
                <GraduationCap className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Education & Credentials</span>
              </div>
              <div className="space-y-4">
                {educationItems.map((edu, idx) => (
                  <div
                    key={`${edu.credential}-${idx}`}
                    className="border-t border-[var(--border-subtle)] pt-3 first:border-t-0 first:pt-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {edu.credential}
                      </h3>
                      <span className="font-mono text-xs text-[var(--text-muted)]">{edu.period}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-[var(--accent-text)]">
                      {edu.institution}
                    </p>
                    {edu.details ? (
                      <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
                        {edu.details}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* 4. Latest Insights */}
      <section className="space-y-6">
        <SectionHeader
          index="04"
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

        {insights.length === 0 ? (
          <EmptyState
            title="No published insights yet"
            description="Technical notes, architecture breakdowns, and videos will appear here soon."
          />
        ) : (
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
        )}
      </section>

      {/* 5. Free Resources */}
      <section className="space-y-6">
        <SectionHeader
          index="05"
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

        {resources.length === 0 ? (
          <EmptyState
            title="Resources library coming soon"
            description="Starter templates, checklists, and open repositories will be shared here."
          />
        ) : (
          <div className="grid min-w-0 gap-4 md:grid-cols-3">
            {resources.slice(0, 3).map((resource) => (
              <a
                key={resource.id}
                href={resource.accessUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="card-interactive group flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-5"
              >
                <div className="min-w-0">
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
        )}
      </section>

      {/* 6. 1-on-1 Personal Training & Organizational Engagements */}
      <section className="space-y-6">
        <SectionHeader
          index="06"
          label="Engagements"
          title="1-on-1 Training & Organizational Work"
          description="Result-based personal training aligned with your learning target, plus practical AI delivery for organizations."
        />

        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <div className="card-surface flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)]">
                  <Users className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>1-on-1 Personal Training</span>
                </span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-text)] tabular-nums">
                  {profile.mentorshipFeeNgn}
                </span>
              </div>
              <h3 className="mt-3 text-xl font-semibold text-[var(--text-primary)]">
                Result-Based Personal Training
              </h3>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                Direct 1-on-1 training aligned around what you want to learn and build, with weekly live teaching sessions and private group support after payment confirmation.
              </p>
            </div>
            <div className="mt-6">
              <Button href="/training" className="w-full sm:w-auto">
                <span>View Training Program</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="card-surface flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] p-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
          index="07"
          label="Testimonials"
          title="What Teams & Learners Say"
        />
        {testimonials.length === 0 ? (
          <EmptyState
            title="Testimonials coming soon"
            description="Client and learner feedback will appear here once published."
          />
        ) : (
          <TestimonialsShowcase testimonials={testimonials} />
        )}
      </section>

      {/* 8. Contact Invitation */}
      <section className="card-surface rounded-[var(--radius-card)] p-6 sm:p-8">
        <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-text)]">
          08 / CONTACT
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Have a role, AI project, or 1-on-1 training goal in mind?
        </h2>
        <p className="mt-2 max-w-2xl text-base leading-6 text-[var(--text-secondary)]">
          Choose the dedicated enquiry form that fits your request—general contact, 1-on-1 personal training, or organizational engagement.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button href="/contact" className="w-full sm:w-auto">
            <span>Go to Contact Forms</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Button>
          <Button href="/training" variant="secondary" className="w-full sm:w-auto">
            <span>1-on-1 Training Program</span>
          </Button>
        </div>
      </section>
    </div>
  );
}
