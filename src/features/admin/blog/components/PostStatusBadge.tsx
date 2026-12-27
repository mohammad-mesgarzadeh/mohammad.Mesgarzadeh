import type { PostStatus } from '@/features/blog/types'
import { cn } from '@/lib/cn'

const LABELS: Record<PostStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
}

const CLASSES: Record<PostStatus, string> = {
  draft: 'border-line bg-paper-deep text-ink-soft',
  published: 'border-forest bg-forest text-forest-ink',
  archived: 'border-line bg-paper text-muted',
}

export function PostStatusBadge({ status }: { status: PostStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]',
        CLASSES[status],
      )}
    >
      {LABELS[status]}
    </span>
  )
}
