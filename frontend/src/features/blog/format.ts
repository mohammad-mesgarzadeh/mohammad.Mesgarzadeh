import { formatDate } from '@/i18n/format'

export function formatBlogDate(value: string | null | undefined, locale?: 'en' | 'fa'): string {
  if (!value) {
    return ''
  }
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  const resolvedLocale =
    locale ??
    (typeof document !== 'undefined' && document.documentElement.lang === 'fa' ? 'fa' : 'en')
  try {
    return formatDate(date, resolvedLocale, { dateStyle: 'long' })
  } catch {
    return new Intl.DateTimeFormat(resolvedLocale === 'fa' ? 'fa-IR' : 'en-US', {
      dateStyle: 'long',
    }).format(date)
  }
}
