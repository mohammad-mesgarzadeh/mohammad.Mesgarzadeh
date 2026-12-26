import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { ProjectCard } from '@/components/projects/ProjectCard'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { PageHeader } from '@/components/ui/PageHeader'
import { Reveal } from '@/components/ui/Reveal'
import { projectCategories, projects } from '@/data/projects'
import { cn } from '@/lib/cn'
import { usePageMeta } from '@/lib/seo'
import type { ProjectCategoryId } from '@/types/content'

type FilterId = ProjectCategoryId | 'all'

const filterOptions: { id: FilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  ...projectCategories.map((category) => ({
    id: category.id,
    label: category.shortLabel,
  })),
]

function countFor(id: FilterId): number {
  return id === 'all'
    ? projects.length
    : projects.filter((project) => project.category === id).length
}

export function ProjectsPage() {
  const [activeFilter, setActiveFilter] = useState<FilterId>('all')

  usePageMeta({
    title: 'Projects',
    description:
      'Selected front-end and full-stack projects by Mohammad Mesgarzadeh, including e-commerce, search, project management dashboards, and websites.',
    path: '/projects',
  })

  const visibleProjects =
    activeFilter === 'all'
      ? projects
      : projects.filter((project) => project.category === activeFilter)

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

            <p
              aria-live="polite"
              className="font-mono text-[10.5px] uppercase tracking-[0.13em] text-muted"
            >
              Showing {visibleProjects.length} of {projects.length} projects
            </p>
          </div>

          <div className="mt-9 grid gap-6 md:grid-cols-2">
            {visibleProjects.map((project, index) => (
              <Reveal key={project.slug} delay={Math.min(index * 0.05, 0.2)}>
                <ProjectCard project={project} />
              </Reveal>
            ))}
          </div>

          <div className="mt-16 flex flex-col gap-6 border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.015em] text-ink">
                Have a project in mind?
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
                Tell me what you are building and we can talk through the right front-end approach.
              </p>
            </div>
            <ButtonLink to="/contact" icon={ArrowRight}>
              Start a project
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  )
}
