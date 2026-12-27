import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { ProjectVisual } from '@/components/projects/ProjectVisual'
import { TechTag } from '@/components/ui/TechTag'
import { TextLink } from '@/components/ui/TextLink'
import { projectCategories } from '@/data/projects'
import type { Project } from '@/types/content'

export function ProjectCard({ project }: { project: Project }) {
  const categoryLabel =
    projectCategories.find((item) => item.id === project.category)?.label ?? project.category
  const visibleTech = project.technologies.slice(0, 4)
  const extraTech = project.technologies.length - visibleTech.length

  return (
    <article className="group flex h-full flex-col border border-line bg-surface transition-colors duration-300 hover:border-ink/45">
      <div className="p-4 pb-5 sm:p-5 sm:pb-6">
        <Link
          to={`/projects/${project.slug}`}
          aria-label={`View ${project.title} project details`}
          className="block"
        >
          <ProjectVisual
            project={project}
            sizes="(min-width: 1240px) 528px, (min-width: 768px) calc(50vw - 70px), calc(100vw - 72px)"
          />
        </Link>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 sm:px-6 sm:pb-6">
        <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-accent">
          {categoryLabel}
        </p>
        <h2 className="mt-2.5 font-display text-2xl font-semibold leading-[1.08] tracking-[-0.02em] text-ink">
          <Link to={`/projects/${project.slug}`} className="transition-colors hover:text-accent">
            {project.title}
          </Link>
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{project.description}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies used">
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

        <div className="mt-auto flex items-center justify-between gap-4 border-t border-line pt-5">
          <TextLink to={`/projects/${project.slug}`} icon={ArrowRight} className="mt-0">
            Details
          </TextLink>
          <a
            href={project.link}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`${project.linkKind === 'source' ? 'View source code for' : 'Visit live site for'} ${project.title} (opens in a new tab)`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
          >
            <ArrowUpRight aria-hidden className="size-4" strokeWidth={2} />
          </a>
        </div>
      </div>
    </article>
  )
}
