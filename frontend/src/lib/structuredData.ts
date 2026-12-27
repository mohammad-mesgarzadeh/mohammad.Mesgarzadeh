import { useEffect } from 'react'

export function useStructuredData(id: string, data: unknown): void {
  const serialized =
    data === null || data === undefined ? '' : JSON.stringify(data).replace(/</g, '\\u003c')
  useEffect(() => {
    if (typeof document === 'undefined') {
      return
    }
    let script = document.getElementById(id) as HTMLScriptElement | null
    if (serialized === '') {
      script?.remove()
      return
    }
    if (!script) {
      script = document.createElement('script')
      script.id = id
      script.type = 'application/ld+json'
      document.head.appendChild(script)
    }
    script.textContent = serialized
  }, [id, serialized])
}
