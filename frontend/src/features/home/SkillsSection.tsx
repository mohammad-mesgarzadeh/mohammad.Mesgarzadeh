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
      {srcSet ? <source type="image/webp" srcSet={srcSet} sizes="22px" /> : null}
      <img
        src={logo}
        alt=""
        width={22}
        height={22}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain transition-transform duration-300 group-hover/skill:scale-110"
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
      <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-45" />
      <Container className="relative">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="max-w-2xl lg:col-span-7">
            <SectionLabel index="04">{t('home:skillsEyebrow')}</SectionLabel>
            <h2
              id="skills-heading"
              className="mt-5 font-display text-4xl font-semibold leading-[0.94] tracking-[-0.035em] text-ink sm:text-5xl lg:text-6xl"
            >
              {t('home:skillsTitle')}{' '}
              <em className="font-light italic text-accent">{t('home:skillsTitleEmphasis')}</em>
              {t('home:skillsTitleAfter')}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink-soft">{t('home:skillsLead')}</p>
          </div>
          <div aria-hidden className="hidden justify-self-end lg:col-span-5 lg:block">
            <div className="h-14 w-14 border-b-2 border-e-2 border-accent/60" />
          </div>
        </div>

        {loading ? (
          <div aria-busy="true" className="mt-12 grid gap-8 lg:grid-cols-3">
            <span className="sr-only">{t('home:loadingSkills')}</span>
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-72 animate-pulse border border-line bg-paper" />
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
            <div className="mt-14 grid gap-10 lg:grid-cols-3 lg:gap-0">
              {skillGroups.map((group, index) => (
                <Reveal
                  key={group.id}
                  delay={index * 0.08}
                  className="group/group border-t-2 border-ink/80 pt-5 lg:border-t-0 lg:border-s lg:border-line lg:px-7 lg:pt-2 lg:first:border-s-0 lg:first:ps-0 lg:last:pe-0"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-[10.5px] font-semibold tracking-[0.16em] text-accent">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted/70"
                    >
                      {String(group.skills.length).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
                    {group.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{group.description}</p>
                  <ul className="mt-6 grid grid-cols-2 gap-x-4">
                    {group.skills.map((skill) => (
                      <li
                        key={skill.name}
                        className="group/skill flex items-center gap-2.5 border-t border-line/80 py-2.5"
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center border border-line bg-logo-tile p-1.5 transition-colors duration-200 group-hover/skill:border-accent/60">
                          {skill.logo ? (
                            <SkillLogo logo={skill.logo} />
                          ) : (
                            <span
                              aria-hidden
                              className="font-mono text-[9px] font-semibold text-ink-soft"
                            >
                              {skill.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </span>
                        <span className="truncate text-[13px] font-semibold text-ink">
                          {skill.name}
                        </span>
                      </li>
                    ))}
                  </ul>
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
