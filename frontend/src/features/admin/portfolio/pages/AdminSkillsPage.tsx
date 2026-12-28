import '@/features/admin/adminI18n'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus, RefreshCw, Search, X } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminEmptyState, AdminErrorPanel, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import { deleteSkill, listSkills } from '../services/portfolioService'
import { portfolioImageUrl } from '../utils'
import type { AdminSkill, AdminSkillCategory } from '../types'

const inputClass =
  'h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink'

export function AdminSkillsPage() {
  usePageMeta({
    title: 'Skills',
    description: 'Manage skills and categories.',
    path: '/admin/skills',
    noindex: true,
  })
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const q = searchParams.get('q')?.trim() ?? ''
  const categoryId = searchParams.get('categoryId')?.trim() ?? ''
  const active = searchParams.get('active') ?? ''
  const [searchDraft, setSearchDraft] = useState(q)
  useEffect(() => setSearchDraft(q), [q])
  const [skills, setSkills] = useState<AdminSkill[]>([])
  const [categories, setCategories] = useState<AdminSkillCategory[]>([])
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
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const seq = useRef(0)

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const current = ++seq.current
      if (mode === 'initial') setLoading(true)
      else setRefreshing(true)
      setError(null)
      try {
        const result = await listSkills({ page, perPage: 50, q, categoryId, active })
        if (current !== seq.current) return
        setSkills(result.skills)
        setCategories(result.categories)
        setPagination(result.pagination)
      } catch (caught) {
        if (current === seq.current)
          setError(caught instanceof Error ? caught.message : 'We could not load skills.')
      } finally {
        if (current === seq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [page, q, categoryId, active],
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
  const handleDelete = async (skill: AdminSkill) => {
    setDeletingId(skill.id)
    setActionError(null)
    try {
      await deleteSkill(skill.id)
      setConfirmId(null)
      await load('refresh')
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not delete skill.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Skills"
        description="Manage skills, categories, featured selections, and visibility."
        actions={
          <>
            <Link
              to="/admin/skill-categories"
              className="inline-flex h-10 items-center rounded-[var(--radius)] border border-line bg-surface px-4 text-sm font-semibold text-ink hover:border-ink"
            >
              Skill categories
            </Link>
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
              to="/admin/skills/create"
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
            >
              <Plus aria-hidden className="size-4" />
              New skill
            </Link>
          </>
        }
      />
      <div className="rounded-xl border border-line bg-surface p-4">
        <form
          onSubmit={submitSearch}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
        >
          <div>
            <label htmlFor="skill-search" className="block text-xs font-semibold text-ink">
              Search
            </label>
            <div className="relative mt-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
              <input
                id="skill-search"
                type="search"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                className={cn(inputClass, 'pl-9')}
              />
            </div>
          </div>
          <div>
            <label htmlFor="skill-category-filter" className="block text-xs font-semibold text-ink">
              Category
            </label>
            <select
              id="skill-category-filter"
              value={categoryId}
              onChange={(e) => updateParams({ categoryId: e.target.value || null, page: null })}
              className={cn(inputClass, 'mt-1')}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="skill-active-filter" className="block text-xs font-semibold text-ink">
              Status
            </label>
            <select
              id="skill-active-filter"
              value={active}
              onChange={(e) => updateParams({ active: e.target.value || null, page: null })}
              className={cn(inputClass, 'mt-1')}
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="h-10 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
            >
              Apply
            </button>
            {q || categoryId || active ? (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft('')
                  updateParams({ q: null, categoryId: null, active: null, page: null })
                }}
                className="inline-flex h-10 items-center gap-1 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink"
              >
                <X aria-hidden className="size-4" />
                Clear
              </button>
            ) : null}
          </div>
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
          <span className="sr-only">Loading skills…</span>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse border-b border-line last:border-b-0" />
          ))}
        </div>
      ) : null}
      {!loading && error ? (
        <AdminErrorPanel
          title="Skills unavailable"
          message={error}
          onRetry={() => void load('refresh')}
        />
      ) : null}
      {!loading && !error ? (
        skills.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface">
            <AdminEmptyState
              title="No skills found"
              description="Create a skill or adjust the filters."
            />
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-line bg-paper-deep/60">
                  <tr>
                    {['Skill', 'Category', 'Status', 'Featured', 'Order', 'Updated', 'Actions'].map(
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
                  {skills.map((skill) => (
                    <tr key={skill.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3 align-top">
                        <div className="flex items-center gap-3">
                          {skill.logo ? (
                            <span className="grid size-9 place-items-center border border-line bg-paper p-1.5">
                              <img
                                src={portfolioImageUrl(skill.logo)}
                                alt=""
                                className="h-full w-full object-contain"
                              />
                            </span>
                          ) : null}
                          <div>
                            <p className="font-semibold text-ink">{skill.name}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-muted">/{skill.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">{skill.categoryTitle}</td>
                      <td className="px-4 py-3 align-top">
                        <span
                          className={cn(
                            'inline-flex border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]',
                            skill.isActive
                              ? 'border-forest bg-forest text-forest-ink'
                              : 'border-line bg-paper text-muted',
                          )}
                        >
                          {skill.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">
                        {skill.featured ? 'Yes' : 'No'}
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">{skill.displayOrder}</td>
                      <td className="px-4 py-3 align-top text-ink-soft">
                        {formatDateTime(skill.updatedAt)}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Link
                            to={`/admin/skills/${skill.id}/edit`}
                            className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                          >
                            Edit
                          </Link>
                          {confirmId === skill.id ? (
                            <>
                              <button
                                type="button"
                                disabled={deletingId === skill.id}
                                onClick={() => void handleDelete(skill)}
                                className="rounded-[var(--radius)] bg-destructive px-2.5 py-1 text-xs font-semibold text-destructive-foreground disabled:opacity-60"
                              >
                                {deletingId === skill.id ? 'Deleting…' : 'Confirm delete'}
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
                              onClick={() => setConfirmId(skill.id)}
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
