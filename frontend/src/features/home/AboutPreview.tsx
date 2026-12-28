import { Link } from 'react-router'
import { ArrowRight, Download } from 'lucide-react'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { principles } from '@/data/profile'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { getWorkspaceImageSrcSet } from '@/lib/responsiveImages'
import { useTranslation } from 'react-i18next'
import { useLocale } from '@/i18n/LocaleProvider'

export function AboutPreview() {
  const { profile, socialLinks } = usePortfolioContent()
  const { t } = useTranslation(['home', 'about', 'common', 'navigation', 'projects'])
  const { to } = useLocale()
  const github = socialLinks.find((link) => link.platform === 'github')?.url
  const linkedin = socialLinks.find((link) => link.platform === 'linkedin')?.url
  const workspaceSrcSet = getWorkspaceImageSrcSet(profile.avatarUrl)

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="defer-render border-b border-line py-20 sm:py-28"
    >
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <SectionLabel index="01">{t('home:aboutEyebrow')}</SectionLabel>
            <h2
              id="about-heading"
              className="mt-5 font-display text-4xl font-semibold leading-[0.98] tracking-[-0.03em] text-ink sm:text-5xl"
            >
              {t('home:aboutTitle')}{' '}
              <em className="font-light italic text-accent">{t('home:aboutTitleEmphasis')}</em>
              {t('home:aboutTitleAfter')}
            </h2>
            <p className="mt-6 leading-relaxed text-ink-soft">{profile.shortBio}</p>
            {profile.biography ? (
              <p className="mt-4 leading-relaxed text-ink-soft">{profile.biography}</p>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink to={to('/about')} icon={ArrowRight}>
                {t('common:moreAboutMe')}
              </ButtonLink>
              {profile.resumeUrl ? (
                <ButtonLink
                  href={profile.resumeUrl}
                  variant="outline"
                  icon={Download}
                  iconPosition="left"
                  externalHint={t('common:opensInNewTab')}
                >
                  {t('common:resume')}
                </ButtonLink>
              ) : null}
            </div>
          </div>

          <div className="lg:col-span-7">
            <Reveal>
              <div className="grid gap-8 sm:grid-cols-5 sm:items-end">
                <figure className="sm:col-span-2">
                  <div className="relative me-3 mb-3">
                    <div aria-hidden className="absolute -bottom-3 -end-3 h-full w-full bg-gold" />
                    <div className="tick-frame relative overflow-hidden border border-ink/70 bg-surface">
                      {profile.avatarUrl ? (
                        <picture className="block">
                          {workspaceSrcSet ? (
                            <source
                              type="image/webp"
                              srcSet={workspaceSrcSet}
                              sizes="(min-width: 1024px) 260px, (min-width: 640px) 280px, calc(100vw - 52px)"
                            />
                          ) : null}
                          <img
                            src={profile.avatarUrl}
                            alt={t('home:workspaceAlt', { name: profile.fullName })}
                            width={400}
                            height={266}
                            loading="lazy"
                            decoding="async"
                            className="h-auto w-full object-cover"
                          />
                        </picture>
                      ) : null}
                    </div>
                  </div>
                  <figcaption className="mt-4 font-mono text-[10px] uppercase leading-relaxed tracking-[0.13em] text-muted">
                    {t('common:workspaceCaption')}
                  </figcaption>
                </figure>

                <dl className="space-y-4 sm:col-span-3">
                  <div className="border-b border-line pb-4">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                      {t('home:aboutRole')}
                    </dt>
                    <dd className="mt-1.5 text-base font-semibold text-ink">
                      {profile.professionalTitle}
                    </dd>
                  </div>
                  <div className="border-b border-line pb-4">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                      {t('home:aboutLocation')}
                    </dt>
                    <dd className="mt-1.5 text-base font-semibold text-ink">
                      {profile.location || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                      {t('home:aboutFindMe')}
                    </dt>
                    <dd className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
                      <Link
                        to={to('/projects')}
                        className="text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
                      >
                        {t('home:aboutProjects')}
                      </Link>
                      {github ? (
                        <a
                          href={github}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
                        >
                          GitHub
                          <span className="sr-only"> ({t('common:opensInNewTab')})</span>
                        </a>
                      ) : null}
                      {linkedin ? (
                        <a
                          href={linkedin}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
                        >
                          LinkedIn
                          <span className="sr-only"> ({t('common:opensInNewTab')})</span>
                        </a>
                      ) : null}
                    </dd>
                  </div>
                </dl>
              </div>
            </Reveal>

            <div className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-3">
              {principles.map((principle, index) => (
                <Reveal key={principle.number} delay={index * 0.07} className="bg-paper p-5">
                  <p className="inline-flex h-7 min-w-7 items-center justify-center border border-accent/40 bg-accent-soft px-1.5 font-mono text-[10.5px] font-semibold tracking-[0.1em] text-accent">
                    {principle.number}
                  </p>
                  <h3 className="mt-4 font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                    {principle.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {principle.description}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
