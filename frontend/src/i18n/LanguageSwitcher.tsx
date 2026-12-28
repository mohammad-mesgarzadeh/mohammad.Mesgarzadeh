import { useEffect, useState } from 'react'
import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocale } from './LocaleProvider'
import { LOCALE_META, SUPPORTED_LOCALES, type Locale } from './config'
import { cn } from '@/lib/cn'

export function LanguageSwitcher({ className }: { className?: string }) {
  const { t } = useTranslation('common')
  const { locale, setLocale } = useLocale()
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    if (!announcement) {
      return
    }
    const timer = window.setTimeout(() => setAnnouncement(''), 3000)
    return () => window.clearTimeout(timer)
  }, [announcement])

  const handleSelect = (next: Locale) => {
    if (next === locale) {
      return
    }
    setLocale(next)
    setAnnouncement(t('languageChanged', { language: LOCALE_META[next].nativeLabel }))
  }

  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      <Languages aria-hidden className="size-4 me-0.5 text-muted" />
      <div
        role="group"
        aria-label={t('languageSwitcher')}
        className="inline-flex items-center rounded-[var(--radius)] border border-line bg-surface p-0.5"
      >
        {SUPPORTED_LOCALES.map((option) => {
          const active = option === locale
          const label = option === 'en' ? t('english') : t('persian')
          const switchLabel = option === 'fa' ? t('switchToPersian') : t('switchToEnglish')
          return (
            <button
              key={option}
              type="button"
              lang={option}
              onClick={() => handleSelect(option)}
              aria-pressed={active}
              aria-label={`${label} — ${switchLabel}`}
              title={switchLabel}
              className={cn(
                'rounded-[calc(var(--radius)-2px)] px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors',
                active ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/5 hover:text-ink',
              )}
            >
              {label}
            </button>
          )
        })}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}
