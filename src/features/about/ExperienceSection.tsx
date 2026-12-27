import { Container } from '@/components/ui/Container'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'

function formatMonth(value: string | null): string {
  if (!value) {
    return 'Present'
  }
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function ExperienceSection() {
  const { experiences, loading, error, reload } = usePortfolioContent()

  return (
    <section aria-labelledby="experience-heading" className="border-b border-line py-16 sm:py-24">
      <Container>
        <SectionLabel index="01.3">Experience</SectionLabel>
        <h2
          id="experience-heading"
          className="mt-5 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink sm:text-4xl"
        >
          Roles and <em className="font-light italic text-accent">work history.</em>
        </h2>

        {loading ? (
          <div aria-busy="true" className="mt-8 space-y-4">
            <span className="sr-only">Loading experience…</span>
            <div className="h-28 animate-pulse border border-line bg-surface" />
            <div className="h-28 animate-pulse border border-line bg-surface" />
          </div>
        ) : null}

        {!loading && error ? (
          <div role="alert" className="mt-8 border border-line bg-surface p-6">
            <p className="font-semibold text-ink">Experience is unavailable</p>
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
          experiences.length > 0 ? (
            <ol className="mt-8 space-y-4">
              {experiences.map((experience, index) => (
                <li
                  key={`${experience.organization}-${experience.startDate}-${index}`}
                  className="border border-line bg-surface p-6 sm:p-7"
                >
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
                    <p className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      {formatMonth(experience.startDate)} —{' '}
                      {experience.isCurrent ? 'Present' : formatMonth(experience.endDate)}
                    </p>
                  </div>
                  {experience.description ? (
                    <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-soft">
                      {experience.description}
                    </p>
                  ) : null}
                  {experience.technologies.length > 0 ? (
                    <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies">
                      {experience.technologies.map((technology) => (
                        <li
                          key={technology}
                          className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[10px] text-muted"
                        >
                          {technology}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-8 border border-dashed border-line-strong bg-surface p-8">
              <p className="font-semibold text-ink">No experience entries published yet.</p>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
                Verified roles added from the admin experience manager will appear here. No
                placeholder jobs or fabricated dates are shown.
              </p>
            </div>
          )
        ) : null}
      </Container>
    </section>
  )
}
