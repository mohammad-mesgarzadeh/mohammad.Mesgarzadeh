import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/classNames'

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme()
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} theme`}
      title={`Switch to ${nextTheme} theme`}
      className={cn(
        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-line bg-transparent text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-paper',
        className,
      )}
    >
      {theme === 'dark' ? (
        <Sun aria-hidden className="size-[18px]" strokeWidth={1.8} />
      ) : (
        <Moon aria-hidden className="size-[18px]" strokeWidth={1.8} />
      )}
    </button>
  )
}
