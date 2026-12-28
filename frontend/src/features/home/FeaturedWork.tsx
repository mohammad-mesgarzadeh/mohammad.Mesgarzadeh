import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ProjectFeatureCard } from '@/components/projects/ProjectFeatureCard'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { useLocale } from '@/i18n/LocaleProvider'

export function FeaturedWork() {
  const { projects, loading, error, reload } = usePortfolioContent()
  const { t } = useTranslation(['home', 'navigation', 'common'])
  const { to } = useLocale()
  const featured = projects.filter((project) => project.featured)

  return (
    <section
      aria-labelledby="work-heading"
      className="defer-render border-b border-line py-20 sm:py-28"
    >
      <Container>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <SectionLabel index="03">{t('home:workEyebrow')}</SectionLabel>
            <h2
              id="work-heading"
              className="mt-5 font-display text-4xl font-semibold leading-[0.94] tracking-[-0.035em] text-ink sm:text-5xl lg:text-6xl"
            >
              {t('home:workTitle')}{' '}
              <em className="font-light italic text-accent">{t('home:workTitleEmphasis')}</em>{' '}
              {t('home:workTitleAfter')}
            </h2>
          </div>
          <ButtonLink to={to('/projects')} variant="outline" icon={ArrowRight}>
            {t('navigation:allProjects', { count: projects.length })}
          </ButtonLink>
        </div>

        {loading ? (
          <div aria-busy="true" className="mt-14 space-y-20 sm:mt-16 sm:space-y-24">
            <span className="sr-only">{t('home:loadingFeaturedProjects')}</span>
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-80 animate-pulse border border-line bg-surface" />
            ))}
          </div>
        ) : null}

        {!loading && error ? (
          <div role="alert" className="mt-12 border border-line bg-surface p-6">
            <p className="font-semibold text-ink">{t('home:projectsUnavailable')}</p>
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
          featured.length > 0 ? (
            <div className="mt-16 space-y-20 sm:mt-20 sm:space-y-28">
              {featured.map((project, index) => (
                <Reveal
                  key={project.slug}
                  variant={index % 2 === 0 ? 'slide-left' : 'slide-right'}
                  delay={0.04}
                  duration={760}
                >
                  <ProjectFeatureCard project={project} index={index} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-12 border border-dashed border-line-strong bg-surface p-8">
              <p className="font-semibold text-ink">{t('home:noFeaturedProjects')}</p>
              <p className="mt-2 text-sm text-ink-soft">
                {t('home:noFeaturedProjectsDescription')}
              </p>
            </div>
          )
        ) : null}
      </Container>
    </section>
  )
}
