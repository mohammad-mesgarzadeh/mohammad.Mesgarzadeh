import { useCallback, useEffect, useRef, useState } from 'react'
import type { DashboardData } from '@/features/admin/api/types'
import { getDashboard } from '../services/dashboardService'

export function useDashboard() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestSeq = useRef(0)

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    const seq = ++requestSeq.current
    if (mode === 'initial') {
      setLoading(true)
    } else {
      setRefreshing(true)
    }
    setError(null)

    try {
      const result = await getDashboard()
      if (seq === requestSeq.current) {
        setData(result)
      }
    } catch (caught) {
      if (seq === requestSeq.current) {
        setError(
          caught instanceof Error ? caught.message : 'We could not load the dashboard right now.',
        )
      }
    } finally {
      if (seq === requestSeq.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    void load('initial')
  }, [load])

  return {
    data,
    loading,
    refreshing,
    error,
    refresh: () => load('refresh'),
  }
}
