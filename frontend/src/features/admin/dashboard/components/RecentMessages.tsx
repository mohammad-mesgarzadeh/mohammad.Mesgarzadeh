import { Link } from 'react-router'
import { ArrowUpRight, Inbox } from 'lucide-react'
import type { MessageSummary } from '@/features/admin/api/types'
import { AdminEmptyState } from '@/features/admin/ui/AdminStates'
import { MessageStatusBadge } from '@/features/admin/ui/MessageStatusBadge'
import { useTranslation } from 'react-i18next'
import { formatDate, initialsOf } from '@/features/admin/utils/format'

export function RecentMessages({ messages }: { messages: MessageSummary[] }) {
  const { t } = useTranslation('admin')
  if (messages.length === 0) {
    return (
      <AdminEmptyState
        icon={<Inbox aria-hidden className="size-5" />}
        title={t('dashboard.noRecentInquiries')}
        description={t('dashboard.noRecentInquiriesDesc')}
      />
    )
  }

  return (
    <ul className="divide-y divide-line">
      {messages.map((message) => (
        <li key={message.id}>
          <Link
            to={`/admin/messages/${message.id}`}
            className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-paper-deep/40"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-paper-deep font-mono text-[11px] font-semibold uppercase text-ink-soft">
              {initialsOf(message.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">
                {message.subject}
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted">
                {message.name} · {message.email}
              </span>
            </span>
            <span className="hidden flex-col items-end gap-1 sm:flex">
              <MessageStatusBadge status={message.status} />
              <time className="font-mono text-[10px] text-muted">
                {formatDate(message.createdAt)}
              </time>
            </span>
            <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
