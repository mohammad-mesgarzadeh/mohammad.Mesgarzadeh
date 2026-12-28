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
      <span
        className={cn(
          'inline-flex h-5 min-w-5 items-center justify-center border px-1.5 text-[10px] font-semibold tracking-[0.08em]',
          tone === 'light'
            ? 'border-gold/45 text-gold'
            : 'border-accent/45 bg-accent-soft text-accent',
        )}
      >
        {index}
      </span>
      <span>{children}</span>
      <span aria-hidden className="h-px min-w-6 flex-1 bg-current opacity-20" />
    </p>
  )
}
