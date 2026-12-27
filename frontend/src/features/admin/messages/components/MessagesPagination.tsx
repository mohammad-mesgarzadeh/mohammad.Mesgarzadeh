import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PaginationMeta } from '@/features/admin/api/types'
import { cn } from '@/lib/cn'

const PER_PAGE_OPTIONS = [10, 20, 50]

export function MessagesPagination({
  pagination,
  onPageChange,
  onPerPageChange,
}: {
  pagination: PaginationMeta
  onPageChange: (page: number) => void
  onPerPageChange: (perPage: number) => void
}) {
  const { page, perPage, total, totalPages, hasNextPage, hasPreviousPage } = pagination
  const start = total === 0 ? 0 : (page - 1) * perPage + 1
  const end = Math.min(total, page * perPage)

  const navButton =
    'inline-flex h-8 items-center gap-1 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p className="text-sm text-muted" aria-live="polite">
        {total === 0 ? 'No inquiries' : `Showing ${start}–${end} of ${total}`}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-muted">
          Rows per page
          <select
            value={perPage}
            onChange={(event) => onPerPageChange(Number(event.target.value))}
            className="h-8 rounded-[var(--radius)] border border-line bg-surface px-2 text-sm text-ink outline-none focus:border-accent"
          >
            {PER_PAGE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <nav aria-label="Pagination" className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={!hasPreviousPage}
            className={navButton}
          >
            <ChevronLeft aria-hidden className="size-4" />
            Previous
          </button>
          <span className="px-1 font-mono text-[11px] text-muted">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={!hasNextPage}
            className={cn(navButton)}
          >
            Next
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </nav>
      </div>
    </div>
  )
}
