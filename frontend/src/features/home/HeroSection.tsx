import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Github, Linkedin, Mail } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { useLocale } from '@/i18n/LocaleProvider'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { getProjectImageSrcSet, getWorkspaceImageSrcSet } from '@/lib/responsiveImages'

export function HeroSection() {
  const { projects, loading: projectsLoading, profile, socialLinks } = usePortfolioContent()
  const { t } = useTranslation(['home', 'common', 'projects'])
  const { to } = useLocale()
  const heroProject = projects.find((project) => project.slug === 'taskflow') ?? projects[0]
  const github = socialLinks.find((link) => link.platform === 'github')?.url
  const linkedin = socialLinks.find((link) => link.platform === 'linkedin')?.url
  const emailLink = socialLinks.find((link) => link.platform === 'email')?.url
  const heroSrcSet = heroProject
    ? getProjectImageSrcSet(heroProject.image, heroProject.imageWidth)
    : undefined
  const workspaceSrcSet = getWorkspaceImageSrcSet(profile.avatarUrl)
  const disciplineItems = [
    t('discipline1'),
    t('discipline2'),
    t('discipline3'),
    t('discipline4'),
    t('discipline5'),
  ]

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-60" />
        <div
          aria-hidden
          className="pointer-events-none absolute -end-24 top-16 h-72 w-72 rounded-full bg-gold/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -start-24 bottom-0 h-64 w-64 rounded-full bg-accent-bright/10 blur-3xl"
        />

        <Container className="relative pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20">
          <div className="grid items-end gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-7">
              <p className="hero-enter flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted">
                <span className="inline-flex items-center gap-2 text-ink">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-accent-bright" />
                  {profile.professionalTitle}
                </span>
                <span aria-hidden>/</span>
                <span>{profile.location || '—'}</span>
                <span aria-hidden>/</span>
                <span>{t('portfolio')}</span>
              </p>

              <h1 className="mt-6 font-display text-[clamp(2.8rem,6.6vw,5.4rem)] font-semibold leading-[0.92] tracking-[-0.04em] text-ink">
                {t('heroTitleBefore')}{' '}
                <em className="font-light italic text-accent">{t('heroTitleEmphasis')}</em>
                {t('heroTitleAfter', { defaultValue: '' }) !== t('heroTitleBefore') ? (
                  <> {t('heroTitleAfter')}</>
                ) : null}
              </h1>

              <p className="mt-7 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                {profile.shortBio}
              </p>

              <div
                className="hero-enter mt-8 flex flex-wrap items-center gap-3"
                style={{ animationDelay: '0.16s' }}
              >
                <ButtonLink to={to('/projects')} size="lg" icon={ArrowRight}>
                  {t('heroViewWork')}
                </ButtonLink>
                <ButtonLink to={to('/contact')} variant="outline" size="lg" icon={ArrowRight}>
                  {t('heroStartProject')}
                </ButtonLink>
              </div>

              <div
                className="hero-enter mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-5"
                style={{ animationDelay: '0.24s' }}
              >
                {github ? (
                  <a
                    href={github}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent"
                  >
                    <Github aria-hidden className="size-4" strokeWidth={1.9} />
                    GitHub
                    <ArrowUpRight aria-hidden className="size-3.5 flip-rtl" />
                    <span className="sr-only">({t('common:opensInNewTab')})</span>
                  </a>
                ) : null}
                {linkedin ? (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent"
                  >
                    <Linkedin aria-hidden className="size-4" strokeWidth={1.9} />
                    LinkedIn
                    <ArrowUpRight aria-hidden className="size-3.5 flip-rtl" />
                    <span className="sr-only">({t('common:opensInNewTab')})</span>
                  </a>
                ) : null}
                {emailLink ? (
                  <a
                    href={emailLink}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent"
                  >
                    <Mail aria-hidden className="size-4" strokeWidth={1.9} />
                    {t('common:email')}
                  </a>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-5">
              {projectsLoading ? (
                <div aria-busy="true" className="mx-auto max-w-[520px] lg:max-w-none">
                  <span className="sr-only">{t('loadingFeaturedProject')}</span>
                  <div className="border border-line bg-surface">
                    <div className="flex items-center gap-1.5 border-b border-line bg-paper-deep px-3.5 py-2.5">
                      <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-line-strong" />
                      <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-line-strong" />
                      <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-line-strong" />
                      <span
                        aria-hidden
                        className="ms-2 h-2 w-28 animate-pulse rounded-sm bg-line"
                      />
                    </div>
                    <div className="aspect-[16/11] w-full animate-pulse bg-paper-deep" />
                    <div className="flex items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-4 w-32 animate-pulse rounded-sm bg-paper-deep" />
                        <div className="h-3 w-48 animate-pulse rounded-sm bg-paper-deep" />
                      </div>
                      <div className="h-9 w-9 shrink-0 animate-pulse rounded-[var(--radius)] bg-paper-deep" />
                    </div>
                  </div>
                  <div className="mt-6 flex items-center gap-3.5">
                    <div className="h-[61px] w-[92px] animate-pulse bg-paper-deep" />
                    <div className="space-y-2">
                      <div className="h-2.5 w-32 animate-pulse rounded-sm bg-paper-deep" />
                      <div className="h-2.5 w-24 animate-pulse rounded-sm bg-paper-deep" />
                    </div>
                  </div>
                </div>
              ) : heroProject ? (
                <div className="mx-auto max-w-[520px] lg:max-w-none">
                  <figure className="relative border border-ink/80 bg-surface shadow-[10px_10px_0_0_var(--accent-bright)] rtl:shadow-[-10px_10px_0_0_var(--accent-bright)]">
                    <div className="flex items-center gap-1.5 border-b border-ink/60 bg-paper-deep px-3.5 py-2.5">
                      <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-accent-bright" />
                      <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-gold" />
                      <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-forest" />
                      <span className="ms-2 min-w-0 truncate font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted">
                        {t('heroFeaturedProject', { slug: heroProject.slug })}
                      </span>
                    </div>
                    <div className="overflow-hidden">
                      <img
                        src={heroProject.image}
                        srcSet={heroSrcSet}
                        sizes="(min-width: 1024px) 470px, (min-width: 640px) 520px, calc(100vw - 40px)"
                        alt={heroProject.imageAlt}
                        width={heroProject.imageWidth}
                        height={heroProject.imageHeight}
                        loading="eager"
                        {...({ fetchpriority: 'high' } as Record<string, string>)}
                        decoding="async"
                        className="aspect-[16/11] w-full object-cover object-left-top"
                      />
                    </div>
                    <figcaption className="flex items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-base font-semibold text-ink">
                          {heroProject.title}
                        </p>
                        <p className="truncate text-xs text-muted">{heroProject.description}</p>
                      </div>
                      <Link
                        to={to(`/projects/${heroProject.slug}`)}
                        aria-label={t('common:viewProjectDetails', { title: heroProject.title })}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                      >
                        <ArrowUpRight aria-hidden className="size-4 flip-rtl" strokeWidth={2} />
                      </Link>
                    </figcaption>
                  </figure>

                  <div className="mt-6 flex items-center gap-3.5">
                    <div className="relative shrink-0">
                      <div
                        aria-hidden
                        className="absolute -bottom-1.5 -end-1.5 h-full w-full bg-gold"
                      />
                      <picture className="relative block">
                        {workspaceSrcSet ? (
                          <source type="image/webp" srcSet={workspaceSrcSet} sizes="92px" />
                        ) : null}
                        <img
                          src={profile.avatarUrl ?? undefined}
                          alt={t('workspaceAlt', { name: profile.fullName })}
                          width={400}
                          height={266}
                          loading="lazy"
                          decoding="async"
                          className="h-auto w-[92px] border border-ink/70 object-cover"
                        />
                      </picture>
                    </div>
                    <p className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.13em] text-muted">
                      {t('common:basedIn', { location: profile.location || '—' })}
                      <br />
                      <span className="text-ink">{t('common:buildingLine')}</span>
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </Container>
      </section>

      <div className="border-b border-line bg-ink text-paper">
        <Container className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-paper/75">
            {disciplineItems.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span aria-hidden className="h-1 w-1 rounded-full bg-accent-bright" />
                {item}
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </>
  )
}
