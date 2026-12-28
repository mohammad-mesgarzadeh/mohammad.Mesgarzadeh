import type { ReactNode } from 'react'

export function AdminPageHeading({
  title,
  description,
  actions,
}: {
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <div className="relative border-b-2 border-ink/75 pb-5">
      <span aria-hidden className="absolute -top-px start-0 h-1 w-12 bg-accent" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div aria-hidden className="mb-3 flex items-center gap-2">
            <span className="h-1 w-5 bg-accent" />
            <span className="h-1 w-1 bg-accent/60" />
            <span className="h-1 w-1 bg-accent/30" />
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-[2.5rem] sm:leading-[1.05]">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">{description}</p>
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  )
}
