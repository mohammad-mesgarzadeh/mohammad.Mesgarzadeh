import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ContactCta } from '@/features/home/ContactCta'
import { NotFoundPage } from '@/features/not-found/NotFoundPage'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { TechTag } from '@/components/ui/TechTag'
import { projectAccents } from '@/data/projects'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { useLocale } from '@/i18n/LocaleProvider'
import { LOCALE_META } from '@/i18n/config'
import { absoluteUrl, usePageMeta } from '@/lib/seo'
import { useStructuredData } from '@/lib/structuredData'
import { getProjectImageSrcSet } from '@/lib/responsiveImages'
import type { Project, ProjectCategory } from '@/types/content'

function ProjectDetailContent({
  project,
  nextProject,
  categories,
}: {
  project: Project
  nextProject: Project | undefined
  categories: ProjectCategory[]
}) {
  const { t } = useTranslation(['projects', 'common'])
  const { locale, to } = useLocale()
  const accent = projectAccents[project.accent] ?? projectAccents.terracotta
  const { seo, profile, identity } = usePortfolioContent()
  const origin = seo.canonicalOrigin
  const projectPath = to(`/projects/${project.slug}`)
  const projectUrl = absoluteUrl(projectPath, origin)
  const projectSrcSet = getProjectImageSrcSet(project.image, project.imageWidth)
  const categoryName =
    categories.find((category) => category.id === project.category)?.label ?? project.category
  const isEnglishFallback = locale === 'fa' && project.language === 'en'

  useStructuredData('project-json-ld', {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    description: project.description,
    url: projectUrl,
    inLanguage: LOCALE_META[locale].htmlLang,
    image: project.image
      ? /^https?:\/\//i.test(project.image)
        ? project.image
        : absoluteUrl(project.image, origin)
      : undefined,
    sameAs: project.link,
    keywords: project.technologies,
    creator: { '@type': 'Person', name: profile.fullName || identity.websiteName },
  })
  useStructuredData('project-breadcrumb-json-ld', {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: t('common:home'),
        item: absoluteUrl(to('/'), origin),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: t('projects:metaTitle'),
        item: absoluteUrl(to('/projects'), origin),
      },
      { '@type': 'ListItem', position: 3, name: project.title, item: projectUrl },
    ],
  })

  return (
    <>
      <header className="relative overflow-hidden border-b border-line bg-paper">
        <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-50" />
        <Container className="relative pb-14 pt-10 sm:pb-18 sm:pt-14">
          <Link
            to={to('/projects')}
            className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted transition-colors hover:text-accent"
          >
            <ArrowLeft aria-hidden className="size-3.5 flip-rtl" strokeWidth={2} />
            {t('allProjects')}
          </Link>

          {isEnglishFallback ? (
            <p className="mt-6 rounded-[var(--radius)] border border-line bg-surface px-4 py-3 text-sm text-ink-soft">
              {t('common:translatedFromEnglish')}
            </p>
          ) : null}

          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                {categoryName}
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.4rem,5.8vw,4.8rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-ink">
                {project.title}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
                {project.description}
              </p>
            </div>
            <div className="lg:col-span-4 lg:flex lg:justify-end">
              <ButtonLink
                href={project.link}
                size="lg"
                icon={ArrowUpRight}
                externalHint={t('common:opensInNewTab')}
              >
                {project.linkKind === 'source' ? t('viewSourceOnGithub') : t('visitLiveSite')}
              </ButtonLink>
            </div>
          </div>
        </Container>
      </header>

      <section className="border-b border-line py-14 sm:py-18">
        <Container>
          <div className="relative me-3 mb-3 sm:me-4 sm:mb-4">
            <div
              aria-hidden
              className="absolute -bottom-3 -end-3 h-full w-full sm:-bottom-4 sm:-end-4"
              style={{ backgroundColor: accent.background }}
            />
            <div className="relative overflow-hidden border border-ink/70 bg-surface">
              <img
                src={project.image}
                srcSet={projectSrcSet}
                sizes={
                  projectSrcSet
                    ? '(min-width: 1240px) 1144px, (min-width: 640px) calc(100vw - 80px), calc(100vw - 52px)'
                    : undefined
                }
                alt={project.imageAlt}
                width={project.imageWidth}
                height={project.imageHeight}
                loading="eager"
                {...({ fetchpriority: 'high' } as Record<string, string>)}
                decoding="async"
                className="h-auto w-full"
              />
            </div>
          </div>

          <div className="mt-16 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                {t('overview')}
              </p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink sm:text-4xl">
                {t('includes')}
              </h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {project.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex gap-3 border border-line bg-surface px-4 py-3.5 text-sm leading-snug text-ink"
                  >
                    <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-accent" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm leading-relaxed text-muted">
                {t('detailsNote', {
                  kind: project.linkKind === 'source' ? t('sourceRepository') : t('liveSite'),
                })}
              </p>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <div className="border border-line bg-surface p-6 sm:p-7">
                <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                  {t('techStack')}
                </h2>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {project.technologies.map((technology) => (
                    <li key={technology} dir="ltr">
                      <TechTag>{technology}</TechTag>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 border-t border-line pt-5">
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
                  >
                    {project.linkKind === 'source' ? t('viewSourceOnGithub') : t('visitLiveSite')}
                    <ArrowUpRight aria-hidden className="size-4 flip-rtl" strokeWidth={2} />
                    <span className="sr-only">({t('common:opensInNewTab')})</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-b border-line py-10 sm:py-12">
        <Container>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <Link
              to={to('/projects')}
              className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted transition-colors hover:text-accent"
            >
              <ArrowLeft aria-hidden className="size-3.5 flip-rtl" strokeWidth={2} />
              {t('backToAll')}
            </Link>

            {nextProject ? (
              <Link to={to(`/projects/${nextProject.slug}`)} className="group sm:text-end">
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
                  {t('nextProject')}
                </span>
                <span className="mt-1 inline-flex items-center gap-2 font-display text-lg font-semibold text-ink transition-colors group-hover:text-accent sm:text-xl">
                  {nextProject.title}
                  <ArrowRight
                    aria-hidden
                    className="size-4 flip-rtl transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={2}
                  />
                </span>
              </Link>
            ) : null}
          </div>
        </Container>
      </section>

      <ContactCta />
    </>
  )
}

export function ProjectDetailPage() {
  const { slug } = useParams()
  const { projects, projectCategories, loading, error, reload } = usePortfolioContent()
  const { t } = useTranslation(['projects', 'common'])
  const { to, locale } = useLocale()
  const project = projects.find((item) => item.slug === slug || item.sourceSlug === slug)

  usePageMeta({
    title: project?.title ?? t('metaTitle'),
    description: project?.description ?? t('metaDescription'),
    path: to(`/projects/${project?.slug ?? slug ?? ''}`),
    noindex: !loading && !error && (!project || (locale === 'fa' && project.language === 'en')),
    type: 'article',
    locale,
    hasTranslation: Boolean(project && (project.language === 'fa' || project.translationAvailable)),
  })

  if (loading) {
    return (
      <Container className="py-20">
        <div aria-busy="true" className="space-y-4">
          <span className="sr-only">{t('common:loadingPage')}</span>
          <div className="h-4 w-24 animate-pulse rounded bg-paper-deep" />
          <div className="h-14 w-2/3 animate-pulse rounded bg-paper-deep" />
          <div className="h-72 animate-pulse border border-line bg-surface" />
        </div>
      </Container>
    )
  }

  if (error) {
    return (
      <Container className="py-20">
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
      </Container>
    )
  }

  if (!project) {
    return <NotFoundPage />
  }

  const currentIndex = projects.findIndex((item) => item.slug === project.slug)
  const nextProject =
    projects.length > 1 ? projects[(currentIndex + 1) % projects.length] : undefined

  return (
    <ProjectDetailContent
      project={project}
      nextProject={nextProject?.slug === project.slug ? undefined : nextProject}
      categories={projectCategories}
    />
  )
}
