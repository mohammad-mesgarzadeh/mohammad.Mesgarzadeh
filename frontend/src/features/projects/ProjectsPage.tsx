import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { ProjectCard } from '@/components/projects/ProjectCard'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { PageHeader } from '@/components/ui/PageHeader'
import { Reveal } from '@/components/ui/Reveal'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { cn } from '@/lib/classNames'
import { usePageMeta } from '@/lib/seo'

export function ProjectsPage() {
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const { projects, projectCategories, loading, error, reload } = usePortfolioContent()

  usePageMeta({
    title: 'Projects',
    description:
      'Selected front-end and full-stack projects by Mohammad Mesgarzadeh, including e-commerce, search, project management dashboards, and websites.',
    path: '/projects',
  })

  const filterOptions = [
    { id: 'all', label: 'All' },
    ...projectCategories.map((category) => ({
      id: category.id as string,
      label: category.shortLabel,
    })),
  ]
  const visibleProjects =
    activeFilter === 'all'
      ? projects
      : projects.filter((project) => project.category === activeFilter)
  const countFor = (id: string) =>
    id === 'all' ? projects.length : projects.filter((project) => project.category === id).length

  return (
    <>
      <PageHeader
        index="03"
        eyebrow="Projects"
        title={
          <>
            Selected work, <em className="font-light italic text-accent">in the open.</em>
          </>
        }
        description="A collection of front-end and full-stack projects. Each one links to its live site or source code, alongside notes on what it includes."
      />

      <section className="border-b border-line py-14 sm:py-20">
        <Container>
          <div className="flex flex-col gap-5 border-b border-line pb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p
                id="project-filter-label"
                className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted"
              >
                Filter by type
              </p>
              <div
                role="group"
                aria-labelledby="project-filter-label"
                className="mt-3 flex flex-wrap gap-2"
              >
                {filterOptions.map((option) => {
                  const isActive = activeFilter === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveFilter(option.id)}
                      className={cn(
                        'inline-flex items-center gap-2 rounded-[var(--radius)] border px-3.5 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] transition-colors duration-200',
                        isActive
                          ? 'border-ink bg-ink text-paper'
                          : 'border-line text-ink-soft hover:border-ink hover:text-ink',
                      )}
                    >
                      {option.label}
                      <span
                        className={cn('text-[10px]', isActive ? 'text-paper/60' : 'text-muted')}
                      >
                        {countFor(option.id)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {!loading && !error ? (
              <p
                aria-live="polite"
                className="font-mono text-[10.5px] uppercase tracking-[0.13em] text-muted"
              >
                Showing {visibleProjects.length} of {projects.length} projects
              </p>
            ) : null}
          </div>

          {loading ? (
            <div aria-busy="true" className="mt-9 grid gap-6 md:grid-cols-2">
              <span className="sr-only">Loading projects…</span>
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-96 animate-pulse border border-line bg-surface" />
              ))}
            </div>
          ) : null}

          {!loading && error ? (
            <div role="alert" className="mt-10 border border-line bg-surface p-6">
              <p className="font-semibold text-ink">Projects are unavailable</p>
              <p className="mt-1 text-sm text-ink-soft">{error}</p>
              <button
                type="button"
                onClick={reload}
                className="mt-4 rounded-[var(--radius)] border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:border-ink"
              >
                Try again
              </button>
            </div>
          ) : null}

          {!loading && !error ? (
            visibleProjects.length > 0 ? (
              <div className="mt-9 grid gap-6 md:grid-cols-2">
                {visibleProjects.map((project, index) => (
                  <Reveal key={project.slug} delay={Math.min(index * 0.05, 0.2)}>
                    <ProjectCard project={project} />
                  </Reveal>
                ))}
              </div>
            ) : (
              <div className="mt-10 border border-dashed border-line-strong bg-surface p-8">
                <p className="font-semibold text-ink">
                  No published projects in this category yet.
                </p>
                <p className="mt-2 text-sm text-ink-soft">
                  Published projects from the admin will appear here.
                </p>
              </div>
            )
          ) : null}

          <div className="mt-16 flex flex-col gap-6 border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.015em] text-ink">
                Have a project in mind?
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
                If you need a responsive website, dashboard, or storefront interface, get in touch
                with a short outline of the project.
              </p>
            </div>
            <ButtonLink to="/contact" icon={ArrowRight}>
              Start a conversation
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  )
}
