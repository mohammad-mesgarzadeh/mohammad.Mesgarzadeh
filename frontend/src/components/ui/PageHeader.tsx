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
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-10 end-2 hidden select-none font-display text-[13rem] font-semibold leading-none tracking-[-0.06em] text-ink/[0.04] lg:block"
      >
        {index}
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-8 start-6 hidden h-24 w-px bg-gradient-to-b from-transparent via-accent/40 to-transparent lg:block"
      />

      <Container className="relative pb-12 pt-12 sm:pb-16 sm:pt-16 lg:pb-20 lg:pt-20">
        <div className="hero-enter flex items-center gap-3">
          <span className="inline-flex h-7 items-center gap-2 border border-accent/45 bg-accent-soft px-2.5 font-mono text-[10.5px] font-semibold tracking-[0.16em] text-accent">
            <span aria-hidden className="h-1 w-1 bg-accent" />
            {index}
          </span>
          <span aria-hidden className="h-px w-12 bg-accent/50" />
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.24em] text-muted">
            {eyebrow}
          </span>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-end">
          <h1
            className="hero-enter relative max-w-4xl font-display text-[clamp(2.7rem,7vw,5.6rem)] font-semibold leading-[0.92] tracking-[-0.04em] text-ink lg:col-span-9"
            style={{ animationDelay: '0.06s' }}
          >
            {title}
          </h1>
          <div
            aria-hidden
            className="hidden justify-self-end pb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted/70 lg:col-span-3 lg:block lg:text-end"
          >
            <span className="registration-mark me-2 inline-block align-middle" />
            {index} / MM
          </div>
        </div>

        {description ? (
          <p
            className="hero-enter relative mt-7 max-w-2xl border-s-2 border-accent/50 ps-5 text-base leading-relaxed text-ink-soft sm:text-lg"
            style={{ animationDelay: '0.14s' }}
          >
            {description}
          </p>
        ) : null}
        {children}
      </Container>
    </header>
  )
}
