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

export function ProjectCard({
  project,
  index,
  featured = false,
}: {
  project: Project
  index?: number
  featured?: boolean
}) {
  const { t } = useTranslation(['projects', 'common'])
  const { to } = useLocale()
  const { projectCategories } = usePortfolioContent()
  const categoryLabel =
    projectCategories.find((item) => item.id === project.category)?.label ?? project.category
  const visibleTech = project.technologies.slice(0, featured ? 6 : 4)
  const extraTech = project.technologies.length - visibleTech.length

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col border border-line bg-surface transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-ink/50 hover:shadow-[0_26px_50px_-34px_rgb(0_0_0/0.5)]',
        featured && 'md:grid md:grid-cols-12 md:items-stretch',
      )}
    >
      <div
        className={cn(
          'flex items-center justify-between gap-3 border-b border-line bg-paper-deep px-5 py-2.5',
          featured && 'md:col-span-12',
        )}
      >
        <p className="flex items-center gap-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-accent">
          {index !== undefined ? (
            <span className="inline-flex h-5 min-w-5 items-center justify-center border border-accent/40 bg-accent-soft px-1 text-[9px]">
              {String(index + 1).padStart(2, '0')}
            </span>
          ) : null}
          {categoryLabel}
        </p>
        <span dir="ltr" className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
          {project.linkKind === 'source' ? 'source' : 'live'}
        </span>
      </div>

      <div className={cn('p-4 pb-5 sm:p-5 sm:pb-6', featured && 'md:col-span-7 md:pe-0')}>
        <Link
          to={to(`/projects/${project.slug}`)}
          aria-label={t('common:viewProjectDetails', { title: project.title })}
          className="block"
        >
          <ProjectVisual
            project={project}
            sizes={
              featured
                ? '(min-width: 1240px) 660px, (min-width: 768px) calc(60vw - 60px), calc(100vw - 72px)'
                : '(min-width: 1240px) 528px, (min-width: 768px) calc(50vw - 70px), calc(100vw - 72px)'
            }
          />
        </Link>
      </div>

      <div
        className={cn(
          'flex flex-1 flex-col px-5 pb-5 sm:px-6 sm:pb-6',
          featured && 'md:col-span-5 md:justify-center md:px-7 md:py-7',
        )}
      >
        <h2
          className={cn(
            'font-display font-semibold leading-[1.05] tracking-[-0.025em] text-ink',
            featured ? 'text-3xl sm:text-4xl' : 'text-2xl',
          )}
        >
          <Link
            to={to(`/projects/${project.slug}`)}
            className="link-sweep decoration-0 transition-colors duration-300 hover:text-accent"
          >
            {project.title}
          </Link>
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{project.description}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={t('common:technologiesUsed')}>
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

        <div
          className={cn(
            'mt-auto flex items-center justify-between gap-4 border-t border-line pt-5',
            featured && 'md:mt-7',
          )}
        >
          <TextLink to={to(`/projects/${project.slug}`)} icon={ArrowRight} className="mt-0">
            {t('details')}
          </TextLink>
          <a
            href={project.link}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={
              project.linkKind === 'source'
                ? t('viewSourceFor', { title: project.title })
                : t('visitLiveFor', { title: project.title })
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
          >
            <ArrowUpRight aria-hidden className="size-4 flip-rtl" strokeWidth={2} />
          </a>
        </div>
      </div>
    </article>
  )
}
