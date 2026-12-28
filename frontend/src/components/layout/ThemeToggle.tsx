import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/classNames'
import '@/i18n'

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme()
  const { t } = useTranslation('common')
  const isDark = theme === 'dark'
  const label = isDark ? t('switchToLightTheme') : t('switchToDarkTheme')

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-line bg-transparent text-ink transition-[color,background-color,border-color,transform] duration-200 hover:border-ink hover:bg-ink hover:text-paper active:scale-95',
        className,
      )}
    >
      <span key={theme} className="theme-icon inline-flex">
        {isDark ? (
          <Sun aria-hidden className="size-[18px]" strokeWidth={1.8} />
        ) : (
          <Moon aria-hidden className="size-[18px]" strokeWidth={1.8} />
        )}
      </span>
    </button>
  )
}
