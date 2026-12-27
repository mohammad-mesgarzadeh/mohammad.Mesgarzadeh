import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { ContactCta } from '@/features/home/ContactCta'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { PageHeader } from '@/components/ui/PageHeader'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { processSteps } from '@/data/services'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { usePageMeta } from '@/lib/seo'

export function ServicesPage() {
  usePageMeta({
    title: 'Services',
    description:
      'Frontend development services from Mohammad Mesgarzadeh: responsive websites, web applications and dashboards, and e-commerce interfaces.',
    path: '/services',
  })

  const { services, projects, projectCategories, loading, error, reload } = usePortfolioContent()
  const categoryLabel = (categoryId: string) =>
    projectCategories.find((category) => category.id === categoryId)?.label ?? categoryId

  return (
    <>
      <PageHeader
        index="02"
        eyebrow="Services"
        title={
          <>
            Front-end work, <em className="font-light italic text-accent">end to end.</em>
          </>
        }
        description="I help turn designs and product ideas into responsive, accessible web interfaces — from marketing sites to dashboards and storefronts."
      />

      <section className="border-b border-line py-16 sm:py-24">
        <Container>
          {loading ? (
            <div aria-busy="true" className="space-y-12">
              <span className="sr-only">Loading services…</span>
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-48 animate-pulse border border-line bg-surface" />
              ))}
            </div>
          ) : null}

          {!loading && error ? (
            <div role="alert" className="border border-line bg-surface p-6">
              <p className="font-semibold text-ink">Services are unavailable</p>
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
            services.length > 0 ? (
              <div className="space-y-16 sm:space-y-20">
                {services.map((service) => (
                  <article
                    key={service.id}
                    id={service.id}
                    className="grid scroll-mt-28 gap-8 border-b border-line pb-16 last:border-b-0 last:pb-0 lg:grid-cols-12 lg:gap-10"
                  >
                    <div className="lg:col-span-5">
                      <SectionLabel index={service.number}>Service</SectionLabel>
                      <h2 className="mt-5 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink sm:text-4xl">
                        {service.title}
                      </h2>
                      <p className="mt-4 text-base leading-relaxed text-ink-soft">
                        {service.summary}
                      </p>
                      <ButtonLink to="/contact" size="sm" icon={ArrowRight} className="mt-6">
                        Discuss a project
                      </ButtonLink>
                    </div>

                    <div className="lg:col-span-4">
                      <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                        What this can include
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
                        Related work
                      </h3>
                      <ul className="mt-4 space-y-3">
                        {service.relatedProjectSlugs.map((slug) => {
                          const project = projects.find((item) => item.slug === slug)
                          if (!project) {
                            return null
                          }
                          return (
                            <li key={slug}>
                              <Link
                                to={`/projects/${project.slug}`}
                                className="group block border border-line bg-surface p-3.5 transition-colors hover:border-ink/50"
                              >
                                <span className="block font-display text-base font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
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
                  </article>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-line-strong bg-surface p-8">
                <p className="font-semibold text-ink">No active services published yet.</p>
                <p className="mt-2 text-sm text-ink-soft">
                  Active services from the admin will appear here.
                </p>
              </div>
            )
          ) : null}
        </Container>
      </section>

      <section className="border-b border-line bg-paper-deep py-16 sm:py-24">
        <Container>
          <div className="max-w-2xl">
            <SectionLabel index="02.1">Process</SectionLabel>
            <h2 className="mt-5 font-display text-3xl font-semibold leading-[0.98] tracking-[-0.03em] text-ink sm:text-4xl lg:text-5xl">
              A clear way to <em className="font-light italic text-accent">work</em> together.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink-soft">
              Every project is different, but a simple structure keeps the work focused and the
              expectations clear from the first conversation onward.
            </p>
          </div>

          <ol className="mt-11 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {processSteps.map((step, index) => (
              <li key={step.number} className="bg-paper">
                <Reveal delay={(index % 3) * 0.06} className="h-full p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-accent">
                      {step.number}
                    </span>
                    <span aria-hidden className="h-px flex-1 bg-line" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.015em] text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{step.description}</p>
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
