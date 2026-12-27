import type { Project } from '@/types/content'
import { projectAccents } from '@/data/projects'
import { cn } from '@/lib/cn'

export function ProjectVisual({
  project,
  priority = false,
  className,
}: {
  project: Project
  priority?: boolean
  className?: string
}) {
  const accent = projectAccents[project.accent]

  return (
    <div className={cn('relative', className)}>
      <div
        aria-hidden
        className="absolute -bottom-3 -right-3 h-full w-full"
        style={{ backgroundColor: accent.background }}
      />
      <div className="relative overflow-hidden border border-ink/70 bg-surface">
        <img
          src={project.image}
          alt={project.imageAlt}
          width={project.imageWidth}
          height={project.imageHeight}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="aspect-[2.2/1] w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.025]"
        />
      </div>
    </div>
  )
}
