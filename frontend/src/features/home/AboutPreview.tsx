import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Download } from 'lucide-react'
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
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <SectionLabel index="01">{t('home:aboutEyebrow')}</SectionLabel>
            <h2
              id="about-heading"
              className="mt-5 font-display text-4xl font-semibold leading-[0.94] tracking-[-0.035em] text-ink sm:text-5xl lg:text-6xl"
            >
              {t('home:aboutTitle')}{' '}
              <em className="font-light italic text-accent">{t('home:aboutTitleEmphasis')}</em>
              {t('home:aboutTitleAfter')}
            </h2>
          </div>
          <p className="hidden max-w-[15rem] shrink-0 border-s border-line ps-4 font-mono text-[10px] uppercase leading-relaxed tracking-[0.16em] text-muted lg:block">
            <span className="registration-mark me-2 inline-block align-middle" />
            {profile.professionalTitle}
          </p>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <Reveal>
              <p className="drop-cap text-[1.05rem] leading-[1.8] text-ink-soft sm:text-lg">
                {profile.shortBio}
              </p>
              {profile.biography ? (
                <p className="mt-5 border-s-2 border-accent/50 ps-5 text-base leading-relaxed text-ink-soft">
                  {profile.biography}
                </p>
              ) : null}
            </Reveal>

            <Reveal delay={0.08}>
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
            </Reveal>

            <div className="mt-10 border-t border-line">
              {principles.map((principle, index) => (
                <Reveal key={principle.number} delay={index * 0.06}>
                  <div className="group grid gap-3 border-b border-line py-5 transition-colors duration-300 hover:bg-surface sm:grid-cols-[4.5rem_1fr_1.2fr] sm:items-baseline sm:gap-6">
                    <span className="font-mono text-[11px] font-semibold tracking-[0.12em] text-accent">
                      {principle.number}
                    </span>
                    <h3 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink transition-transform duration-300 group-hover:translate-x-1 sm:text-2xl rtl:group-hover:-translate-x-1">
                      {principle.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-soft">{principle.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <Reveal variant="scale">
              <figure className="relative">
                <div aria-hidden className="absolute -bottom-4 -end-4 h-full w-full bg-gold" />
                <div className="tick-frame relative overflow-hidden border border-ink/75 bg-surface">
                  {profile.avatarUrl ? (
                    <picture className="block">
                      {workspaceSrcSet ? (
                        <source
                          type="image/webp"
                          srcSet={workspaceSrcSet}
                          sizes="(min-width: 1024px) 460px, (min-width: 640px) 560px, calc(100vw - 52px)"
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
                  <span
                    aria-hidden
                    className="absolute bottom-3 start-3 border border-ink/60 bg-paper/95 px-2 py-1 font-mono text-[8.5px] uppercase tracking-[0.16em] text-ink"
                  >
                    {profile.location || '—'}
                  </span>
                </div>
                <figcaption className="mt-5 font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-muted">
                  {t('common:workspaceCaption')}
                </figcaption>
              </figure>
            </Reveal>

            <Reveal delay={0.1}>
              <dl className="mt-8 divide-y divide-line border-y border-line">
                <div className="grid grid-cols-[6.5rem_1fr] gap-4 py-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                    {t('home:aboutRole')}
                  </dt>
                  <dd className="text-sm font-semibold text-ink">{profile.professionalTitle}</dd>
                </div>
                <div className="grid grid-cols-[6.5rem_1fr] gap-4 py-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                    {t('home:aboutLocation')}
                  </dt>
                  <dd className="text-sm font-semibold text-ink">{profile.location || '—'}</dd>
                </div>
                <div className="grid grid-cols-[6.5rem_1fr] gap-4 py-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                    {t('home:aboutFindMe')}
                  </dt>
                  <dd className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm font-semibold">
                    <Link
                      to={to('/projects')}
                      className="link-sweep inline-flex items-center gap-1 text-ink transition-colors hover:text-accent"
                    >
                      {t('home:aboutProjects')}
                      <ArrowUpRight aria-hidden className="size-3.5 flip-rtl" />
                    </Link>
                    {github ? (
                      <a
                        href={github}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="link-sweep inline-flex items-center gap-1 text-ink transition-colors hover:text-accent"
                      >
                        GitHub
                        <ArrowUpRight aria-hidden className="size-3.5 flip-rtl" />
                        <span className="sr-only"> ({t('common:opensInNewTab')})</span>
                      </a>
                    ) : null}
                    {linkedin ? (
                      <a
                        href={linkedin}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="link-sweep inline-flex items-center gap-1 text-ink transition-colors hover:text-accent"
                      >
                        LinkedIn
                        <ArrowUpRight aria-hidden className="size-3.5 flip-rtl" />
                        <span className="sr-only"> ({t('common:opensInNewTab')})</span>
                      </a>
                    ) : null}
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  )
}
