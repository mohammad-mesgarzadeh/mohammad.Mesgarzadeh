import '@/features/admin/adminI18n'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus, RefreshCw, X } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminEmptyState, AdminErrorPanel, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDate, formatDateTime } from '@/features/admin/utils/format'
import { PostStatusBadge } from '@/features/admin/blog/components/PostStatusBadge'
import {
  deleteExperience,
  listExperiences,
  updateExperienceStatus,
} from '../services/portfolioService'
import type { AdminExperience, ContentStatus } from '../types'

const inputClass =
  'h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink'

export function AdminExperiencePage() {
  usePageMeta({
    title: 'Experience',
    description: 'Manage professional experience entries.',
    path: '/admin/experience',
    noindex: true,
  })
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const q = searchParams.get('q')?.trim() ?? ''
  const status = searchParams.get('status')?.trim() ?? ''
  const [searchDraft, setSearchDraft] = useState(q)
  useEffect(() => setSearchDraft(q), [q])
  const [experiences, setExperiences] = useState<AdminExperience[]>([])
  const [pagination, setPagination] = useState<{
    page: number
    totalPages: number
    total: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const seq = useRef(0)

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const current = ++seq.current
      if (mode === 'initial') setLoading(true)
      else setRefreshing(true)
      setError(null)
      try {
        const result = await listExperiences({ page, perPage: 20, q, status })
        if (current !== seq.current) return
        setExperiences(result.experiences)
        setPagination(result.pagination)
      } catch (caught) {
        if (current === seq.current)
          setError(
            caught instanceof Error ? caught.message : 'We could not load experience entries.',
          )
      } finally {
        if (current === seq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [page, q, status],
  )
  useEffect(() => {
    void load('initial')
  }, [load])

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(updates)) {
      if (!value) next.delete(key)
      else next.set(key, value)
    }
    setSearchParams(next, { replace: true })
  }
  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    updateParams({ q: searchDraft.trim() || null, page: null })
  }
  const changeStatus = async (experience: AdminExperience, next: ContentStatus) => {
    setBusyId(experience.id)
    setActionError(null)
    try {
      await updateExperienceStatus(experience.id, next)
      await load('refresh')
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : 'Could not update experience status.',
      )
    } finally {
      setBusyId(null)
    }
  }
  const handleDelete = async (experience: AdminExperience) => {
    setBusyId(experience.id)
    setActionError(null)
    try {
      await deleteExperience(experience.id)
      setConfirmId(null)
      await load('refresh')
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : 'Could not delete experience entry.',
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Experience"
        description="Add verified roles manually. No placeholder or fabricated work history is included."
        actions={
          <>
            <button
              type="button"
              onClick={() => void load('refresh')}
              disabled={refreshing || loading}
              className={cn(OUTLINE_BUTTON, 'h-10')}
            >
              <RefreshCw aria-hidden className={cn('size-4', refreshing && 'animate-spin')} />
              Refresh
            </button>
            <Link
              to="/admin/experience/create"
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
            >
              <Plus aria-hidden className="size-4" />
              New experience
            </Link>
          </>
        }
      />
      <div className="rounded-xl border border-line bg-surface p-4">
        <form onSubmit={submitSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="exp-search" className="block text-xs font-semibold text-ink">
              Search
            </label>
            <input
              id="exp-search"
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              className={cn(inputClass, 'mt-1')}
              placeholder="Search role, organization, or description…"
            />
          </div>
          <div>
            <label htmlFor="exp-status" className="block text-xs font-semibold text-ink">
              Status
            </label>
            <select
              id="exp-status"
              value={status}
              onChange={(e) => updateParams({ status: e.target.value || null, page: null })}
              className={cn(inputClass, 'mt-1')}
            >
              <option value="">All</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <button
            type="submit"
            className="h-10 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
          >
            Apply
          </button>
          {q || status ? (
            <button
              type="button"
              onClick={() => {
                setSearchDraft('')
                updateParams({ q: null, status: null, page: null })
              }}
              className="inline-flex h-10 items-center gap-1 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink"
            >
              <X aria-hidden className="size-4" />
              Clear
            </button>
          ) : null}
        </form>
      </div>
      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-surface px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}
      {loading ? (
        <div aria-busy="true" className="overflow-hidden rounded-xl border border-line bg-surface">
          <span className="sr-only">Loading experience…</span>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse border-b border-line last:border-b-0" />
          ))}
        </div>
      ) : null}
      {!loading && error ? (
        <AdminErrorPanel
          title="Experience unavailable"
          message={error}
          onRetry={() => void load('refresh')}
        />
      ) : null}
      {!loading && !error ? (
        experiences.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface">
            <AdminEmptyState
              title="No experience entries yet"
              description="The public timeline shows an honest empty state until real roles are added here."
            />
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-line bg-paper-deep/60">
                  <tr>
                    {['Role', 'Organization', 'Dates', 'Status', 'Order', 'Updated', 'Actions'].map(
                      (h) => (
                        <th
                          key={h}
                          scope="col"
                          className={cn(
                            'px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted',
                            h === 'Actions' && 'text-right',
                          )}
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {experiences.map((exp) => (
                    <tr key={exp.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-ink">{exp.positionTitle}</p>
                        {exp.location ? (
                          <p className="mt-0.5 text-xs text-muted">{exp.location}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">
                        {exp.organization}
                        {exp.employmentType ? (
                          <p className="mt-0.5 text-xs text-muted">{exp.employmentType}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">
                        {formatDate(exp.startDate)} —{' '}
                        {exp.isCurrent ? 'Present' : formatDate(exp.endDate)}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <PostStatusBadge status={exp.status} />
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">{exp.displayOrder}</td>
                      <td className="px-4 py-3 align-top text-ink-soft">
                        {formatDateTime(exp.updatedAt)}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Link
                            to={`/admin/experience/${exp.id}/edit`}
                            className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                          >
                            Edit
                          </Link>
                          {exp.status !== 'published' ? (
                            <button
                              type="button"
                              disabled={busyId === exp.id}
                              onClick={() => void changeStatus(exp, 'published')}
                              className="rounded-[var(--radius)] border border-forest/30 px-2.5 py-1 text-xs font-semibold text-forest hover:bg-forest hover:text-forest-ink disabled:opacity-50"
                            >
                              Publish
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === exp.id}
                              onClick={() => void changeStatus(exp, 'draft')}
                              className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50"
                            >
                              Unpublish
                            </button>
                          )}
                          {confirmId === exp.id ? (
                            <>
                              <button
                                type="button"
                                disabled={busyId === exp.id}
                                onClick={() => void handleDelete(exp)}
                                className="rounded-[var(--radius)] bg-destructive px-2.5 py-1 text-xs font-semibold text-destructive-foreground disabled:opacity-60"
                              >
                                Confirm delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmId(null)}
                                className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmId(exp.id)}
                              className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:border-destructive hover:text-destructive"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination && pagination.totalPages > 1 ? (
              <nav className="flex items-center justify-between border-t border-line px-4 py-3">
                <button
                  type="button"
                  disabled={!pagination.hasPreviousPage}
                  onClick={() => updateParams({ page: String(page - 1) })}
                  className="rounded-[var(--radius)] border border-line px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                >
                  Previous
                </button>
                <p className="text-xs text-muted">
                  Page {pagination.page} of {pagination.totalPages}
                </p>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => updateParams({ page: String(page + 1) })}
                  className="rounded-[var(--radius)] border border-line px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                >
                  Next
                </button>
              </nav>
            ) : null}
          </div>
        )
      ) : null}
    </div>
  )
}
