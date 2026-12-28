import type { Project } from '@/types/content'
import { projectAccents } from '@/data/projects'
import { cn } from '@/lib/classNames'
import { getProjectImageSrcSet } from '@/lib/responsiveImages'

export function ProjectVisual({
  project,
  priority = false,
  className,
  sizes = '(min-width: 1024px) 700px, calc(100vw - 40px)',
}: {
  project: Project
  priority?: boolean
  className?: string
  sizes?: string
}) {
  const accent = projectAccents[project.accent]
  const srcSet = getProjectImageSrcSet(project.image, project.imageWidth)

  return (
    <div className={cn('tick-frame relative', className)}>
      <div
        aria-hidden
        className="absolute -bottom-3 -end-3 h-full w-full"
        style={{ backgroundColor: accent.background }}
      />
      <div className="relative overflow-hidden border border-ink/70 bg-surface">
        <img
          src={project.image}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={project.imageAlt}
          width={project.imageWidth}
          height={project.imageHeight}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="aspect-[2.2/1] w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
      </div>
    </div>
  )
}
