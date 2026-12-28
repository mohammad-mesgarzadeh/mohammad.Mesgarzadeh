import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Github, Linkedin, Mail } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { Magnetic } from '@/components/motion/Magnetic'
import { HeroBlueprint } from '@/features/home/HeroBlueprint'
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
  const workspaceSrcSet = getWorkspaceImageSrcSet(profile.avatarUrl)
  const heroSrcSet = heroProject
    ? getProjectImageSrcSet(heroProject.image, heroProject.imageWidth)
    : undefined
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
        <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-70" />
        <div
          aria-hidden
          className="pointer-events-none absolute -end-32 top-24 h-80 w-80 rounded-full bg-blueprint/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -start-24 bottom-0 h-64 w-64 rounded-full bg-accent-bright/10 blur-3xl"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute end-4 top-32 hidden select-none font-mono text-[10px] uppercase tracking-[0.32em] text-muted/45 [writing-mode:vertical-rl] xl:block"
        >
          {profile.professionalTitle}
        </span>

        <Container className="relative pb-16 pt-10 sm:pb-20 sm:pt-14 lg:pb-24 lg:pt-20">
          <div className="hero-enter flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line pb-4 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-muted">
            <span className="inline-flex items-center gap-2.5 text-ink">
              <span aria-hidden className="beacon" />
              {profile.professionalTitle}
            </span>
            <span className="hidden items-center gap-6 sm:flex">
              <span>{profile.location || '—'}</span>
              <span aria-hidden className="h-px w-8 bg-line-strong" />
              <span>{t('portfolio')}</span>
            </span>
          </div>

          <div className="mt-10 grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-7">
              <h1 className="font-display text-[clamp(2.85rem,6.9vw,6rem)] font-semibold leading-[0.9] tracking-[-0.045em] text-ink">
                <span className="hero-mask">
                  <span className="hero-line" style={{ '--hero-delay': '0.04s' } as CSSProperties}>
                    {t('heroTitleBefore')}
                  </span>
                </span>
                <span className="hero-mask">
                  <span
                    className="hero-line font-light italic text-accent"
                    style={{ '--hero-delay': '0.14s' } as CSSProperties}
                  >
                    {t('heroTitleEmphasis')}
                  </span>
                </span>
                {t('heroTitleAfter', { defaultValue: '' }) !== t('heroTitleBefore') ? (
                  <span className="hero-mask">
                    <span
                      className="hero-line"
                      style={{ '--hero-delay': '0.24s' } as CSSProperties}
                    >
                      {t('heroTitleAfter')}
                    </span>
                  </span>
                ) : null}
              </h1>

              <div
                className="hero-enter mt-7 flex max-w-xl gap-4"
                style={{ animationDelay: '0.18s' }}
              >
                <span aria-hidden className="mt-1 h-auto w-px shrink-0 bg-accent/60" />
                <p className="text-base leading-relaxed text-ink-soft sm:text-lg">
                  {profile.shortBio}
                </p>
              </div>

              <div
                className="hero-enter mt-8 flex flex-wrap items-center gap-3"
                style={{ animationDelay: '0.24s' }}
              >
                <Magnetic>
                  <ButtonLink to={to('/projects')} size="lg" icon={ArrowRight}>
                    {t('heroViewWork')}
                  </ButtonLink>
                </Magnetic>
                <Magnetic>
                  <ButtonLink to={to('/contact')} variant="outline" size="lg" icon={ArrowRight}>
                    {t('heroStartProject')}
                  </ButtonLink>
                </Magnetic>
              </div>

              <div
                className="hero-enter mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-line pt-5"
                style={{ animationDelay: '0.3s' }}
              >
                {github ? (
                  <a
                    href={github}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="link-sweep inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent"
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
                    className="link-sweep inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent"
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
                    className="link-sweep inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent"
                  >
                    <Mail aria-hidden className="size-4" strokeWidth={1.9} />
                    {t('common:email')}
                  </a>
                ) : null}
              </div>

              <div
                className="hero-enter mt-10 flex items-center gap-4"
                style={{ animationDelay: '0.36s' }}
              >
                <div className="relative shrink-0">
                  <span
                    aria-hidden
                    className="absolute -bottom-1.5 -end-1.5 h-full w-full bg-gold"
                  />
                  <picture className="relative block">
                    {workspaceSrcSet ? (
                      <source type="image/webp" srcSet={workspaceSrcSet} sizes="84px" />
                    ) : null}
                    <img
                      src={profile.avatarUrl ?? undefined}
                      alt={t('workspaceAlt', { name: profile.fullName })}
                      width={400}
                      height={266}
                      loading="lazy"
                      decoding="async"
                      className="h-auto w-[84px] border border-ink/70 object-cover"
                    />
                  </picture>
                </div>
                <p className="font-mono text-[9.5px] uppercase leading-relaxed tracking-[0.16em] text-muted">
                  {t('common:basedIn', { location: profile.location || '—' })}
                  <br />
                  <span className="text-ink">{t('common:buildingLine')}</span>
                </p>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <div className="mx-auto max-w-[580px] space-y-5 lg:max-w-none">
                <HeroBlueprint />

                {projectsLoading ? (
                  <div aria-busy="true">
                    <span className="sr-only">{t('loadingFeaturedProject')}</span>
                    <div className="border border-line bg-surface">
                      <div className="aspect-[16/10] w-full animate-pulse bg-paper-deep" />
                      <div className="space-y-2 border-t border-line px-4 py-3">
                        <div className="h-4 w-32 animate-pulse rounded-sm bg-paper-deep" />
                        <div className="h-3 w-48 animate-pulse rounded-sm bg-paper-deep" />
                      </div>
                    </div>
                  </div>
                ) : heroProject ? (
                  <figure className="group relative">
                    <div className="flex items-center justify-between gap-3 border border-b-0 border-ink/70 bg-paper-deep px-3.5 py-2">
                      <span className="min-w-0 truncate font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
                        {t('heroFeaturedProject', { slug: heroProject.slug })}
                      </span>
                      <span aria-hidden className="h-1.5 w-1.5 bg-accent" />
                    </div>
                    <Link
                      to={to(`/projects/${heroProject.slug}`)}
                      aria-label={t('common:viewProjectDetails', { title: heroProject.title })}
                      className="block overflow-hidden border border-ink/70 bg-surface"
                    >
                      <div className="relative overflow-hidden">
                        <img
                          src={heroProject.image}
                          srcSet={heroSrcSet}
                          sizes="(min-width: 1024px) 470px, (min-width: 640px) 560px, calc(100vw - 40px)"
                          alt={heroProject.imageAlt}
                          width={heroProject.imageWidth}
                          height={heroProject.imageHeight}
                          loading="eager"
                          {...({ fetchpriority: 'high' } as Record<string, string>)}
                          decoding="async"
                          className="aspect-[16/9] w-full object-cover object-left-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                        <span
                          aria-hidden
                          className="pointer-events-none absolute bottom-3 end-3 grid size-10 place-items-center border border-ink/60 bg-paper text-ink transition-colors duration-200 group-hover:border-accent group-hover:bg-accent group-hover:text-accent-ink"
                        >
                          <ArrowUpRight className="size-4 flip-rtl" strokeWidth={2} />
                        </span>
                      </div>
                    </Link>
                    <figcaption className="flex items-center justify-between gap-3 border border-t-0 border-ink/70 bg-surface px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate font-display text-base font-semibold text-ink">
                          {heroProject.title}
                        </p>
                        <p className="truncate text-xs text-muted">{heroProject.description}</p>
                      </div>
                      <span
                        dir="ltr"
                        className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-accent"
                      >
                        01
                      </span>
                    </figcaption>
                  </figure>
                ) : null}
              </div>
            </div>
          </div>
        </Container>
      </section>

      <div className="relative overflow-hidden border-b border-deep-line bg-deep py-3.5 text-deep-ink">
        <div className="ticker">
          <div className="ticker-track">
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                aria-hidden={copy === 1 ? true : undefined}
                className="flex shrink-0 items-center gap-9 pe-9 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-deep-ink/75"
              >
                {disciplineItems.map((item) => (
                  <li key={`${copy}-${item}`} className="flex items-center gap-9">
                    <span className="flex items-center gap-3">
                      <span aria-hidden className="h-1 w-1 bg-accent-bright" />
                      {item}
                    </span>
                    <span aria-hidden className="text-deep-ink/25">
                      /
                    </span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
