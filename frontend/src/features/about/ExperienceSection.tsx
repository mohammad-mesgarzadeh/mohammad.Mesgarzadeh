import { Container } from '@/components/ui/Container'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { Reveal } from '@/components/ui/Reveal'
import { useTranslation } from 'react-i18next'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { useLocale } from '@/i18n/LocaleProvider'

function formatMonth(
  value: string | null,
  presentLabel: string,
  format: (v: string) => string,
): string {
  if (!value) {
    return presentLabel
  }
  return format(value) || value
}

export function ExperienceSection() {
  const { experiences, loading, error, reload } = usePortfolioContent()
  const { t } = useTranslation(['experience', 'common'])
  const { formatMonthYear } = useLocale()
  const formatDate = (value: string) => formatMonthYear(value)

  return (
    <section aria-labelledby="experience-heading" className="border-b border-line py-16 sm:py-24">
      <Container>
        <SectionLabel index="01.3">{t('label')}</SectionLabel>
        <h2
          id="experience-heading"
          className="mt-5 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink sm:text-4xl"
        >
          {t('titleBefore')} <em className="font-light italic text-accent">{t('titleEmphasis')}</em>
        </h2>

        {loading ? (
          <div aria-busy="true" className="mt-8 space-y-4">
            <span className="sr-only">{t('loading')}</span>
            <div className="h-28 animate-pulse border border-line bg-surface" />
            <div className="h-28 animate-pulse border border-line bg-surface" />
          </div>
        ) : null}

        {!loading && error ? (
          <div role="alert" className="mt-8 border border-line bg-surface p-6">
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
          experiences.length > 0 ? (
            <ol className="mt-8">
              {experiences.map((experience, index) => (
                <li
                  key={`${experience.organization}-${experience.startDate}-${index}`}
                  className="grid grid-cols-[auto_1fr] gap-4 sm:gap-5"
                >
                  <div aria-hidden className="flex flex-col items-center">
                    <span className="mt-8 h-3 w-3 shrink-0 border-2 border-accent bg-paper transition-colors duration-300 group-hover:bg-accent" />
                    {index < experiences.length - 1 ? (
                      <span className="w-px flex-1 bg-line" />
                    ) : null}
                  </div>
                  <Reveal
                    variant="fade-up"
                    delay={Math.min(index * 0.08, 0.24)}
                    className="min-w-0"
                  >
                    <article className="group relative mb-5 border border-line bg-surface p-6 transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-ink/45 hover:shadow-[0_22px_44px_-34px_rgb(0_0_0/0.45)] sm:p-7">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <h3 className="font-display text-2xl font-semibold tracking-[-0.015em] text-ink">
                            {experience.positionTitle}
                          </h3>
                          <p className="mt-1 text-sm font-semibold text-ink-soft">
                            {experience.organization}
                            {experience.employmentType ? ` · ${experience.employmentType}` : ''}
                            {experience.location ? ` · ${experience.location}` : ''}
                          </p>
                        </div>
                        <p className="shrink-0 border border-line bg-paper px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
                          {formatMonth(experience.startDate, t('present'), formatDate)} —{' '}
                          {experience.isCurrent
                            ? t('present')
                            : formatMonth(experience.endDate, t('present'), formatDate)}
                        </p>
                      </div>
                      {experience.description ? (
                        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-soft">
                          {experience.description}
                        </p>
                      ) : null}
                      {experience.technologies.length > 0 ? (
                        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={t('technologies')}>
                          {experience.technologies.map((technology) => (
                            <li
                              key={technology}
                              className="rounded-[2px] border border-line bg-paper px-2 py-0.5 font-mono text-[10px] text-muted"
                            >
                              {technology}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </article>
                  </Reveal>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-8 border border-dashed border-line-strong bg-surface p-8">
              <p className="font-semibold text-ink">{t('emptyTitle')}</p>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
                {t('emptyDesc')}
              </p>
            </div>
          )
        ) : null}
      </Container>
    </section>
  )
}
