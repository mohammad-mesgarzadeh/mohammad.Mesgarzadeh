import '@/features/admin/adminI18n'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus, RefreshCw, Search, X } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminEmptyState, AdminErrorPanel, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import { PostStatusBadge } from '@/features/admin/blog/components/PostStatusBadge'
import { listProjects, updateProjectStatus } from '../services/portfolioService'
import { portfolioImageUrl } from '../utils'
import type { AdminProject, AdminProjectCategory, ContentStatus } from '../types'

const STATUS_OPTIONS = ['', 'draft', 'published', 'archived']
const SORTS = [
  { value: 'updated_desc', label: 'Recently updated' },
  { value: 'title_asc', label: 'Title A–Z' },
  { value: 'order_asc', label: 'Display order ↑' },
  { value: 'order_desc', label: 'Display order ↓' },
]
const inputClass =
  'h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink'

export function AdminProjectsPage() {
  usePageMeta({
    title: 'Projects',
    description: 'Manage public portfolio projects.',
    path: '/admin/projects',
    noindex: true,
  })
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const q = searchParams.get('q')?.trim() ?? ''
  const status = searchParams.get('status')?.trim() ?? ''
  const categoryId = searchParams.get('categoryId')?.trim() ?? ''
  const sort = searchParams.get('sort')?.trim() ?? 'updated_desc'
  const [searchDraft, setSearchDraft] = useState(q)
  useEffect(() => setSearchDraft(q), [q])

  const [projects, setProjects] = useState<AdminProject[]>([])
  const [categories, setCategories] = useState<AdminProjectCategory[]>([])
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
  const seq = useRef(0)

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const current = ++seq.current
      if (mode === 'initial') setLoading(true)
      else setRefreshing(true)
      setError(null)
      try {
        const result = await listProjects({ page, perPage: 20, q, status, categoryId, sort })
        if (current !== seq.current) return
        setProjects(result.projects)
        setCategories(result.categories)
        setPagination(result.pagination)
      } catch (caught) {
        if (current === seq.current)
          setError(caught instanceof Error ? caught.message : 'We could not load projects.')
      } finally {
        if (current === seq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [page, q, status, categoryId, sort],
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
  const applySearch = (event: FormEvent) => {
    event.preventDefault()
    updateParams({ q: searchDraft.trim() || null, page: null })
  }
  const changeStatus = async (project: AdminProject, next: ContentStatus) => {
    setBusyId(project.id)
    setActionError(null)
    try {
      await updateProjectStatus(project.id, next)
      await load('refresh')
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not update project status.')
    } finally {
      setBusyId(null)
    }
  }
  const hasFilters = q !== '' || status !== '' || categoryId !== ''

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Projects"
        description="Create, edit, publish, and archive portfolio projects."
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
              to="/admin/projects/create"
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
            >
              <Plus aria-hidden className="size-4" />
              New project
            </Link>
          </>
        }
      />

      <div className="rounded-xl border border-line bg-surface p-4">
        <form
          onSubmit={applySearch}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        >
          <div className="lg:col-span-2">
            <label htmlFor="project-search" className="block text-xs font-semibold text-ink">
              Search
            </label>
            <div className="relative mt-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
              <input
                id="project-search"
                type="search"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Search title, slug, or summary…"
                className={cn(inputClass, 'pl-9')}
              />
            </div>
          </div>
          <div>
            <label htmlFor="project-status" className="block text-xs font-semibold text-ink">
              Status
            </label>
            <select
              id="project-status"
              value={status}
              onChange={(e) => updateParams({ status: e.target.value || null, page: null })}
              className={cn(inputClass, 'mt-1')}
            >
              {STATUS_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value === '' ? 'All statuses' : (value[0]?.toUpperCase() ?? '') + value.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="project-category" className="block text-xs font-semibold text-ink">
              Category
            </label>
            <select
              id="project-category"
              value={categoryId}
              onChange={(e) => updateParams({ categoryId: e.target.value || null, page: null })}
              className={cn(inputClass, 'mt-1')}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="project-sort" className="block text-xs font-semibold text-ink">
              Sort
            </label>
            <select
              id="project-sort"
              value={sort}
              onChange={(e) =>
                updateParams({
                  sort: e.target.value === 'updated_desc' ? null : e.target.value,
                  page: null,
                })
              }
              className={cn(inputClass, 'mt-1')}
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 lg:col-span-5">
            <button
              type="submit"
              className="h-10 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
            >
              Apply
            </button>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft('')
                  updateParams({ q: null, status: null, categoryId: null, page: null })
                }}
                className="inline-flex h-10 items-center gap-1 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink hover:border-ink"
              >
                <X aria-hidden className="size-4" /> Clear
              </button>
            ) : null}
          </div>
        </form>
      </div>

      {loading ? (
        <div aria-busy="true" className="overflow-hidden rounded-xl border border-line bg-surface">
          <span className="sr-only">Loading projects…</span>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse border-b border-line last:border-b-0" />
          ))}
        </div>
      ) : null}
      {!loading && error ? (
        <AdminErrorPanel
          title="Projects unavailable"
          message={error}
          onRetry={() => void load('refresh')}
        />
      ) : null}
      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-surface px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      {!loading && !error ? (
        projects.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface">
            <AdminEmptyState
              title={hasFilters ? 'No projects match these filters' : 'No projects yet'}
              description={hasFilters ? 'Try clearing the filters.' : 'Create the first project.'}
            />
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-line bg-paper-deep/60">
                  <tr>
                    {['Project', 'Category', 'Status', 'Order', 'Updated', 'Actions'].map(
                      (heading) => (
                        <th
                          key={heading}
                          scope="col"
                          className={cn(
                            'px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted',
                            heading === 'Actions' && 'text-right',
                          )}
                        >
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {projects.map((project) => (
                    <tr key={project.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3 align-top">
                        <div className="flex items-center gap-3">
                          {project.image ? (
                            <img
                              src={portfolioImageUrl(project.image)}
                              alt=""
                              className="h-12 w-16 shrink-0 border border-line object-cover"
                            />
                          ) : null}
                          <div>
                            <Link
                              to={`/admin/projects/${project.id}/edit`}
                              className="font-semibold text-ink hover:text-accent"
                            >
                              {project.title}
                            </Link>
                            <p className="mt-0.5 font-mono text-[11px] text-muted">
                              /{project.slug}
                            </p>
                            {project.featured ? (
                              <span className="mt-1 inline-block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-gold">
                                Featured
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">{project.categoryLabel}</td>
                      <td className="px-4 py-3 align-top">
                        <PostStatusBadge status={project.status} />
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">{project.displayOrder}</td>
                      <td className="px-4 py-3 align-top text-ink-soft">
                        {formatDateTime(project.updatedAt)}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Link
                            to={`/admin/projects/${project.id}/edit`}
                            className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                          >
                            Edit
                          </Link>
                          {project.status !== 'published' ? (
                            <button
                              type="button"
                              disabled={busyId === project.id}
                              onClick={() => void changeStatus(project, 'published')}
                              className="rounded-[var(--radius)] border border-forest/30 px-2.5 py-1 text-xs font-semibold text-forest hover:bg-forest hover:text-forest-ink disabled:opacity-50"
                            >
                              Publish
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === project.id}
                              onClick={() => void changeStatus(project, 'draft')}
                              className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50"
                            >
                              Unpublish
                            </button>
                          )}
                          {project.status !== 'archived' ? (
                            <button
                              type="button"
                              disabled={busyId === project.id}
                              onClick={() => void changeStatus(project, 'archived')}
                              className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:border-ink hover:text-ink disabled:opacity-50"
                            >
                              Archive
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination && pagination.totalPages > 1 ? (
              <nav
                aria-label="Projects pagination"
                className="flex items-center justify-between border-t border-line px-4 py-3"
              >
                <button
                  type="button"
                  disabled={!pagination.hasPreviousPage}
                  onClick={() => updateParams({ page: String(page - 1) })}
                  className="rounded-[var(--radius)] border border-line px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                >
                  Previous
                </button>
                <p className="text-xs text-muted">
                  Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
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
