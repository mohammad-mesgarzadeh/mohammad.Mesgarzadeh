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
        'flex items-center gap-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.22em]',
        tone === 'light' ? 'text-cream/70' : 'text-muted',
        className,
      )}
    >
      <span
        className={cn(
          'inline-flex items-center gap-2 border px-2 py-1 text-[10px] font-semibold tracking-[0.1em]',
          tone === 'light'
            ? 'border-gold/45 text-gold'
            : 'border-accent/40 bg-accent-soft text-accent',
        )}
      >
        <span aria-hidden className="h-1 w-1 bg-current" />
        {index}
      </span>
      <span>{children}</span>
      <span
        aria-hidden
        className={cn(
          'rule-draw h-px min-w-6 flex-1 origin-left',
          tone === 'light' ? 'bg-cream/25' : 'bg-line-strong/60',
        )}
      />
    </p>
  )
}
