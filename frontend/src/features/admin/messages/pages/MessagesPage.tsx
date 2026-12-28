import '@/features/admin/adminI18n'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Inbox, RefreshCw, Search, X } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import type { MessageStatus } from '@/features/admin/api/types'
import { AdminEmptyState, AdminErrorPanel, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { MessagesPagination } from '../components/MessagesPagination'
import { MessagesTable } from '../components/MessagesTable'
import { useMessages } from '../hooks/useMessages'

const PER_PAGE_OPTIONS = [10, 20, 50]
const STATUS_FILTERS: { value: '' | MessageStatus; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'read', label: 'Read' },
  { value: 'archived', label: 'Archived' },
]

function MessagesSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="overflow-hidden rounded-xl border border-line bg-surface"
    >
      <span className="sr-only">Loading inquiries…</span>
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-b-0"
        >
          <div className="size-8 animate-pulse rounded-full bg-paper-deep" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-1/3 animate-pulse rounded bg-paper-deep" />
            <div className="h-3 w-1/4 animate-pulse rounded bg-paper-deep" />
          </div>
          <div className="h-5 w-16 animate-pulse rounded-full bg-paper-deep" />
        </div>
      ))}
    </div>
  )
}

export function MessagesPage() {
  usePageMeta({
    title: 'Contact messages',
    description: 'Review, search, and triage contact inquiries submitted through the portfolio.',
    path: '/admin/messages',
    noindex: true,
  })

  const [searchParams, setSearchParams] = useSearchParams()

  const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const rawPerPage = Number.parseInt(searchParams.get('perPage') ?? '20', 10)
  const perPage = PER_PAGE_OPTIONS.includes(rawPerPage) ? rawPerPage : 20
  const rawStatus = searchParams.get('status')
  const status: '' | MessageStatus =
    rawStatus === 'new' || rawStatus === 'read' || rawStatus === 'archived' ? rawStatus : ''
  const q = searchParams.get('q')?.trim() ?? ''

  const [searchDraft, setSearchDraft] = useState(q)
  useEffect(() => {
    setSearchDraft(q)
  }, [q])

  const { data, loading, refreshing, error, refresh } = useMessages({ page, perPage, status, q })

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === '') {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    }
    setSearchParams(next, { replace: true })
  }

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = searchDraft.trim()
    updateParams({ q: trimmed !== '' ? trimmed : null, page: null })
  }

  const clearSearch = () => {
    setSearchDraft('')
    updateParams({ q: null, page: null })
  }

  const clearFilters = () => {
    setSearchDraft('')
    updateParams({ q: null, status: null, page: null })
  }

  const hasFilters = q !== '' || status !== ''

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Contact messages"
        description="Search, filter, and triage inquiries submitted through the public contact form."
        actions={
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60"
          >
            <RefreshCw aria-hidden className={cn('size-4', refreshing && 'animate-spin')} />
            Refresh
          </button>
        }
      />

      <div className="rounded-xl border border-line bg-surface p-4">
        <form
          role="search"
          onSubmit={handleSearchSubmit}
          className="flex flex-wrap items-center gap-2"
        >
          <label htmlFor="message-search" className="sr-only">
            Search inquiries
          </label>
          <div className="relative min-w-[220px] flex-1">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <input
              id="message-search"
              type="search"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Search name, email, subject, or message"
              className="h-10 w-full rounded-[var(--radius)] border border-line bg-paper pl-9 pr-9 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            {searchDraft !== '' ? (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded text-muted transition-colors hover:text-ink"
              >
                <X aria-hidden className="size-4" />
              </button>
            ) : null}
          </div>
          <button
            type="submit"
            className="h-10 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper transition-colors hover:bg-accent hover:text-accent-ink"
          >
            Search
          </button>
        </form>

        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter by status"
        >
          <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Status
          </span>
          {STATUS_FILTERS.map((filter) => {
            const active = status === filter.value
            return (
              <button
                key={filter.label}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateParams({ status: filter.value === '' ? null : filter.value, page: null })
                }
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-surface text-ink-soft hover:border-ink hover:text-ink',
                )}
              >
                {filter.label}
              </button>
            )
          })}
        </div>
      </div>

      {loading ? <MessagesSkeleton /> : null}

      {!loading && error ? (
        <AdminErrorPanel
          title="Inquiries unavailable"
          message={error}
          onRetry={() => void refresh()}
        />
      ) : null}

      {!loading && !error && data ? (
        data.messages.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface">
            <AdminEmptyState
              icon={<Inbox aria-hidden className="size-5" />}
              title={hasFilters ? 'No inquiries match these filters' : 'No inquiries yet'}
              description={
                hasFilters
                  ? 'Try a different search term or clear the status filter to see all inquiries.'
                  : 'New contact requests will appear here as soon as a visitor submits the form.'
              }
              action={
                hasFilters ? (
                  <button type="button" onClick={clearFilters} className={OUTLINE_BUTTON}>
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
              <MessagesTable messages={data.messages} />
            </div>
            <MessagesPagination
              pagination={data.pagination}
              onPageChange={(nextPage) =>
                updateParams({ page: nextPage <= 1 ? null : String(nextPage) })
              }
              onPerPageChange={(nextPerPage) =>
                updateParams({ perPage: String(nextPerPage), page: null })
              }
            />
          </div>
        )
      ) : null}
    </div>
  )
}
