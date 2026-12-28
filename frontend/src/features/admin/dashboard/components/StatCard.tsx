import type { LucideIcon } from 'lucide-react'
import { useLocale } from '@/i18n/LocaleProvider'

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string
  value: number
  hint: string
  icon: LucideIcon
}) {
  const { formatNumber } = useLocale()
  return (
    <article className="stat-card tick-frame group border border-line bg-surface p-5 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_20px_40px_-32px_rgb(0_0_0/0.45)]">
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          {label}
        </p>
        <span className="grid size-8 shrink-0 place-items-center border border-line bg-paper-deep text-ink-soft transition-colors duration-200 group-hover:border-accent/50 group-hover:bg-accent-soft group-hover:text-accent">
          <Icon aria-hidden className="size-4" strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-4 font-display text-4xl font-semibold leading-none tracking-[-0.04em] text-ink">
        {formatNumber(value)}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </article>
  )
}
