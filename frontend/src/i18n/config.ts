export type Locale = 'en' | 'fa'

export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'fa'] as const
export const DEFAULT_LOCALE: Locale = 'en'
export const FALLBACK_LOCALE: Locale = 'en'

export const LOCALE_STORAGE_KEY = 'mm-locale'
export const ADMIN_LOCALE_STORAGE_KEY = 'mm-admin-locale'

export const LOCALE_META: Record<
  Locale,
  { label: string; nativeLabel: string; htmlLang: string; dir: 'ltr' | 'rtl'; ogLocale: string }
> = {
  en: {
    label: 'English',
    nativeLabel: 'English',
    htmlLang: 'en',
    dir: 'ltr',
    ogLocale: 'en_US',
  },
  fa: {
    label: 'Persian',
    nativeLabel: 'فارسی',
    htmlLang: 'fa',
    dir: 'rtl',
    ogLocale: 'fa_IR',
  },
}

export const PERSIAN_ROUTE_PREFIX = '/fa'

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'fa'
}

export function normalizeLocale(value: string | null | undefined): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE
}

export function localeFromPathname(pathname: string): Locale {
  if (pathname === PERSIAN_ROUTE_PREFIX || pathname.startsWith(`${PERSIAN_ROUTE_PREFIX}/`)) {
    return 'fa'
  }
  return DEFAULT_LOCALE
}

export function stripLocalePrefix(pathname: string): string {
  if (pathname === PERSIAN_ROUTE_PREFIX) {
    return '/'
  }
  if (pathname.startsWith(`${PERSIAN_ROUTE_PREFIX}/`)) {
    return pathname.slice(PERSIAN_ROUTE_PREFIX.length) || '/'
  }
  return pathname || '/'
}

export function withLocalePrefix(pathname: string, locale: Locale): string {
  const clean = stripLocalePrefix(pathname)
  if (locale === 'fa') {
    return clean === '/' ? PERSIAN_ROUTE_PREFIX : `${PERSIAN_ROUTE_PREFIX}${clean}`
  }
  return clean
}

export function readStoredLocale(key: string): Locale | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    const stored = window.localStorage.getItem(key)
    return isLocale(stored) ? stored : null
  } catch {
    return null
  }
}

export function writeStoredLocale(key: string, locale: Locale): void {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.localStorage.setItem(key, locale)
  } catch {
    // Storage can be unavailable in privacy-restricted browsing contexts.
  }
}

export function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}
