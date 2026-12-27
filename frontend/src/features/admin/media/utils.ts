import { getAdminApiBaseUrl } from '@/features/admin/api/client'

export function adminMediaUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null
  }
  const trimmed = url.trim()
  if (trimmed === '') {
    return null
  }
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed
  }
  const base = getAdminApiBaseUrl()
  if (base && trimmed.startsWith('/')) {
    return `${base}${trimmed}`
  }
  return trimmed
}

export function absoluteAdminMediaUrl(url: string | null | undefined): string {
  const resolved = adminMediaUrl(url) ?? ''
  if (/^https?:\/\//i.test(resolved)) {
    return resolved
  }
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${resolved.startsWith('/') ? '' : '/'}${resolved}`
  }
  return resolved
}
