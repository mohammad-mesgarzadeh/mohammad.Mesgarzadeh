import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminApiError } from '@/features/admin/api/client'
import type { ContactMessageDetail } from '@/features/admin/api/types'
import { getMessage } from '../services/messagesService'

export function useMessage(id: string) {
  const [message, setMessage] = useState<ContactMessageDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestSeq = useRef(0)

  const load = useCallback(async () => {
    const seq = ++requestSeq.current
    setLoading(true)
    setError(null)
    setNotFound(false)

    if (!/^[1-9][0-9]*$/.test(id)) {
      setMessage(null)
      setNotFound(true)
      setLoading(false)
      return
    }

    try {
      const result = await getMessage(id)
      if (seq === requestSeq.current) {
        setMessage(result)
      }
    } catch (caught) {
      if (seq === requestSeq.current) {
        if (caught instanceof AdminApiError && caught.status === 404) {
          setMessage(null)
          setNotFound(true)
        } else {
          setMessage(null)
          setError(
            caught instanceof Error ? caught.message : 'We could not load this inquiry right now.',
          )
        }
      }
    } finally {
      if (seq === requestSeq.current) {
        setLoading(false)
      }
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  return { message, setMessage, loading, notFound, error, refresh: load }
}
