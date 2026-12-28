import { useTranslation } from 'react-i18next'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { getSkillLogoSrcSet } from '@/lib/responsiveImages'

function SkillLogo({ logo }: { logo: string }) {
  const srcSet = getSkillLogoSrcSet(logo)
  return (
    <picture className="flex h-full w-full items-center justify-center">
      {srcSet ? <source type="image/webp" srcSet={srcSet} sizes="24px" /> : null}
      <img
        src={logo}
        alt=""
        width={24}
        height={24}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-110"
      />
    </picture>
  )
}

export function SkillsSection() {
  const { skillGroups, loading, error, reload } = usePortfolioContent()
  const { t } = useTranslation(['home', 'common'])

  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="defer-render relative overflow-hidden border-b border-line bg-paper-deep py-20 sm:py-28"
    >
      <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-50" />
      <Container className="relative">
        <div className="max-w-2xl">
          <SectionLabel index="04">{t('home:skillsEyebrow')}</SectionLabel>
          <h2
            id="skills-heading"
            className="mt-5 font-display text-4xl font-semibold leading-[0.96] tracking-[-0.03em] text-ink sm:text-5xl lg:text-6xl"
          >
            {t('home:skillsTitle')}{' '}
            <em className="font-light italic text-accent">{t('home:skillsTitleEmphasis')}</em>
            {t('home:skillsTitleAfter')}
          </h2>
          <p className="mt-5 text-base leading-relaxed text-ink-soft">{t('home:skillsLead')}</p>
        </div>

        {loading ? (
          <div
            aria-busy="true"
            className="mt-12 grid gap-px border border-line bg-line lg:grid-cols-3"
          >
            <span className="sr-only">{t('home:loadingSkills')}</span>
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-56 animate-pulse bg-paper" />
            ))}
          </div>
        ) : null}

        {!loading && error ? (
          <div role="alert" className="mt-10 border border-line bg-surface p-6">
            <p className="font-semibold text-ink">{t('home:skillsUnavailable')}</p>
            <p className="mt-1 text-sm text-ink-soft">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 rounded-[var(--radius)] border border-line px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:border-ink"
            >
              {t('common:tryAgain')}
            </button>
          </div>
        ) : null}

        {!loading && !error ? (
          skillGroups.length > 0 ? (
            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {skillGroups.map((group, index) => (
                <Reveal
                  key={group.id}
                  delay={index * 0.07}
                  className="tick-frame border border-line bg-surface"
                >
                  <div className="flex items-center gap-3 border-b border-line px-6 py-4">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
                      {group.title}
                    </h3>
                  </div>
                  <div className="px-6 py-5">
                    <p className="text-sm text-muted">{group.description}</p>
                    <ul className="mt-6 space-y-2.5">
                      {group.skills.map((skill) => (
                        <li
                          key={skill.name}
                          className="group flex items-center gap-3 border-b border-line/70 pb-2.5 last:border-b-0 last:pb-0"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-line bg-logo-tile p-1.5 transition-colors duration-200 group-hover:border-accent/50">
                            {skill.logo ? (
                              <SkillLogo logo={skill.logo} />
                            ) : (
                              <span
                                aria-hidden
                                className="font-mono text-[10px] font-semibold text-ink-soft"
                              >
                                {skill.name.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                          </span>
                          <span className="text-sm font-semibold text-ink">{skill.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="mt-10 border border-dashed border-line-strong bg-surface p-8 text-sm text-ink-soft">
              {t('home:noSkills')}
            </p>
          )
        ) : null}
      </Container>
    </section>
  )
}
