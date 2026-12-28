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
    <article className="tick-frame group border border-line bg-surface p-5 transition-colors duration-200 hover:border-line-strong">
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          {label}
        </p>
        <span className="grid size-8 shrink-0 place-items-center border border-line bg-paper-deep text-ink-soft transition-colors duration-200 group-hover:border-accent/40 group-hover:text-accent">
          <Icon aria-hidden className="size-4" strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-ink">
        {formatNumber(value)}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </article>
  )
}
