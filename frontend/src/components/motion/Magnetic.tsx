import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/classNames'

export function Magnetic({
  children,
  className,
  strength = 0.22,
  max = 8,
}: {
  children: ReactNode
  className?: string
  strength?: number
  max?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)

  const reset = () => {
    const el = ref.current
    if (el) {
      el.style.transform = ''
    }
  }

  const handleMove = (event: ReactPointerEvent<HTMLSpanElement>) => {
    const el = ref.current
    if (!el || event.pointerType !== 'mouse') {
      return
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }
    const rect = el.getBoundingClientRect()
    const dx =
      ((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * max * strength * 4
    const dy =
      ((event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * max * strength * 4
    const x = Math.max(-max, Math.min(max, dx))
    const y = Math.max(-max, Math.min(max, dy))
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`
  }

  return (
    <span
      ref={ref}
      className={cn(
        'inline-flex will-change-transform transition-transform duration-200 ease-out',
        className,
      )}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      onBlur={reset}
    >
      {children}
    </span>
  )
}
