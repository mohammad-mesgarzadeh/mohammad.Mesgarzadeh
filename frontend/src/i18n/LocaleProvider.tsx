import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router'
import i18n, { applyDocumentLocale } from '@/i18n'
import {
  ADMIN_LOCALE_STORAGE_KEY,
  DEFAULT_LOCALE,
  LOCALE_META,
  LOCALE_STORAGE_KEY,
  isAdminPath,
  localeFromPathname,
  readStoredLocale,
  stripLocalePrefix,
  withLocalePrefix,
  writeStoredLocale,
  type Locale,
} from './config'
import {
  formatDate as formatDateValue,
  formatDateTime as formatDateTimeValue,
  formatMonthYear as formatMonthYearValue,
  formatNumber as formatNumberValue,
  formatReadingTime as formatReadingTimeValue,
} from './format'
import { resolveEquivalentSlug } from './slugTranslations'

export interface LocaleContextValue {
  locale: Locale
  dir: 'ltr' | 'rtl'
  isRtl: boolean
  isAdmin: boolean
  setLocale: (locale: Locale) => void
  to: (path: string) => string
  formatDate: (
    value: string | number | Date | null | undefined,
    options?: Intl.DateTimeFormatOptions,
  ) => string
  formatMonthYear: (value: string | null | undefined) => string
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string
  formatDateTime: (value: string | number | Date | null | undefined) => string
  formatReadingTime: (minutes: number) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

function buildLocalizedPath(pathname: string, locale: Locale): string {
  const clean = stripLocalePrefix(pathname)
  if (locale === DEFAULT_LOCALE) {
    return clean
  }

  const projectMatch = clean.match(/^\/projects\/([^/]+)$/)
  if (projectMatch) {
    const slug = decodeURIComponent(projectMatch[1] ?? '')
    const equivalent = resolveEquivalentSlug('projects', slug, locale)
    return equivalent
      ? withLocalePrefix(`/projects/${encodeURIComponent(equivalent)}`, locale)
      : withLocalePrefix('/projects', locale)
  }

  const postMatch = clean.match(/^\/blog\/([^/]+)$/)
  if (postMatch) {
    const slug = decodeURIComponent(postMatch[1] ?? '')
    const equivalent = resolveEquivalentSlug('posts', slug, locale)
    return equivalent
      ? withLocalePrefix(`/blog/${encodeURIComponent(equivalent)}`, locale)
      : withLocalePrefix('/blog', locale)
  }

  return withLocalePrefix(clean, locale)
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const admin = isAdminPath(location.pathname)
  const [adminLocale, setAdminLocale] = useState<Locale>(
    () => readStoredLocale(ADMIN_LOCALE_STORAGE_KEY) ?? DEFAULT_LOCALE,
  )
  const routeLocale = localeFromPathname(location.pathname)
  const locale: Locale = admin ? adminLocale : routeLocale

  const syncLocale = useCallback((next: Locale) => {
    applyDocumentLocale(next)
    if (i18n.language !== next) {
      void i18n.changeLanguage(next)
    }
  }, [])

  useLayoutEffect(() => {
    syncLocale(locale)
  }, [locale, syncLocale])

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) {
        return
      }
      syncLocale(next)
      if (admin) {
        writeStoredLocale(ADMIN_LOCALE_STORAGE_KEY, next)
        setAdminLocale(next)
        return
      }
      writeStoredLocale(LOCALE_STORAGE_KEY, next)
      const targetPath = buildLocalizedPath(location.pathname, next)
      navigate(
        { pathname: targetPath, search: location.search, hash: location.hash },
        { replace: false },
      )
    },
    [admin, locale, location.hash, location.pathname, location.search, navigate, syncLocale],
  )

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      dir: LOCALE_META[locale].dir,
      isRtl: locale === 'fa',
      isAdmin: admin,
      setLocale,
      to: (path: string) => withLocalePrefix(path, locale),
      formatDate: (value, options) => formatDateValue(value, locale, options),
      formatMonthYear: (value) => formatMonthYearValue(value, locale),
      formatNumber: (value, options) => formatNumberValue(value, locale, options),
      formatDateTime: (value) => formatDateTimeValue(value, locale),
      formatReadingTime: (minutes) => formatReadingTimeValue(minutes, locale),
    }),
    [locale, admin, setLocale],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

const DEFAULT_CONTEXT: LocaleContextValue = {
  locale: DEFAULT_LOCALE,
  dir: 'ltr',
  isRtl: false,
  isAdmin: false,
  setLocale: () => undefined,
  to: (path: string) => path,
  formatDate: (value, options) => formatDateValue(value, DEFAULT_LOCALE, options),
  formatMonthYear: (value) => formatMonthYearValue(value, DEFAULT_LOCALE),
  formatNumber: (value, options) => formatNumberValue(value, DEFAULT_LOCALE, options),
  formatDateTime: (value) => formatDateTimeValue(value, DEFAULT_LOCALE),
  formatReadingTime: (minutes) => formatReadingTimeValue(minutes, DEFAULT_LOCALE),
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext) ?? DEFAULT_CONTEXT
}
