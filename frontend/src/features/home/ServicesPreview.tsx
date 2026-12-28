import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { useLocale } from '@/i18n/LocaleProvider'

export function ServicesPreview() {
  const { services, loading, error, reload } = usePortfolioContent()
  const { t } = useTranslation(['home', 'navigation', 'common', 'services'])
  const { to } = useLocale()

  return (
    <section
      aria-labelledby="services-heading"
      className="defer-render relative overflow-hidden border-b border-deep-line bg-deep text-deep-ink"
    >
      <div aria-hidden className="blueprint-grid pointer-events-none absolute inset-0" />
      <div
        aria-hidden
        className="pointer-events-none absolute -start-24 top-1/3 h-72 w-72 rounded-full bg-accent-bright/10 blur-3xl"
      />
      <Container className="relative py-20 sm:py-28">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="max-w-2xl lg:col-span-8">
            <SectionLabel index="02" tone="light">
              {t('home:servicesEyebrow')}
            </SectionLabel>
            <h2
              id="services-heading"
              className="mt-5 font-display text-4xl font-semibold leading-[0.94] tracking-[-0.035em] text-deep-ink sm:text-5xl lg:text-6xl"
            >
              {t('home:servicesTitle')}{' '}
              <em className="font-light italic text-gold">{t('home:servicesTitleEmphasis')}</em>
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-deep-ink/70">
              {t('home:servicesLead')}
            </p>
          </div>
          <div className="lg:col-span-4 lg:justify-self-end">
            <ButtonLink to={to('/services')} variant="outlineLight" icon={ArrowRight}>
              {t('navigation:exploreServices')}
            </ButtonLink>
          </div>
        </div>

        {loading ? (
          <div aria-busy="true" className="mt-12 space-y-4 border-t border-deep-line pt-6">
            <span className="sr-only">{t('home:loadingServices')}</span>
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-24 animate-pulse border border-deep-line/70" />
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
            <ol className="mt-12 border-t border-deep-line">
              {services.map((service, index) => (
                <li key={service.id} className="group relative border-b border-deep-line">
                  <Reveal delay={index * 0.08}>
                    <Link
                      to={`${to('/services')}#${service.id}`}
                      className="grid gap-5 py-7 transition-colors duration-300 group-hover:bg-deep-soft/70 sm:py-8 lg:grid-cols-12 lg:items-baseline lg:gap-6"
                    >
                      <span className="flex items-center gap-3 font-mono text-[11px] font-semibold tracking-[0.16em] text-gold lg:col-span-1">
                        {service.number}
                        <span
                          aria-hidden
                          className="h-px w-6 bg-gold/50 transition-all duration-300 group-hover:w-10"
                        />
                      </span>
                      <h3 className="font-display text-2xl font-semibold leading-[1.02] tracking-[-0.02em] text-deep-ink transition-colors duration-300 group-hover:text-gold lg:col-span-4 lg:text-[2rem]">
                        {service.title}
                      </h3>
                      <p className="max-w-md text-sm leading-relaxed text-deep-ink/70 lg:col-span-4">
                        {service.summary}
                      </p>
                      <div className="flex flex-wrap items-start justify-between gap-4 lg:col-span-3">
                        <ul className="space-y-1.5">
                          {service.deliverables.slice(0, 3).map((item) => (
                            <li
                              key={item}
                              className="flex items-baseline gap-2 text-xs leading-snug text-deep-ink/80"
                            >
                              <span aria-hidden className="h-1 w-1 shrink-0 bg-gold" />
                              {item}
                            </li>
                          ))}
                        </ul>
                        <span
                          aria-hidden
                          className="grid size-9 shrink-0 place-items-center border border-deep-ink/25 text-deep-ink transition-colors duration-300 group-hover:border-gold group-hover:bg-gold group-hover:text-night"
                        >
                          <ArrowUpRight className="size-4 flip-rtl" strokeWidth={2} />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ol>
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
