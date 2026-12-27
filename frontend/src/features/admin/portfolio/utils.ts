import { adminMediaUrl } from '@/features/admin/media/utils'

export function portfolioImageUrl(url: string | null | undefined): string {
  if (!url) {
    return ''
  }
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) {
    return url
  }
  if (url.startsWith('/media/')) {
    return adminMediaUrl(url) ?? url
  }
  return url.startsWith('/') ? url : `/${url}`
}

export function linesToList(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function commaToList(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}
