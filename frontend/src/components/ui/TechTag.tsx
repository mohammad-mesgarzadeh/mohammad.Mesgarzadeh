import type { ReactNode } from 'react'
import { cn } from '@/lib/classNames'

export function TechTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[3px] border border-line bg-paper px-2 py-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted',
        className,
      )}
    >
      {children}
    </span>
  )
}
