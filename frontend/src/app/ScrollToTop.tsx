import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'

function logicalPath(pathname: string): string {
  const stripped = pathname.replace(/^\/fa(?=\/|$)/, '')
  return stripped === '' ? '/' : stripped
}

function scrollInstantly(target: () => void): void {
  const root = document.documentElement
  const previous = root.style.scrollBehavior
  root.style.scrollBehavior = 'auto'
  try {
    target()
  } finally {
    root.style.scrollBehavior = previous
  }
}

function resetScrollToTop(): void {
  scrollInstantly(() => {
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  })
}

function findHashTarget(id: string): HTMLElement | null {
  return document.getElementById(id)
}

function scrollToHash(id: string): () => void {
  let cancelled = false
  let timeoutId = 0
  let rafId = 0
  let settleRafId = 0
  let observer: MutationObserver | null = null
  let stabilizationStarted = false

  const cleanup = () => {
    cancelled = true
    window.clearTimeout(timeoutId)
    window.cancelAnimationFrame(rafId)
    window.cancelAnimationFrame(settleRafId)
    observer?.disconnect()
    observer = null
    window.removeEventListener('wheel', cleanup)
    window.removeEventListener('touchstart', cleanup)
    window.removeEventListener('keydown', cleanup)
  }

  const alignTarget = (target: HTMLElement) => {
    scrollInstantly(() => {
      target.scrollIntoView({ block: 'start' })
    })
  }

  const stabilize = (target: HTMLElement) => {
    if (stabilizationStarted) {
      return
    }
    stabilizationStarted = true
    const startedAt = performance.now()
    let lastHeight = document.documentElement.scrollHeight
    alignTarget(target)

    const tick = () => {
      if (cancelled) {
        return
      }
      const height = document.documentElement.scrollHeight
      if (height !== lastHeight) {
        lastHeight = height
        const current = findHashTarget(id)
        if (current) {
          alignTarget(current)
        }
      }
      if (performance.now() - startedAt < 950) {
        settleRafId = window.requestAnimationFrame(tick)
      } else {
        cleanup()
      }
    }
    settleRafId = window.requestAnimationFrame(tick)
  }

  // Lazy sections above the target can grow the document after the first
  // scroll. Stabilization re-aligns the target while layout settles, and stops
  // immediately if the reader scrolls manually.
  window.addEventListener('wheel', cleanup, { passive: true, once: true })
  window.addEventListener('touchstart', cleanup, { passive: true, once: true })
  window.addEventListener('keydown', cleanup, { once: true })

  const attempt = (): boolean => {
    if (cancelled) {
      return true
    }
    const target = findHashTarget(id)
    if (!target) {
      return false
    }
    observer?.disconnect()
    observer = null
    stabilize(target)
    return true
  }

  if (attempt()) {
    return cleanup
  }

  // Lazy routes/sections can insert the anchor target after navigation.
  // Watch for it instead of guessing a single fixed delay.
  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(() => {
      attempt()
    })
    observer.observe(document.body, { childList: true, subtree: true })
  }
  rafId = window.requestAnimationFrame(() => {
    if (!attempt()) {
      rafId = window.requestAnimationFrame(() => {
        attempt()
      })
    }
  })
  timeoutId = window.setTimeout(() => {
    cleanup()
  }, 2400)

  return cleanup
}

export function ScrollToTop() {
  const { pathname, search, hash } = useLocation()
  const previousRef = useRef<{ pathname: string; hash: string } | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
  }, [])

  useLayoutEffect(() => {
    const previous = previousRef.current
    previousRef.current = { pathname, hash }

    const sameLogicalPage =
      previous !== null && logicalPath(previous.pathname) === logicalPath(pathname)
    const sameHash = previous !== null && previous.hash === hash

    if (hash) {
      const id = decodeURIComponent(hash.slice(1))
      if (sameLogicalPage && sameHash) {
        return undefined
      }
      return scrollToHash(id)
    }

    // Query-only changes and locale switches (/projects -> /fa/projects)
    // represent the same page, so keep the reader's position.
    if (sameLogicalPage) {
      return undefined
    }

    resetScrollToTop()
    return undefined
    // `search` is intentionally observed so same-path query navigations do not
    // retrigger scrolling while still updating the previous location snapshot.
  }, [pathname, search, hash])

  return null
}
