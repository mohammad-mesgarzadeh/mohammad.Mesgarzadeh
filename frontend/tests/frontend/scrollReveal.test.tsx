import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Reveal } from '@/components/ui/Reveal'

class ControlledIntersectionObserver {
  static instances: ControlledIntersectionObserver[] = []
  root = null
  rootMargin: string
  thresholds: number[]
  callback: IntersectionObserverCallback
  elements = new Set<Element>()

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback
    this.rootMargin = options?.rootMargin ?? '0px'
    this.thresholds = Array.isArray(options?.threshold)
      ? options.threshold
      : [options?.threshold ?? 0]
    ControlledIntersectionObserver.instances.push(this)
  }

  observe(element: Element) {
    this.elements.add(element)
  }

  unobserve(element: Element) {
    this.elements.delete(element)
  }

  disconnect() {
    this.elements.clear()
  }

  takeRecords() {
    return []
  }

  trigger(isIntersecting: boolean, element?: Element) {
    const targets = element ? [element] : [...this.elements]
    const entries = targets.map(
      (target) => ({ target, isIntersecting }) as IntersectionObserverEntry,
    )
    this.callback(entries, this as unknown as IntersectionObserver)
  }
}

function setReducedMotion(reduced: boolean) {
  const matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduced && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
  Object.defineProperty(window, 'matchMedia', { writable: true, value: matchMedia })
}

describe('scroll reveal', () => {
  beforeEach(() => {
    ControlledIntersectionObserver.instances = []
    ;(
      globalThis as unknown as { IntersectionObserver: typeof IntersectionObserver }
    ).IntersectionObserver =
      ControlledIntersectionObserver as unknown as typeof IntersectionObserver
    setReducedMotion(false)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('starts hidden below its final position and reveals when it enters the viewport', () => {
    const { container } = render(
      <Reveal>
        <p>Revealed content</p>
      </Reveal>,
    )
    const wrapper = container.querySelector('.reveal') as HTMLElement
    expect(wrapper).toHaveClass('reveal-pending')
    expect(wrapper.style.getPropertyValue('--reveal-distance')).toBe('24px')

    const observer = ControlledIntersectionObserver.instances[0]
    expect(observer).toBeDefined()
    act(() => observer?.trigger(true, wrapper))

    expect(wrapper).toHaveClass('reveal-visible')
    expect(wrapper).not.toHaveClass('reveal-pending')
    expect(screen.getByText('Revealed content')).toBeInTheDocument()
  })

  it('animates only once by default even after leaving the viewport', () => {
    const { container } = render(
      <Reveal>
        <p>Once</p>
      </Reveal>,
    )
    const wrapper = container.querySelector('.reveal') as HTMLElement
    const observer = ControlledIntersectionObserver.instances[0]
    act(() => observer?.trigger(true, wrapper))
    act(() => observer?.trigger(false, wrapper))

    expect(wrapper).toHaveClass('reveal-visible')
    expect(wrapper).not.toHaveClass('reveal-pending')
  })

  it('replays when once is false and the element leaves and re-enters', () => {
    const { container } = render(
      <Reveal once={false}>
        <p>Replay</p>
      </Reveal>,
    )
    const wrapper = container.querySelector('.reveal') as HTMLElement
    const observer = ControlledIntersectionObserver.instances[0]
    act(() => observer?.trigger(true, wrapper))
    expect(wrapper).toHaveClass('reveal-visible')
    act(() => observer?.trigger(false, wrapper))
    expect(wrapper).toHaveClass('reveal-pending')
    act(() => observer?.trigger(true, wrapper))
    expect(wrapper).toHaveClass('reveal-visible')
  })

  it('supports the reusable animation variants', () => {
    const { container } = render(
      <div>
        <Reveal variant="fade-up">fade up</Reveal>
        <Reveal variant="fade-in">fade in</Reveal>
        <Reveal variant="scale-in">scale in</Reveal>
        <Reveal variant="slide-left">slide left</Reveal>
        <Reveal variant="slide-right">slide right</Reveal>
        <Reveal variant="mask-reveal">mask reveal</Reveal>
        <Reveal variant="stagger">stagger</Reveal>
      </div>,
    )
    expect(container.querySelector('.reveal-fade-up')).not.toBeNull()
    expect(container.querySelector('.reveal-fade-in')).not.toBeNull()
    expect(container.querySelector('.reveal-scale-in')).not.toBeNull()
    expect(container.querySelector('.reveal-slide-left')).not.toBeNull()
    expect(container.querySelector('.reveal-slide-right')).not.toBeNull()
    expect(container.querySelector('.reveal-mask-reveal')).not.toBeNull()
    expect(container.querySelector('.reveal-stagger')).not.toBeNull()
  })

  it('applies stagger classes and configurable timing custom properties', () => {
    const { container } = render(
      <Reveal variant="stagger" delay={0.1} duration={800} stagger={90}>
        <div>One</div>
        <div>Two</div>
      </Reveal>,
    )
    const wrapper = container.querySelector('.reveal-stagger') as HTMLElement
    expect(wrapper.style.getPropertyValue('--reveal-delay')).toBe('0.1s')
    expect(wrapper.style.getPropertyValue('--reveal-duration')).toBe('800ms')
    expect(wrapper.style.getPropertyValue('--stagger-step')).toBe('90ms')
    expect(screen.getAllByText(/One|Two/)).toHaveLength(2)
  })

  it('shows content immediately when reduced motion is requested', () => {
    setReducedMotion(true)
    const { container } = render(
      <Reveal>
        <p>Reduced motion content</p>
      </Reveal>,
    )
    const wrapper = container.querySelector('.reveal') as HTMLElement
    expect(wrapper).not.toHaveClass('reveal-pending')
    expect(screen.getByText('Reduced motion content')).toBeInTheDocument()
  })
})
