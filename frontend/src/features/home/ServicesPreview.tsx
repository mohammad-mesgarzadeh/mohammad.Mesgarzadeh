import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { useLocale } from '@/i18n/LocaleProvider'
import { cn } from '@/lib/classNames'

export function ServicesPreview() {
  const { services, loading, error, reload } = usePortfolioContent()
  const { t } = useTranslation(['home', 'navigation', 'common'])
  const { to } = useLocale()

  return (
    <section
      aria-labelledby="services-heading"
      className="defer-render relative overflow-hidden border-b border-deep-line bg-deep text-deep-ink"
    >
      <div aria-hidden className="blueprint-grid pointer-events-none absolute inset-0" />
      <Container className="relative py-20 sm:py-28">
        <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <SectionLabel index="02" tone="light">
              {t('home:servicesEyebrow')}
            </SectionLabel>
            <h2
              id="services-heading"
              className="mt-5 font-display text-4xl font-semibold leading-[0.96] tracking-[-0.03em] text-deep-ink sm:text-5xl lg:text-6xl"
            >
              {t('home:servicesTitle')}{' '}
              <em className="font-light italic text-gold">{t('home:servicesTitleEmphasis')}</em>
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-deep-ink/70">
              {t('home:servicesLead')}
            </p>
          </div>
          <ButtonLink to={to('/services')} variant="outlineLight" icon={ArrowRight}>
            {t('navigation:exploreServices')}
          </ButtonLink>
        </div>

        {loading ? (
          <div aria-busy="true" className="mt-12 grid border-t border-deep-line md:grid-cols-3">
            <span className="sr-only">{t('home:loadingServices')}</span>
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-56 animate-pulse border-b border-deep-line md:border-b-0 md:border-e md:last:border-e-0"
              />
            ))}
          </div>
        ) : null}

        {!loading && error ? (
          <div role="alert" className="mt-10 border border-deep-ink/25 p-6 text-deep-ink">
            <p className="font-semibold">{t('home:servicesUnavailable')}</p>
            <p className="mt-1 text-sm text-deep-ink/70">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 rounded-[var(--radius)] border border-deep-ink/35 px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-deep-ink hover:text-deep"
            >
              {t('common:tryAgain')}
            </button>
          </div>
        ) : null}

        {!loading && !error ? (
          services.length > 0 ? (
            <div className="mt-12 grid border-t border-deep-line md:grid-cols-3">
              {services.map((service, index) => {
                const isFirst = index === 0
                const isLast = index === services.length - 1
                const spacing =
                  isFirst && isLast
                    ? 'md:px-0'
                    : isFirst
                      ? 'md:pe-7 md:ps-0'
                      : isLast
                        ? 'md:pe-0 md:ps-7'
                        : 'md:px-7'
                return (
                  <Reveal
                    key={service.id}
                    delay={index * 0.08}
                    className={cn(
                      'group border-deep-line py-8 md:py-9',
                      spacing,
                      isLast ? 'border-b-0 md:border-e-0' : 'border-b md:border-b-0 md:border-e',
                    )}
                  >
                    <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-gold">
                      {service.number}
                    </p>
                    <h3 className="mt-4 font-display text-[1.65rem] font-semibold leading-[1.05] tracking-[-0.02em] text-deep-ink transition-colors duration-200 group-hover:text-gold">
                      {service.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-deep-ink/70">
                      {service.summary}
                    </p>
                    <ul className="mt-5 space-y-2.5">
                      {service.deliverables.slice(0, 3).map((item) => (
                        <li
                          key={item}
                          className="flex gap-2.5 text-sm leading-snug text-deep-ink/85"
                        >
                          <span aria-hidden className="mt-2 h-1 w-1 shrink-0 bg-gold" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                )
              })}
            </div>
          ) : (
            <p className="mt-10 border border-dashed border-deep-ink/25 p-8 text-sm text-deep-ink/70">
              {t('services:emptyTitle')}
            </p>
          )
        ) : null}
      </Container>
    </section>
  )
}
