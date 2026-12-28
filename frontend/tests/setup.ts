import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Lazy route chunks are compiled on first import; allow slower CI/Node machines
// to finish resolving them before Testing Library's async queries time out.
configure({ asyncUtilTimeout: 3000 })

function createMemoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    clear() {
      values.clear()
    },
    getItem(key) {
      return values.has(key) ? (values.get(key) as string) : null
    },
    key(index) {
      return Array.from(values.keys())[index] ?? null
    },
    removeItem(key) {
      values.delete(key)
    },
    setItem(key, value) {
      values.set(String(key), String(value))
    },
  }
}

// Node 26 exposes a stub `localStorage` getter that is undefined unless the
// process was started with `--localstorage-file`, which shadows jsdom's
// implementation. Install a memory-backed Storage when that happens.
for (const key of ['localStorage', 'sessionStorage'] as const) {
  let available = false
  try {
    available = typeof window[key] !== 'undefined'
  } catch {
    available = false
  }
  if (!available) {
    const storage = createMemoryStorage()
    Object.defineProperty(window, key, { configurable: true, writable: true, value: storage })
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: storage })
  }
}

if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

if (typeof window !== 'undefined' && typeof globalThis.IntersectionObserver !== 'function') {
  class MockIntersectionObserver {
    root = null
    rootMargin = ''
    thresholds = []
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  Object.defineProperty(globalThis, 'IntersectionObserver', {
    writable: true,
    value: MockIntersectionObserver,
  })
}

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
