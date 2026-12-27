import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { ProjectVisual } from '@/components/projects/ProjectVisual'
import { TechTag } from '@/components/ui/TechTag'
import { TextLink } from '@/components/ui/TextLink'
import { projectCategories } from '@/data/projects'
import { cn } from '@/lib/cn'
import type { Project } from '@/types/content'

export function ProjectFeatureCard({ project, index }: { project: Project; index: number }) {
  const categoryLabel =
    projectCategories.find((item) => item.id === project.category)?.label ?? project.category
  const reversed = index % 2 === 1
  const visibleTech = project.technologies.slice(0, 5)
  const extraTech = project.technologies.length - visibleTech.length

  return (
    <article className="group grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
      <div className={cn('lg:col-span-7', reversed && 'lg:order-2')}>
        <Link
          to={`/projects/${project.slug}`}
          aria-label={`View ${project.title} project details`}
          className="block"
        >
          <ProjectVisual project={project} priority={index === 0} />
        </Link>
      </div>

      <div className={cn('lg:col-span-5', reversed && 'lg:order-1')}>
        <div className="flex items-center gap-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
          <span className="text-accent">{String(index + 1).padStart(2, '0')}</span>
          <span aria-hidden className="h-px w-6 bg-line-strong" />
          <span>{categoryLabel}</span>
        </div>

        <h3 className="mt-4 font-display text-3xl font-semibold leading-[1.04] tracking-[-0.025em] text-ink sm:text-[2.35rem]">
          <Link to={`/projects/${project.slug}`} className="transition-colors hover:text-accent">
            {project.title}
          </Link>
        </h3>

        <p className="mt-4 text-[0.975rem] leading-relaxed text-ink-soft">{project.description}</p>

        <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Technologies used">
          {visibleTech.map((technology) => (
            <li key={technology}>
              <TechTag>{technology}</TechTag>
            </li>
          ))}
          {extraTech > 0 ? (
            <li>
              <TechTag>+{extraTech} more</TechTag>
            </li>
          ) : null}
        </ul>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <TextLink to={`/projects/${project.slug}`} icon={ArrowRight}>
            Project details
          </TextLink>
          <TextLink href={project.link} icon={ArrowUpRight} externalHint="opens in a new tab">
            {project.linkKind === 'source' ? 'Source code' : 'Live site'}
          </TextLink>
        </div>
      </div>
    </article>
  )
}
