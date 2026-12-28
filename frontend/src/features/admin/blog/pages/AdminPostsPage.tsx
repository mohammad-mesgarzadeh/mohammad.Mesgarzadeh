import '@/features/admin/adminI18n'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FileText, Plus, RefreshCw, Search, X } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import type { PostStatus } from '@/features/blog/types'
import { AdminEmptyState, AdminErrorPanel, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import { PostStatusBadge } from '../components/PostStatusBadge'
import { listAdminPosts, updateAdminPostStatus } from '../services/postsService'
import { listAdminCategories, listAdminTags } from '../services/taxonomyService'
import type { AdminCategory, AdminPostSummary, AdminPostsPage, AdminTag } from '../types'

const PER_PAGE_OPTIONS = [10, 20, 50]
const STATUS_FILTERS: { value: '' | PostStatus; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
]
const SORT_OPTIONS = [
  { value: 'updated_desc', label: 'Recently updated' },
  { value: 'updated_asc', label: 'Oldest updated' },
  { value: 'published_desc', label: 'Newest published' },
  { value: 'published_asc', label: 'Oldest published' },
  { value: 'created_desc', label: 'Newest created' },
  { value: 'created_asc', label: 'Oldest created' },
]

export function AdminPostsPage() {
  usePageMeta({
    title: 'Articles',
    description: 'Manage blog articles, drafts, and publishing states.',
    path: '/admin/posts',
    noindex: true,
  })

  const [searchParams, setSearchParams] = useSearchParams()
  const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const rawPerPage = Number.parseInt(searchParams.get('perPage') ?? '20', 10)
  const perPage = PER_PAGE_OPTIONS.includes(rawPerPage) ? rawPerPage : 20
  const rawStatus = searchParams.get('status')
  const status: '' | PostStatus =
    rawStatus === 'draft' || rawStatus === 'published' || rawStatus === 'archived' ? rawStatus : ''
  const q = searchParams.get('q')?.trim() ?? ''
  const rawCategory = Number.parseInt(searchParams.get('categoryId') ?? '', 10)
  const categoryId = Number.isFinite(rawCategory) && rawCategory > 0 ? rawCategory : ''
  const rawTag = Number.parseInt(searchParams.get('tagId') ?? '', 10)
  const tagId = Number.isFinite(rawTag) && rawTag > 0 ? rawTag : ''
  const sortParam = searchParams.get('sort') ?? 'updated_desc'
  const sort = SORT_OPTIONS.some((option) => option.value === sortParam)
    ? sortParam
    : 'updated_desc'

  const [searchDraft, setSearchDraft] = useState(q)
  useEffect(() => {
    setSearchDraft(q)
  }, [q])

  const [data, setData] = useState<AdminPostsPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [tags, setTags] = useState<AdminTag[]>([])
  const requestSeq = useRef(0)

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const seq = ++requestSeq.current
      if (mode === 'initial') {
        setLoading(true)
      } else {
        setRefreshing(true)
      }
      setError(null)
      try {
        const result = await listAdminPosts({
          page,
          perPage,
          q,
          status,
          categoryId,
          tagId,
          sort,
        })
        if (seq === requestSeq.current) {
          setData(result)
        }
      } catch (caught) {
        if (seq === requestSeq.current) {
          setError(
            caught instanceof Error ? caught.message : 'We could not load articles right now.',
          )
        }
      } finally {
        if (seq === requestSeq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [page, perPage, q, status, categoryId, tagId, sort],
  )

  useEffect(() => {
    void load('initial')
  }, [load])

  useEffect(() => {
    let cancelled = false
    Promise.all([listAdminCategories(), listAdminTags()])
      .then(([categoryList, tagList]) => {
        if (!cancelled) {
          setCategories(categoryList)
          setTags(tagList)
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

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

  const changeStatus = async (post: AdminPostSummary, nextStatus: PostStatus) => {
    setBusyId(post.id)
    setActionError(null)
    try {
      await updateAdminPostStatus(post.id, nextStatus)
      await load('refresh')
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : 'Could not update the article status.',
      )
    } finally {
      setBusyId(null)
    }
  }

  const hasFilters =
    q !== '' || status !== '' || categoryId !== '' || tagId !== '' || sort !== 'updated_desc'
  const posts = data?.posts ?? []
  const pagination = data?.pagination

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Articles"
        description="Create, edit, publish, and archive blog articles."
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
              to="/admin/posts/create"
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper transition-colors hover:bg-accent hover:text-accent-ink"
            >
              <Plus aria-hidden className="size-4" />
              New article
            </Link>
          </>
        }
      />

      <div className="border border-line bg-surface p-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-3 lg:flex-row lg:items-end"
        >
          <div className="flex-1">
            <label htmlFor="admin-posts-search" className="block text-xs font-semibold text-ink">
              Search
            </label>
            <div className="relative mt-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
              <input
                id="admin-posts-search"
                type="search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Search title or content…"
                maxLength={100}
                className="h-10 w-full rounded-[var(--radius)] border border-line bg-paper pl-9 pr-3 text-sm text-ink"
              />
            </div>
          </div>
          <div>
            <label htmlFor="admin-posts-status" className="block text-xs font-semibold text-ink">
              Status
            </label>
            <select
              id="admin-posts-status"
              value={status}
              onChange={(event) => updateParams({ status: event.target.value || null, page: null })}
              className="mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink"
            >
              {STATUS_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="admin-posts-category" className="block text-xs font-semibold text-ink">
              Category
            </label>
            <select
              id="admin-posts-category"
              value={categoryId === '' ? '' : String(categoryId)}
              onChange={(event) =>
                updateParams({ categoryId: event.target.value || null, page: null })
              }
              className="mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="admin-posts-tag" className="block text-xs font-semibold text-ink">
              Tag
            </label>
            <select
              id="admin-posts-tag"
              value={tagId === '' ? '' : String(tagId)}
              onChange={(event) => updateParams({ tagId: event.target.value || null, page: null })}
              className="mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink"
            >
              <option value="">All tags</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="admin-posts-sort" className="block text-xs font-semibold text-ink">
              Sort
            </label>
            <select
              id="admin-posts-sort"
              value={sort}
              onChange={(event) =>
                updateParams({
                  sort: event.target.value === 'updated_desc' ? null : event.target.value,
                  page: null,
                })
              }
              className="mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="admin-posts-perpage" className="block text-xs font-semibold text-ink">
              Rows
            </label>
            <select
              id="admin-posts-perpage"
              value={perPage}
              onChange={(event) => updateParams({ perPage: event.target.value, page: null })}
              className="mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink"
            >
              {PER_PAGE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="h-10 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper transition-colors hover:bg-accent hover:text-accent-ink"
          >
            Apply
          </button>
        </form>
        {hasFilters ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
            <span>
              {pagination
                ? `${pagination.total} article${pagination.total === 1 ? '' : 's'} found`
                : 'Filtering articles'}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchDraft('')
                updateParams({
                  q: null,
                  status: null,
                  categoryId: null,
                  tagId: null,
                  sort: null,
                  page: null,
                })
              }}
              className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
            >
              <X aria-hidden className="size-3.5" />
              Clear filters
            </button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div aria-busy="true" className="overflow-hidden rounded-xl border border-line bg-surface">
          <span className="sr-only">Loading articles…</span>
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-16 animate-pulse border-b border-line last:border-b-0" />
          ))}
        </div>
      ) : null}

      {!loading && error ? (
        <AdminErrorPanel
          title="Articles unavailable"
          message={error}
          onRetry={() => void load('refresh')}
        />
      ) : null}

      {!loading && !error && data ? (
        <>
          {actionError ? (
            <div
              role="alert"
              className="rounded-xl border border-destructive/40 bg-surface px-4 py-3 text-sm text-destructive"
            >
              {actionError}
            </div>
          ) : null}

          {posts.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <AdminEmptyState
                icon={<FileText aria-hidden className="size-5" />}
                title={hasFilters ? 'No articles match these filters' : 'No articles yet'}
                description={
                  hasFilters
                    ? 'Try clearing filters or searching for a different term.'
                    : 'Create the first article to start publishing writing on the blog.'
                }
                action={
                  hasFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchDraft('')
                        updateParams({
                          q: null,
                          status: null,
                          categoryId: null,
                          tagId: null,
                          sort: null,
                          page: null,
                        })
                      }}
                      className={cn(OUTLINE_BUTTON, 'mt-4')}
                    >
                      Clear filters
                    </button>
                  ) : (
                    <Link
                      to="/admin/posts/create"
                      className="mt-4 inline-flex items-center gap-2 rounded-[var(--radius)] bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
                    >
                      <Plus aria-hidden className="size-4" />
                      New article
                    </Link>
                  )
                }
              />
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b border-line bg-paper-deep/60">
                    <tr>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
                      >
                        Article
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
                      >
                        Status
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
                      >
                        Category
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
                      >
                        Updated
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {posts.map((post) => (
                      <tr key={post.id} className="border-b border-line last:border-b-0">
                        <td className="px-4 py-3 align-top">
                          <Link
                            to={`/admin/posts/${post.id}/edit`}
                            className="font-semibold text-ink hover:text-accent"
                          >
                            {post.title}
                          </Link>
                          <p className="mt-0.5 font-mono text-[11px] text-muted">/{post.slug}</p>
                          {post.isFeatured ? (
                            <span className="mt-1 inline-block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-gold">
                              Featured
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <PostStatusBadge status={post.status} />
                        </td>
                        <td className="px-4 py-3 align-top text-ink-soft">
                          {post.category?.name ?? '—'}
                        </td>
                        <td className="px-4 py-3 align-top text-ink-soft">
                          {formatDateTime(post.updatedAt)}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <Link
                              to={`/admin/posts/${post.id}/edit`}
                              className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                            >
                              Edit
                            </Link>
                            <Link
                              to={`/admin/posts/${post.id}/preview`}
                              className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                            >
                              Preview
                            </Link>
                            {post.status !== 'published' ? (
                              <button
                                type="button"
                                disabled={busyId === post.id}
                                onClick={() => void changeStatus(post, 'published')}
                                className="rounded-[var(--radius)] border border-forest/30 px-2.5 py-1 text-xs font-semibold text-forest hover:bg-forest hover:text-forest-ink disabled:opacity-50"
                              >
                                Publish
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyId === post.id}
                                onClick={() => void changeStatus(post, 'draft')}
                                className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50"
                              >
                                Unpublish
                              </button>
                            )}
                            {post.status !== 'archived' ? (
                              <button
                                type="button"
                                disabled={busyId === post.id}
                                onClick={() => void changeStatus(post, 'archived')}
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
                  aria-label="Articles pagination"
                  className="flex items-center justify-between gap-4 border-t border-line px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => updateParams({ page: String(page - 1) })}
                    disabled={!pagination.hasPreviousPage}
                    className="rounded-[var(--radius)] border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <p className="text-xs text-muted">
                    Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
                  </p>
                  <button
                    type="button"
                    onClick={() => updateParams({ page: String(page + 1) })}
                    disabled={!pagination.hasNextPage}
                    className="rounded-[var(--radius)] border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              ) : null}
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}
