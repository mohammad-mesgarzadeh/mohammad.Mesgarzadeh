import type { ReactNode } from 'react'
import { cn } from '@/lib/classNames'

export function SectionLabel({
  index,
  children,
  tone = 'default',
  className,
}: {
  index: string
  children: ReactNode
  tone?: 'default' | 'light'
  className?: string
}) {
  return (
    <p
      className={cn(
        'flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.2em]',
        tone === 'light' ? 'text-cream/70' : 'text-muted',
        className,
      )}
    >
      <span className={tone === 'light' ? 'text-gold' : 'text-accent'}>{index}</span>
      <span aria-hidden className="h-px w-7 bg-current opacity-50" />
      <span>{children}</span>
    </p>
  )
}
