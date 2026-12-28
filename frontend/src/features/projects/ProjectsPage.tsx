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
import { useTranslation } from 'react-i18next'
import { useLocale } from '@/i18n/LocaleProvider'

export function ProjectsPage() {
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const { projects, projectCategories, loading, error, reload } = usePortfolioContent()
  const { t } = useTranslation(['projects', 'common'])
  const { to, formatNumber } = useLocale()

  usePageMeta({
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: to('/projects'),
  })

  const filterOptions = [
    { id: 'all', label: t('all') },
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
        eyebrow={t('eyebrow')}
        title={
          <>
            {t('titleBefore')}{' '}
            <em className="font-light italic text-accent">{t('titleEmphasis')}</em>
          </>
        }
        description={t('description')}
      />

      <section className="border-b border-line py-14 sm:py-20">
        <Container>
          <div className="flex flex-col gap-5 border-b-2 border-ink/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p
                id="project-filter-label"
                className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted"
              >
                {t('filterLabel')}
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
                        {formatNumber(countFor(option.id))}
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
                {t('showing', {
                  visible: formatNumber(visibleProjects.length),
                  total: formatNumber(projects.length),
                })}
              </p>
            ) : null}
          </div>

          {loading ? (
            <div aria-busy="true" className="mt-9 grid gap-6 md:grid-cols-2">
              <span className="sr-only">{t('loading')}</span>
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-96 animate-pulse border border-line bg-surface" />
              ))}
            </div>
          ) : null}

          {!loading && error ? (
            <div role="alert" className="mt-10 border border-line bg-surface p-6">
              <p className="font-semibold text-ink">{t('unavailable')}</p>
              <p className="mt-1 text-sm text-ink-soft">{error}</p>
              <button
                type="button"
                onClick={reload}
                className="mt-4 rounded-[var(--radius)] border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:border-ink"
              >
                {t('common:tryAgain')}
              </button>
            </div>
          ) : null}

          {!loading && !error ? (
            visibleProjects.length > 0 ? (
              <div className="mt-9 grid gap-6 md:grid-cols-2">
                {visibleProjects.map((project, index) => {
                  const isFeature = index === 0 && activeFilter === 'all'
                  return (
                    <Reveal
                      key={project.slug}
                      variant={isFeature ? 'scale-in' : 'fade-up'}
                      delay={Math.min(index * 0.05, 0.2)}
                      className={isFeature ? 'md:col-span-2' : undefined}
                    >
                      <ProjectCard project={project} index={index} featured={isFeature} />
                    </Reveal>
                  )
                })}
              </div>
            ) : (
              <div className="mt-10 border border-dashed border-line-strong bg-surface p-8">
                <p className="font-semibold text-ink">{t('emptyTitle')}</p>
                <p className="mt-2 text-sm text-ink-soft">{t('emptyDesc')}</p>
              </div>
            )
          ) : null}

          <div className="tick-frame mt-16 flex flex-col gap-6 border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.015em] text-ink">
                {t('ctaTitle')}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">{t('ctaDesc')}</p>
            </div>
            <ButtonLink to={to('/contact')} icon={ArrowRight}>
              {t('ctaButton')}
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  )
}
