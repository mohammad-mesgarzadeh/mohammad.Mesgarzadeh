import { useCallback, useEffect, useRef, useState } from 'react'
import type { MessagesPage, MessageStatus } from '@/features/admin/api/types'
import { listMessages } from '../services/messagesService'

export interface MessagesFilters {
  page: number
  perPage: number
  status: MessageStatus | ''
  q: string
}

export function useMessages(filters: MessagesFilters) {
  const [data, setData] = useState<MessagesPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestSeq = useRef(0)
  const { page, perPage, status, q } = filters

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const seq = ++requestSeq.current
      if (mode === 'initial') {
        setLoading(true)
      } else {
        setRefreshing(true)
      }
      setError(null)

      try {
        const result = await listMessages({ page, perPage, status, q })
        if (seq === requestSeq.current) {
          setData(result)
        }
      } catch (caught) {
        if (seq === requestSeq.current) {
          setError(
            caught instanceof Error ? caught.message : 'We could not load inquiries right now.',
          )
        }
      } finally {
        if (seq === requestSeq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [page, perPage, status, q],
  )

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
