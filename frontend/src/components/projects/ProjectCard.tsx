import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ProjectVisual } from '@/components/projects/ProjectVisual'
import { TechTag } from '@/components/ui/TechTag'
import { TextLink } from '@/components/ui/TextLink'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { useLocale } from '@/i18n/LocaleProvider'
import type { Project } from '@/types/content'

export function ProjectCard({ project, index }: { project: Project; index?: number }) {
  const { t } = useTranslation(['projects', 'common'])
  const { to } = useLocale()
  const { projectCategories } = usePortfolioContent()
  const categoryLabel =
    projectCategories.find((item) => item.id === project.category)?.label ?? project.category
  const visibleTech = project.technologies.slice(0, 4)
  const extraTech = project.technologies.length - visibleTech.length

  return (
    <article className="tick-frame group flex h-full flex-col border border-line bg-surface transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-ink/45 hover:shadow-[0_24px_48px_-32px_rgb(0_0_0/0.45)]">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper-deep px-5 py-2.5">
        <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-accent">
          {index !== undefined ? `${String(index + 1).padStart(2, '0')} / ` : ''}
          {categoryLabel}
        </p>
        <span dir="ltr" className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
          {project.linkKind === 'source' ? 'source' : 'live'}
        </span>
      </div>

      <div className="p-4 pb-5 sm:p-5 sm:pb-6">
        <Link
          to={to(`/projects/${project.slug}`)}
          aria-label={t('common:viewProjectDetails', { title: project.title })}
          className="block"
        >
          <ProjectVisual
            project={project}
            sizes="(min-width: 1240px) 528px, (min-width: 768px) calc(50vw - 70px), calc(100vw - 72px)"
          />
        </Link>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 sm:px-6 sm:pb-6">
        <h2 className="font-display text-2xl font-semibold leading-[1.08] tracking-[-0.02em] text-ink">
          <Link
            to={to(`/projects/${project.slug}`)}
            className="decoration-accent decoration-2 underline-offset-4 transition-colors hover:text-accent hover:underline"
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

        <div className="mt-auto flex items-center justify-between gap-4 border-t border-line pt-5">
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
