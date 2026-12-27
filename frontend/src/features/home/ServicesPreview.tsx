import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { cn } from '@/lib/classNames'

export function ServicesPreview() {
  const { services, loading, error, reload } = usePortfolioContent()

  return (
    <section
      aria-labelledby="services-heading"
      className="border-b border-forest bg-forest text-forest-ink"
    >
      <Container className="py-20 sm:py-28">
        <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <SectionLabel index="02" tone="light">
              Services
            </SectionLabel>
            <h2
              id="services-heading"
              className="mt-5 font-display text-4xl font-semibold leading-[0.96] tracking-[-0.03em] text-forest-ink sm:text-5xl lg:text-6xl"
            >
              How I can <em className="font-light italic text-gold">help.</em>
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-forest-ink/75">
              From focused websites to interactive dashboards, I care about the front-end details
              that make a product clear, fast, and comfortable to use.
            </p>
          </div>
          <ButtonLink to="/services" variant="outlineLight" icon={ArrowRight}>
            Explore services
          </ButtonLink>
        </div>

        {loading ? (
          <div aria-busy="true" className="mt-12 grid border-t border-forest-ink/15 md:grid-cols-3">
            <span className="sr-only">Loading services…</span>
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-56 animate-pulse border-b border-forest-ink/15 md:border-b-0 md:border-r"
              />
            ))}
          </div>
        ) : null}

        {!loading && error ? (
          <div
            role="alert"
            className="mt-10 rounded border border-forest-ink/25 p-6 text-forest-ink"
          >
            <p className="font-semibold">Services are unavailable</p>
            <p className="mt-1 text-sm text-forest-ink/75">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 rounded-[var(--radius)] border border-forest-ink/35 px-3 py-1.5 text-sm font-semibold hover:bg-forest-ink hover:text-forest"
            >
              Try again
            </button>
          </div>
        ) : null}

        {!loading && !error ? (
          services.length > 0 ? (
            <div className="mt-12 grid border-t border-forest-ink/15 md:grid-cols-3">
              {services.map((service, index) => {
                const isFirst = index === 0
                const isLast = index === services.length - 1
                const spacing =
                  isFirst && isLast
                    ? 'md:px-0'
                    : isFirst
                      ? 'md:pr-7 md:pl-0'
                      : isLast
                        ? 'md:pr-0 md:pl-7'
                        : 'md:px-7'
                return (
                <Reveal
                  key={service.id}
                  delay={index * 0.08}
                  className={cn(
                    'border-forest-ink/15 py-8 md:py-9',
                    spacing,
                    isLast
                      ? 'border-b-0 md:border-r-0'
                      : 'border-b md:border-b-0 md:border-r',
                  )}
                >
                  <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-gold">
                    {service.number}
                  </p>
                  <h3 className="mt-4 font-display text-[1.65rem] font-semibold leading-[1.05] tracking-[-0.02em] text-forest-ink">
                    {service.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-forest-ink/75">
                    {service.summary}
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {service.deliverables.slice(0, 3).map((item) => (
                      <li
                        key={item}
                        className="flex gap-2.5 text-sm leading-snug text-forest-ink/85"
                      >
                        <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </Reveal>
                )
              })}
            </div>
          ) : (
            <p className="mt-10 rounded border border-forest-ink/25 p-6 text-sm text-forest-ink/80">
              No active services are published yet.
            </p>
          )
        ) : null}
      </Container>
    </section>
  )
}
