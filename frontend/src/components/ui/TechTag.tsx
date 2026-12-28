import type { ReactNode } from 'react'
import { cn } from '@/lib/classNames'

export function TechTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[2px] border border-line bg-paper px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-ink-soft transition-colors duration-200 group-hover:border-line-strong',
        className,
      )}
    >
      {children}
    </span>
  )
}
