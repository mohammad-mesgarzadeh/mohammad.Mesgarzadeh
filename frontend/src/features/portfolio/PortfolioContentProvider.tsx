import {
  createContext,
  useRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import * as portfolioContentSource from './contentSource'
import type { PortfolioSnapshot } from './contentSource'
import * as siteContentSourceModule from './siteContentSource'
import { useLocale } from '@/i18n/LocaleProvider'
import type { Locale } from '@/i18n/config'
import type {
  PublicIdentity,
  PublicProfile,
  PublicSeo,
  PublicSiteSnapshot,
  PublicSocialLink,
} from './siteContentSource'

const EMPTY_SNAPSHOT: PortfolioSnapshot = {
  projects: [],
  projectCategories: [],
  services: [],
  skillGroups: [],
  skillCategories: [],
  experiences: [],
}

interface StaticInitialState {
  snapshot: PortfolioSnapshot
  site: PublicSiteSnapshot
}

function getStaticInitialState(locale: Locale): StaticInitialState | null {
  if (
    !Object.prototype.hasOwnProperty.call(portfolioContentSource, 'getInitialPortfolioSnapshot') ||
    !Object.prototype.hasOwnProperty.call(siteContentSourceModule, 'getInitialSiteSnapshot')
  ) {
    return null
  }
  const getInitialPortfolioSnapshot = portfolioContentSource.getInitialPortfolioSnapshot
  const getInitialSiteSnapshot = siteContentSourceModule.getInitialSiteSnapshot
  if (
    typeof getInitialPortfolioSnapshot !== 'function' ||
    typeof getInitialSiteSnapshot !== 'function'
  ) {
    return null
  }
  const snapshot = getInitialPortfolioSnapshot(locale)
  const site = getInitialSiteSnapshot(locale)
  if (!snapshot || !site) {
    return null
  }
  return { snapshot, site }
}

interface PortfolioContextValue extends PortfolioSnapshot, PublicSiteSnapshot {
  loading: boolean
  error: string | null
  reload: () => void
  provided?: boolean
}

export type { PublicIdentity, PublicProfile, PublicSeo, PublicSocialLink }

const PortfolioContext = createContext<PortfolioContextValue>({
  ...EMPTY_SNAPSHOT,
  ...siteContentSourceModule.defaultSiteSnapshot(),
  loading: false,
  error: null,
  reload: () => undefined,
  provided: false,
})

export function PortfolioContentProvider({ children }: { children: ReactNode }) {
  const { locale } = useLocale()
  const [initialStatic] = useState<StaticInitialState | null>(() => getStaticInitialState(locale))
  const loadedLocaleRef = useRef<Locale | null>(initialStatic ? locale : null)
  const [snapshot, setSnapshot] = useState<PortfolioSnapshot>(
    () => initialStatic?.snapshot ?? EMPTY_SNAPSHOT,
  )
  const [site, setSite] = useState<PublicSiteSnapshot>(
    () => initialStatic?.site ?? siteContentSourceModule.defaultSiteSnapshot(),
  )
  const [loading, setLoading] = useState(initialStatic === null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (loadedLocaleRef.current === locale && reloadKey === 0) {
      return
    }

    let cancelled = false
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    Promise.all([
      portfolioContentSource.loadPortfolioSnapshot(locale, controller.signal),
      siteContentSourceModule.loadSiteSnapshot(locale, controller.signal),
    ])
      .then(([result, siteResult]) => {
        if (!cancelled && !controller.signal.aborted) {
          loadedLocaleRef.current = locale
          setSnapshot(result)
          setSite(siteResult)
        }
      })
      .catch((caught) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            caught instanceof Error ? caught.message : 'We could not load portfolio content.',
          )
        }
      })
      .finally(() => {
        if (!cancelled && !controller.signal.aborted) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [reloadKey, locale])

  useEffect(() => {
    const href = site.identity.faviconUrl
    if (!href || typeof document === 'undefined') {
      return
    }
    let link = document.head.querySelector<HTMLLinkElement>('link[rel~="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.setAttribute('href', href)
  }, [site.identity.faviconUrl])

  const reload = useCallback(() => setReloadKey((value) => value + 1), [])
  const value = useMemo(
    () => ({ ...snapshot, ...site, loading, error, reload, provided: true }),
    [snapshot, site, loading, error, reload],
  )

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
}

export function usePortfolioContent(): PortfolioContextValue {
  return useContext(PortfolioContext)
}
