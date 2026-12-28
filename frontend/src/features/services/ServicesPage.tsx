import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ContactCta } from '@/features/home/ContactCta'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { PageHeader } from '@/components/ui/PageHeader'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { processSteps } from '@/data/services'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { useLocale } from '@/i18n/LocaleProvider'
import { usePageMeta } from '@/lib/seo'

export function ServicesPage() {
  const { t } = useTranslation(['services', 'common'])
  const { to } = useLocale()
  usePageMeta({
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: to('/services'),
  })

  const { services, projects, projectCategories, loading, error, reload } = usePortfolioContent()
  const categoryLabel = (categoryId: string) =>
    projectCategories.find((category) => category.id === categoryId)?.label ?? categoryId

  return (
    <>
      <PageHeader
        index="02"
        eyebrow={t('eyebrow')}
        title={
          <>
            {t('titleBefore')}{' '}
            <em className="font-light italic text-accent">{t('titleEmphasis')}</em>
          </>
        }
        description={t('description')}
      />

      <section className="border-b border-line py-16 sm:py-24">
        <Container>
          {loading ? (
            <div aria-busy="true" className="space-y-12">
              <span className="sr-only">{t('loading')}</span>
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-48 animate-pulse border border-line bg-surface" />
              ))}
            </div>
          ) : null}

          {!loading && error ? (
            <div role="alert" className="border border-line bg-surface p-6">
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
            services.length > 0 ? (
              <div className="space-y-16 sm:space-y-20">
                {services.map((service, index) => (
                  <article
                    key={service.id}
                    id={service.id}
                    className="group scroll-mt-28 border-b border-line pb-16 last:border-b-0 last:pb-0"
                  >
                    <Reveal
                      variant={index % 2 === 0 ? 'slide-left' : 'slide-right'}
                      className="grid gap-8 lg:grid-cols-12 lg:gap-10"
                    >
                      <div className="lg:col-span-5">
                        <SectionLabel index={service.number}>{t('serviceLabel')}</SectionLabel>
                        <h2 className="mt-5 font-display text-3xl font-semibold leading-[1.0] tracking-[-0.03em] text-ink transition-colors duration-200 group-hover:text-accent sm:text-[2.6rem]">
                          {service.title}
                        </h2>
                        <p className="mt-4 text-base leading-relaxed text-ink-soft">
                          {service.summary}
                        </p>
                        <ButtonLink
                          to={to('/contact')}
                          size="sm"
                          icon={ArrowRight}
                          className="mt-6"
                        >
                          {t('discuss')}
                        </ButtonLink>
                      </div>

                      <div className="lg:col-span-4">
                        <h3 className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                          <span aria-hidden className="h-1 w-1 bg-accent" />
                          {t('includes')}
                        </h3>
                        <ul className="mt-4 space-y-3">
                          {service.deliverables.map((item) => (
                            <li
                              key={item}
                              className="flex gap-3 text-[0.95rem] leading-snug text-ink"
                            >
                              <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-accent" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="lg:col-span-3">
                        <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                          {t('relatedWork')}
                        </h3>
                        <ul className="mt-4 space-y-3">
                          {service.relatedProjectSlugs.map((slug) => {
                            const project = projects.find(
                              (item) => item.slug === slug || item.sourceSlug === slug,
                            )
                            if (!project) {
                              return null
                            }
                            return (
                              <li key={slug}>
                                <Link
                                  to={to(`/projects/${project.slug}`)}
                                  className="tick-frame group/link block border border-line bg-surface p-3.5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-ink/55"
                                >
                                  <span className="block font-display text-base font-semibold leading-snug text-ink transition-colors group-hover/link:text-accent">
                                    {project.title}
                                  </span>
                                  <span className="mt-1.5 block font-mono text-[9.5px] uppercase tracking-[0.13em] text-muted">
                                    {categoryLabel(project.category)}
                                  </span>
                                </Link>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    </Reveal>
                  </article>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-line-strong bg-surface p-8">
                <p className="font-semibold text-ink">{t('emptyTitle')}</p>
                <p className="mt-2 text-sm text-ink-soft">{t('emptyDesc')}</p>
              </div>
            )
          ) : null}
        </Container>
      </section>

      <section className="relative overflow-hidden border-b border-deep-line bg-deep py-16 text-deep-ink sm:py-24">
        <div aria-hidden className="blueprint-grid pointer-events-none absolute inset-0" />
        <Container className="relative">
          <div className="max-w-2xl">
            <SectionLabel index="02.1" tone="light">
              {t('processLabel')}
            </SectionLabel>
            <h2 className="mt-5 font-display text-3xl font-semibold leading-[0.98] tracking-[-0.03em] text-deep-ink sm:text-4xl lg:text-5xl">
              {t('processTitleBefore')}{' '}
              <em className="font-light italic text-gold">{t('processTitleEmphasis')}</em>{' '}
              {t('processTitleAfter')}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-deep-ink/70">{t('processDesc')}</p>
          </div>

          <ol className="mt-11 grid gap-px border border-deep-line bg-deep-line sm:grid-cols-2 lg:grid-cols-3">
            {processSteps.map((step, index) => (
              <li
                key={step.number}
                className="bg-deep transition-colors duration-200 hover:bg-deep-soft"
              >
                <Reveal delay={(index % 3) * 0.06} className="h-full p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-gold">
                      {step.number}
                    </span>
                    <span aria-hidden className="h-px flex-1 bg-deep-line" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.015em] text-deep-ink">
                    {t(`process${index + 1}Title`)}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-deep-ink/70">
                    {t(`process${index + 1}Desc`)}
                  </p>
                </Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <ContactCta />
    </>
  )
}
