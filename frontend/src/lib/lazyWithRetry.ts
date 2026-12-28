import { lazy, type ComponentType } from 'react'

type ModuleLoader<T extends ComponentType<Record<string, never>>> = () => Promise<{ default: T }>

const RELOAD_FLAG_PREFIX = 'mm-chunk-reload:'
const MAX_ATTEMPTS = 3

function reloadFlagKey(key: string): string {
  return `${RELOAD_FLAG_PREFIX}${key}`
}

function canAutoReload(key: string): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  try {
    if (window.sessionStorage.getItem(reloadFlagKey(key)) === '1') {
      return false
    }
    window.sessionStorage.setItem(reloadFlagKey(key), '1')
    return true
  } catch {
    return false
  }
}

function clearReloadFlag(key: string): void {
  try {
    window.sessionStorage.removeItem(reloadFlagKey(key))
  } catch {
    // Storage can be unavailable in private browsing; retries still work.
  }
}

/**
 * React.lazy with bounded import retries and a single stale-chunk reload.
 * A failed dynamic import is usually a transient network error or a chunk
 * hash replaced by a new deployment. We retry twice, then reload the document
 * once so the browser fetches the fresh index.html. If the reload already
 * happened, the error is thrown to the route error boundary instead of looping.
 */
export function lazyWithRetry<T extends ComponentType<Record<string, never>>>(
  loader: ModuleLoader<T>,
  key: string,
) {
  return lazy(async () => {
    let lastError: unknown
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      try {
        const module = await loader()
        clearReloadFlag(key)
        return module
      } catch (error) {
        lastError = error
        if (attempt < MAX_ATTEMPTS - 1) {
          await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt))
        }
      }
    }
    if (canAutoReload(key)) {
      window.location.reload()
      await new Promise<never>(() => {})
    }
    throw lastError instanceof Error ? lastError : new Error(`Failed to load chunk: ${key}`)
  })
}
