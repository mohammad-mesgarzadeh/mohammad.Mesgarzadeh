import type { MessageStatus } from '@/features/admin/api/types'
import { cn } from '@/lib/cn'
import { messageStatusLabel } from '@/features/admin/utils/format'

const STATUS_STYLES: Record<MessageStatus, string> = {
  new: 'border-transparent bg-accent text-accent-ink',
  read: 'border-transparent bg-forest text-forest-ink',
  archived: 'border-line bg-paper-deep text-ink-soft',
}

export function MessageStatusBadge({
  status,
  className,
}: {
  status: MessageStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]',
        STATUS_STYLES[status],
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'size-1.5 rounded-full',
          status === 'new' ? 'bg-accent-ink' : status === 'read' ? 'bg-forest-ink' : 'bg-muted',
        )}
      />
      {messageStatusLabel(status)}
    </span>
  )
}
