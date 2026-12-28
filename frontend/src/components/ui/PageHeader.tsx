import type { ReactNode } from 'react'
import { Container } from '@/components/ui/Container'

export function PageHeader({
  index,
  eyebrow,
  title,
  description,
  children,
}: {
  index: string
  eyebrow: string
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="relative overflow-hidden border-b border-line bg-paper">
      <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-70" />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-10 end-2 hidden select-none font-display text-[11rem] font-semibold leading-none tracking-[-0.06em] text-ink/[0.045] lg:block"
      >
        {index}
      </span>
      <Container className="relative pb-14 pt-12 sm:pb-18 sm:pt-16 lg:pb-20 lg:pt-20">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-6 items-center border border-accent/45 bg-accent-soft px-2 font-mono text-[10px] font-semibold tracking-[0.14em] text-accent">
            {index}
          </span>
          <span aria-hidden className="h-px w-10 bg-accent/50" />
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
            {eyebrow}
          </span>
        </div>
        <h1 className="relative mt-5 max-w-4xl font-display text-[clamp(2.6rem,6.8vw,5.2rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="relative mt-6 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
            {description}
          </p>
        ) : null}
        {children}
      </Container>
    </header>
  )
}
