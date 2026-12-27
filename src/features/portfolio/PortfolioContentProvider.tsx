import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { loadPortfolioSnapshot, type PortfolioSnapshot } from './contentSource'

const EMPTY_SNAPSHOT: PortfolioSnapshot = {
  projects: [],
  projectCategories: [],
  services: [],
  skillGroups: [],
  skillCategories: [],
  experiences: [],
}

interface PortfolioContextValue extends PortfolioSnapshot {
  loading: boolean
  error: string | null
  reload: () => void
}

const PortfolioContext = createContext<PortfolioContextValue>({
  ...EMPTY_SNAPSHOT,
  loading: false,
  error: null,
  reload: () => undefined,
})

export function PortfolioContentProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<PortfolioSnapshot>(EMPTY_SNAPSHOT)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    loadPortfolioSnapshot()
      .then((result) => {
        if (!cancelled) {
          setSnapshot(result)
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(
            caught instanceof Error ? caught.message : 'We could not load portfolio content.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const reload = useCallback(() => setReloadKey((value) => value + 1), [])
  const value = useMemo(
    () => ({ ...snapshot, loading, error, reload }),
    [snapshot, loading, error, reload],
  )

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
}

export function usePortfolioContent(): PortfolioContextValue {
  return useContext(PortfolioContext)
}
