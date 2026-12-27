import type { StatusDistributionEntry } from '@/features/admin/api/types'
import { useTranslation } from 'react-i18next'
import { MessageStatusBadge } from '@/features/admin/ui/MessageStatusBadge'

export function StatusDistribution({
  entries,
  total,
}: {
  entries: StatusDistributionEntry[]
  total: number
}) {
  const { t } = useTranslation('admin')
  if (total === 0) {
    return (
      <p className="px-5 py-6 text-sm leading-relaxed text-muted">
        {t('dashboard.distributionEmpty')}
      </p>
    )
  }

  return (
    <ul className="space-y-4 px-5 py-5">
      {entries.map((entry) => (
        <li key={entry.status}>
          <div className="flex items-center justify-between gap-3">
            <MessageStatusBadge status={entry.status} />
            <span className="font-mono text-xs text-muted">
              {entry.count.toLocaleString()} · {entry.percentage}%
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep">
            <div className="h-full rounded-full bg-ink" style={{ width: `${entry.percentage}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
