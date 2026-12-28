import '@/features/admin/adminI18n'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus, RefreshCw, Search, X } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminEmptyState, AdminErrorPanel, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import { listServices, updateServiceStatus } from '../services/portfolioService'
import type { AdminService } from '../types'

const inputClass =
  'h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink'

export function AdminServicesPage() {
  usePageMeta({
    title: 'Services',
    description: 'Manage public services.',
    path: '/admin/services',
    noindex: true,
  })
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const q = searchParams.get('q')?.trim() ?? ''
  const active = searchParams.get('active') ?? ''
  const [searchDraft, setSearchDraft] = useState(q)
  useEffect(() => setSearchDraft(q), [q])
  const [services, setServices] = useState<AdminService[]>([])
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
  const [notice, setNotice] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const seq = useRef(0)

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const current = ++seq.current
      if (mode === 'initial') setLoading(true)
      else setRefreshing(true)
      setError(null)
      try {
        const result = await listServices({ page, perPage: 20, q, active })
        if (current !== seq.current) return
        setServices(result.services)
        setPagination(result.pagination)
      } catch (caught) {
        if (current === seq.current)
          setError(caught instanceof Error ? caught.message : 'We could not load services.')
      } finally {
        if (current === seq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [page, q, active],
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
  const toggleActive = async (service: AdminService) => {
    setBusyId(service.id)
    setActionError(null)
    setNotice(null)
    try {
      const updated = await updateServiceStatus(service.id, !service.isActive)
      setNotice(
        updated.warning ?? (updated.isActive ? 'Service activated.' : 'Service deactivated.'),
      )
      await load('refresh')
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not update service status.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Services"
        description="Manage public services while keeping existing service identifiers stable."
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
              to="/admin/services/create"
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
            >
              <Plus aria-hidden className="size-4" />
              New service
            </Link>
          </>
        }
      />
      <div className="rounded-xl border border-line bg-surface p-4">
        <form onSubmit={submitSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="service-search" className="block text-xs font-semibold text-ink">
              Search
            </label>
            <div className="relative mt-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
              <input
                id="service-search"
                type="search"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                className={cn(inputClass, 'pl-9')}
                placeholder="Search service id, title, summary…"
              />
            </div>
          </div>
          <div>
            <label htmlFor="service-active" className="block text-xs font-semibold text-ink">
              Status
            </label>
            <select
              id="service-active"
              value={active}
              onChange={(e) => updateParams({ active: e.target.value || null, page: null })}
              className={cn(inputClass, 'mt-1')}
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <button
            type="submit"
            className="h-10 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
          >
            Apply
          </button>
          {q || active ? (
            <button
              type="button"
              onClick={() => {
                setSearchDraft('')
                updateParams({ q: null, active: null, page: null })
              }}
              className="inline-flex h-10 items-center gap-1 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink"
            >
              <X aria-hidden className="size-4" />
              Clear
            </button>
          ) : null}
        </form>
      </div>
      {notice ? (
        <div
          role="status"
          className="rounded-xl border border-gold/50 bg-surface px-4 py-3 text-sm text-ink"
        >
          {notice}
        </div>
      ) : null}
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
          <span className="sr-only">Loading services…</span>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse border-b border-line last:border-b-0" />
          ))}
        </div>
      ) : null}
      {!loading && error ? (
        <AdminErrorPanel
          title="Services unavailable"
          message={error}
          onRetry={() => void load('refresh')}
        />
      ) : null}
      {!loading && !error ? (
        services.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface">
            <AdminEmptyState
              title="No services found"
              description="Create a service to display it on the site."
            />
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-line bg-paper-deep/60">
                  <tr>
                    {[
                      'Service',
                      'Identifier',
                      'Status',
                      'Inquiries',
                      'Order',
                      'Updated',
                      'Actions',
                    ].map((h) => (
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
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {services.map((service) => (
                    <tr key={service.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-ink">
                          {service.number} · {service.title}
                        </p>
                        <p className="mt-0.5 max-w-md text-xs text-muted">{service.summary}</p>
                      </td>
                      <td className="px-4 py-3 align-top font-mono text-xs text-ink-soft">
                        {service.id}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <span
                          className={cn(
                            'inline-flex border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]',
                            service.isActive
                              ? 'border-forest bg-forest text-forest-ink'
                              : 'border-line bg-paper text-muted',
                          )}
                        >
                          {service.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">
                        {service.contactMessageCount}
                        {service.contactMessageCount > 0 ? (
                          <p className="mt-0.5 max-w-[150px] text-[11px] text-muted">
                            Referenced by historical inquiries
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">{service.displayOrder}</td>
                      <td className="px-4 py-3 align-top text-ink-soft">
                        {formatDateTime(service.updatedAt)}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Link
                            to={`/admin/services/${service.id}/edit`}
                            className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === service.id}
                            onClick={() => void toggleActive(service)}
                            className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50"
                          >
                            {service.isActive ? 'Deactivate' : 'Activate'}
                          </button>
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
