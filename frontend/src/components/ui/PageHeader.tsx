import type { ReactNode } from 'react'
import { Container } from '@/components/ui/Container'
import { SectionLabel } from '@/components/ui/SectionLabel'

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
      <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-50" />
      <Container className="relative pb-14 pt-12 sm:pb-18 sm:pt-16 lg:pb-20 lg:pt-20">
        <SectionLabel index={index}>{eyebrow}</SectionLabel>
        <h1 className="mt-5 max-w-4xl font-display text-[clamp(2.6rem,6.8vw,5.2rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
            {description}
          </p>
        ) : null}
        {children}
      </Container>
    </header>
  )
}
