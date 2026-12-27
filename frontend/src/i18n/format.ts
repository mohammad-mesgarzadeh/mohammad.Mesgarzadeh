import { LOCALE_META, type Locale } from './config'

const INTL_LOCALE: Record<Locale, string> = {
  en: 'en-US',
  fa: 'fa-IR',
}

const PERSIAN_CALENDAR_LOCALE = 'fa-IR-u-ca-persian'

function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function calendarLocale(locale: Locale): string {
  return locale === 'fa' ? PERSIAN_CALENDAR_LOCALE : INTL_LOCALE[locale]
}

export function formatDate(
  value: string | number | Date | null | undefined,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' },
): string {
  const date = toDate(value)
  if (!date) {
    return ''
  }
  try {
    return new Intl.DateTimeFormat(calendarLocale(locale), {
      timeZone: 'UTC',
      ...options,
    }).format(date)
  } catch {
    return new Intl.DateTimeFormat(INTL_LOCALE[locale], { timeZone: 'UTC', ...options }).format(
      date,
    )
  }
}

export function formatMonthYear(value: string | null | undefined, locale: Locale): string {
  const date = toDate(value && value.length === 10 ? `${value}T00:00:00Z` : value)
  if (!date) {
    return value ?? ''
  }
  return formatDate(date, locale, { month: 'short', year: 'numeric' })
}

export function formatDateTime(
  value: string | number | Date | null | undefined,
  locale: Locale,
): string {
  return formatDate(value, locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatNumber(
  value: number,
  locale: Locale,
  options: Intl.NumberFormatOptions = {},
): string {
  try {
    return new Intl.NumberFormat(INTL_LOCALE[locale], options).format(value)
  } catch {
    return String(value)
  }
}

export function formatPercent(value: number, locale: Locale): string {
  return formatNumber(value, locale, { style: 'percent', maximumFractionDigits: 1 })
}

export function formatRelativeDate(
  value: string | number | Date | null | undefined,
  locale: Locale,
  now: Date = new Date(),
): string {
  const date = toDate(value)
  if (!date) {
    return ''
  }
  const diffSeconds = Math.round((date.getTime() - now.getTime()) / 1000)
  const ranges: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['week', 60 * 60 * 24 * 7],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
  ]
  try {
    const formatter = new Intl.RelativeTimeFormat(INTL_LOCALE[locale], { numeric: 'auto' })
    for (const [unit, seconds] of ranges) {
      if (Math.abs(diffSeconds) >= seconds) {
        return formatter.format(Math.round(diffSeconds / seconds), unit)
      }
    }
    return formatter.format(diffSeconds, 'second')
  } catch {
    return formatDate(date, locale)
  }
}

export function formatReadingTime(minutes: number, locale: Locale): string {
  if (locale === 'fa') {
    return `${formatNumber(minutes, locale)} دقیقه مطالعه`
  }
  return `${formatNumber(minutes, locale)} min read`
}

export function localeHtmlLang(locale: Locale): string {
  return LOCALE_META[locale].htmlLang
}

export function localeDirection(locale: Locale): 'ltr' | 'rtl' {
  return LOCALE_META[locale].dir
}

export function localizedDigits(value: string, locale: Locale): string {
  if (locale !== 'fa') {
    return value
  }
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
  return value.replace(/\d/g, (digit) => digits[Number(digit)] ?? digit)
}
