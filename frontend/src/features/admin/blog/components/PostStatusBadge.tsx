import { useTranslation } from 'react-i18next'
import type { PostStatus } from '@/features/blog/types'
import { cn } from '@/lib/cn'

const CLASSES: Record<PostStatus, string> = {
  draft: 'border-line bg-paper-deep text-ink-soft',
  published: 'border-forest bg-forest text-forest-ink',
  archived: 'border-line bg-paper text-muted',
}

export function PostStatusBadge({ status }: { status: PostStatus }) {
  const { t } = useTranslation('admin')
  const labels: Record<PostStatus, string> = {
    draft: t('statuses.draft'),
    published: t('statuses.published'),
    archived: t('statuses.archived'),
  }
  return (
    <span
      className={cn(
        'inline-flex items-center border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]',
        CLASSES[status],
      )}
    >
      {labels[status]}
    </span>
  )
}
