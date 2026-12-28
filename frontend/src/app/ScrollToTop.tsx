import { useEffect } from 'react'
import { useLocation } from 'react-router'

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

export function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1))
      const frame = window.requestAnimationFrame(() => {
        scrollInstantly(() => {
          document.getElementById(id)?.scrollIntoView({ block: 'start' })
        })
      })
      return () => window.cancelAnimationFrame(frame)
    }

    scrollInstantly(() => {
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    })
  }, [pathname, hash])

  return null
}
