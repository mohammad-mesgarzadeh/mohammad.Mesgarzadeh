import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/classNames'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

type RevealVariant = 'up' | 'mask' | 'scale' | 'fade'

export function Reveal({
  children,
  className,
  delay = 0,
  distance = 22,
  variant = 'up',
}: {
  children: ReactNode
  className?: string
  delay?: number
  distance?: number
  variant?: RevealVariant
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
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -4% 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const style = {
    '--reveal-delay': `${Math.max(0, delay)}s`,
    '--reveal-distance': `${distance}px`,
  } as CSSProperties

  return (
    <div
      ref={ref}
      style={style}
      className={cn(
        'reveal',
        variant !== 'up' && `reveal-${variant}`,
        enhanced && !visible && 'reveal-pending',
        visible && 'reveal-visible',
        className,
      )}
    >
      {children}
    </div>
  )
}
