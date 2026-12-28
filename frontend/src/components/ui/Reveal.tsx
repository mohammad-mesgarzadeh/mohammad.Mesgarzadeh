import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/classNames'
import { observeReveal } from '@/lib/revealObserver'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export type RevealVariant =
  | 'fade-up'
  | 'fade-in'
  | 'scale-in'
  | 'slide-left'
  | 'slide-right'
  | 'mask-reveal'
  | 'stagger'
  | 'up'
  | 'fade'
  | 'scale'
  | 'mask'

const VARIANT_CLASSES: Record<RevealVariant, string> = {
  'fade-up': 'reveal-fade-up',
  up: 'reveal-fade-up',
  'fade-in': 'reveal-fade-in',
  fade: 'reveal-fade-in',
  'scale-in': 'reveal-scale-in',
  scale: 'reveal-scale-in',
  'slide-left': 'reveal-slide-left',
  'slide-right': 'reveal-slide-right',
  'mask-reveal': 'reveal-mask-reveal',
  mask: 'reveal-mask-reveal',
  stagger: 'reveal-stagger',
}

const DEFAULT_THRESHOLD = 0.1
const DEFAULT_ROOT_MARGIN = '0px 0px -8% 0px'
const DEFAULT_DURATION = 720
const FALLBACK_REVEAL_MS = 3000

export function Reveal({
  children,
  className,
  delay = 0,
  distance = 24,
  duration = DEFAULT_DURATION,
  variant = 'fade-up',
  once = true,
  threshold = DEFAULT_THRESHOLD,
  rootMargin = DEFAULT_ROOT_MARGIN,
  stagger = 70,
}: {
  children: ReactNode
  className?: string
  delay?: number
  distance?: number
  duration?: number
  variant?: RevealVariant
  once?: boolean
  threshold?: number
  rootMargin?: string
  stagger?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [enhanced, setEnhanced] = useState(false)
  const [visible, setVisible] = useState(false)

  useIsomorphicLayoutEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') {
      return
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }
    setEnhanced(true)
    let fallbackTimer = 0
    const cleanup = observeReveal(element, { threshold, rootMargin }, once, (isVisible) => {
      setVisible(isVisible)
      if (isVisible) {
        window.clearTimeout(fallbackTimer)
      }
    })
    // Safety net: content must never remain hidden if an observer callback
    // fails to fire in an unusual browser or extension environment.
    fallbackTimer = window.setTimeout(() => {
      setVisible(true)
    }, FALLBACK_REVEAL_MS)
    return () => {
      cleanup()
      window.clearTimeout(fallbackTimer)
    }
  }, [once, rootMargin, threshold])

  const style = {
    '--reveal-delay': `${Math.max(0, delay)}s`,
    '--reveal-distance': `${distance}px`,
    '--reveal-duration': `${Math.min(1200, Math.max(200, duration))}ms`,
    '--reveal-stagger': `${Math.max(0, stagger)}ms`,
    '--stagger-step': `${Math.max(0, stagger)}ms`,
  } as CSSProperties

  return (
    <div
      ref={ref}
      style={style}
      data-reveal-variant={variant}
      className={cn(
        'reveal',
        VARIANT_CLASSES[variant],
        enhanced && !visible && 'reveal-pending',
        visible && 'reveal-visible',
        className,
      )}
    >
      {children}
    </div>
  )
}
