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
    <div className={cn('group/visual relative', className)}>
      <div
        aria-hidden
        className="absolute -bottom-3 -end-3 h-full w-full transition-transform duration-500 ease-out group-hover:translate-x-1 group-hover:translate-y-1 sm:-bottom-4 sm:-end-4"
        style={{ backgroundColor: accent.background }}
      />
      <div className="tick-frame relative overflow-hidden border border-ink/75 bg-surface">
        <img
          src={project.image}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={project.imageAlt}
          width={project.imageWidth}
          height={project.imageHeight}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="aspect-[16/10] w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/35 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-3 end-3 grid size-10 translate-y-2 place-items-center border border-cream/60 bg-paper/95 text-ink opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <svg
            viewBox="0 0 16 16"
            className="size-4 flip-rtl"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M3 13 13 3M6 3h7v7" />
          </svg>
        </span>
      </div>
    </div>
  )
}
