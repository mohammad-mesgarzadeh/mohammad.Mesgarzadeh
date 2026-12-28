import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ProjectVisual } from '@/components/projects/ProjectVisual'
import { TechTag } from '@/components/ui/TechTag'
import { TextLink } from '@/components/ui/TextLink'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { useLocale } from '@/i18n/LocaleProvider'
import { cn } from '@/lib/classNames'
import type { Project } from '@/types/content'

export function ProjectFeatureCard({ project, index }: { project: Project; index: number }) {
  const { t } = useTranslation(['projects', 'common'])
  const { to } = useLocale()
  const { projectCategories } = usePortfolioContent()
  const categoryLabel =
    projectCategories.find((item) => item.id === project.category)?.label ?? project.category
  const reversed = index % 2 === 1
  const visibleTech = project.technologies.slice(0, 5)
  const extraTech = project.technologies.length - visibleTech.length

  return (
    <article className="group grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
      <div className={cn('lg:col-span-7', reversed && 'lg:order-2')}>
        <Link
          to={to(`/projects/${project.slug}`)}
          aria-label={t('common:viewProjectDetails', { title: project.title })}
          className="block"
        >
          <ProjectVisual project={project} />
        </Link>
      </div>

      <div className={cn('lg:col-span-5', reversed && 'lg:order-1')}>
        <div className="flex items-center gap-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
          <span className="inline-flex h-6 min-w-6 items-center justify-center border border-accent/45 bg-accent-soft px-1.5 font-semibold text-accent">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span>{categoryLabel}</span>
          <span aria-hidden className="h-px flex-1 bg-line" />
          <span dir="ltr" className="text-[9px] text-muted">
            {project.linkKind === 'source' ? 'source' : 'live'}
          </span>
        </div>

        <h3 className="mt-4 font-display text-3xl font-semibold leading-[1.04] tracking-[-0.025em] text-ink sm:text-[2.5rem]">
          <Link
            to={to(`/projects/${project.slug}`)}
            className="decoration-accent decoration-2 underline-offset-4 transition-colors hover:text-accent hover:underline"
          >
            {project.title}
          </Link>
        </h3>

        <p className="mt-4 text-[0.975rem] leading-relaxed text-ink-soft">{project.description}</p>

        <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={t('common:technologiesUsed')}>
          {visibleTech.map((technology) => (
            <li key={technology} dir="ltr">
              <TechTag>{technology}</TechTag>
            </li>
          ))}
          {extraTech > 0 ? (
            <li>
              <TechTag>{t('more', { count: extraTech })}</TechTag>
            </li>
          ) : null}
        </ul>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <TextLink to={to(`/projects/${project.slug}`)} icon={ArrowRight}>
            {t('projectDetails')}
          </TextLink>
          <TextLink
            href={project.link}
            icon={ArrowUpRight}
            externalHint={t('common:opensInNewTab')}
          >
            {project.linkKind === 'source' ? t('source') : t('live')}
          </TextLink>
        </div>
      </div>
    </article>
  )
}
