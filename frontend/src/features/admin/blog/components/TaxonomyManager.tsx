import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminEmptyState, AdminErrorPanel, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import {
  createAdminCategory,
  createAdminTag,
  deleteAdminCategory,
  deleteAdminTag,
  listAdminCategories,
  listAdminTags,
  updateAdminCategory,
  updateAdminTag,
} from '../services/taxonomyService'
import type { AdminCategory, AdminTag } from '../types'
import { generateSlug } from '../utils/slug'

type TaxonomyKind = 'categories' | 'tags'
type TaxonomyItem = AdminCategory | AdminTag

const COPY: Record<TaxonomyKind, { title: string; singular: string; description: string }> = {
  categories: {
    title: 'Categories',
    singular: 'category',
    description:
      'Group articles into broad topics. A category still in use cannot be deleted until articles are reassigned.',
  },
  tags: {
    title: 'Tags',
    singular: 'tag',
    description:
      'Attach lightweight labels to articles. Deleting a tag detaches it from articles without removing them.',
  },
}

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'

export function TaxonomyManager({ kind }: { kind: TaxonomyKind }) {
  const copy = COPY[kind]
  const hasDescription = kind === 'categories'

  const [items, setItems] = useState<TaxonomyItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [query, setQuery] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const fetchItems = useCallback(
    async (q: string, mode: 'initial' | 'refresh') => {
      if (mode === 'initial') {
        setLoading(true)
      } else {
        setRefreshing(true)
      }
      setError(null)
      try {
        const result: TaxonomyItem[] =
          kind === 'categories' ? await listAdminCategories(q) : await listAdminTags(q)
        setItems(result)
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : `We could not load ${copy.title.toLowerCase()}.`,
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [kind, copy.title],
  )

  useEffect(() => {
    void fetchItems(appliedQuery, 'initial')
  }, [fetchItems, appliedQuery])

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setSlug('')
    setDescription('')
    setSlugTouched(false)
    setFieldErrors({})
  }

  const startCreate = () => {
    resetForm()
    setSuccessMessage(null)
    setActionError(null)
    nameInputRef.current?.focus()
  }

  const startEdit = (item: TaxonomyItem) => {
    setEditingId(item.id)
    setName(item.name)
    setSlug(item.slug)
    setDescription('description' in item ? (item.description ?? '') : '')
    setSlugTouched(true)
    setFieldErrors({})
    setSuccessMessage(null)
    setActionError(null)
    nameInputRef.current?.focus()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = name.trim()
    const trimmedSlug = slug.trim()
    const nextErrors: Record<string, string> = {}
    if (trimmedName === '') {
      nextErrors.name = 'Please enter a name.'
    }
    if (trimmedSlug === '') {
      nextErrors.slug = 'Please enter a slug.'
    } else if (!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(trimmedSlug)) {
      nextErrors.slug = 'Slug may contain letters, numbers, and single hyphens only.'
    }
    if (hasDescription && description.trim().length > 500) {
      nextErrors.description = 'Description must be 500 characters or fewer.'
    }
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSaving(true)
    setActionError(null)
    setSuccessMessage(null)
    try {
      if (kind === 'categories') {
        const payload = {
          name: trimmedName,
          slug: trimmedSlug,
          description: description.trim() === '' ? null : description.trim(),
        }
        if (editingId === null) {
          await createAdminCategory(payload)
        } else {
          await updateAdminCategory(editingId, payload)
        }
      } else {
        const payload = { name: trimmedName, slug: trimmedSlug }
        if (editingId === null) {
          await createAdminTag(payload)
        } else {
          await updateAdminTag(editingId, payload)
        }
      }
      setSuccessMessage(
        editingId === null
          ? `${hasDescription ? 'Category' : 'Tag'} created.`
          : `${hasDescription ? 'Category' : 'Tag'} updated.`,
      )
      resetForm()
      await fetchItems(appliedQuery, 'refresh')
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setFieldErrors(caught.fields)
        if (Object.keys(caught.fields).length === 0) {
          setActionError(caught.message)
        }
      } else {
        setActionError(caught instanceof Error ? caught.message : 'We could not save this item.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (item: TaxonomyItem) => {
    setDeletingId(item.id)
    setActionError(null)
    setSuccessMessage(null)
    try {
      if (kind === 'categories') {
        await deleteAdminCategory(item.id)
      } else {
        await deleteAdminTag(item.id)
      }
      setConfirmId(null)
      setSuccessMessage(`${item.name} deleted.`)
      if (editingId === item.id) {
        resetForm()
      }
      await fetchItems(appliedQuery, 'refresh')
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : `We could not delete this ${copy.singular}.`,
      )
      setConfirmId(null)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title={copy.title}
        description={copy.description}
        actions={
          <>
            <button
              type="button"
              onClick={() => void fetchItems(appliedQuery, 'refresh')}
              disabled={refreshing || loading}
              className={cn(OUTLINE_BUTTON, 'h-10')}
            >
              <RefreshCw aria-hidden className={cn('size-4', refreshing && 'animate-spin')} />
              Refresh
            </button>
            <button
              type="button"
              onClick={startCreate}
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
            >
              <Plus aria-hidden className="size-4" />
              New {copy.singular}
            </button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section className="h-fit rounded-xl border border-line bg-surface p-5">
          <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
            {editingId === null ? `New ${copy.singular}` : `Edit ${copy.singular}`}
          </h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
            <div>
              <label htmlFor={`${kind}-name`} className="block text-sm font-semibold text-ink">
                Name
              </label>
              <input
                id={`${kind}-name`}
                ref={nameInputRef}
                type="text"
                value={name}
                onChange={(event) => {
                  const value = event.target.value
                  setName(value)
                  if (!slugTouched) {
                    setSlug(generateSlug(value))
                  }
                }}
                maxLength={kind === 'categories' ? 120 : 80}
                className={cn(inputClass, fieldErrors.name && 'border-destructive')}
              />
              {fieldErrors.name ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor={`${kind}-slug`} className="block text-sm font-semibold text-ink">
                Slug
              </label>
              <input
                id={`${kind}-slug`}
                type="text"
                value={slug}
                onChange={(event) => {
                  setSlugTouched(true)
                  setSlug(event.target.value)
                }}
                maxLength={kind === 'categories' ? 160 : 120}
                className={cn(inputClass, fieldErrors.slug && 'border-destructive')}
              />
              {fieldErrors.slug ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {fieldErrors.slug}
                </p>
              ) : null}
            </div>

            {hasDescription ? (
              <div>
                <label
                  htmlFor={`${kind}-description`}
                  className="block text-sm font-semibold text-ink"
                >
                  Description
                </label>
                <textarea
                  id={`${kind}-description`}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  maxLength={500}
                  className="mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
                />
                <div className="mt-1 flex justify-between text-xs text-muted">
                  <span>Optional.</span>
                  <span>{description.length}/500</span>
                </div>
                {fieldErrors.description ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {fieldErrors.description}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
              >
                {saving
                  ? 'Saving…'
                  : editingId === null
                    ? `Create ${copy.singular}`
                    : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="inline-flex h-10 items-center rounded-[var(--radius)] border border-line px-4 text-sm font-semibold text-ink hover:border-ink disabled:opacity-60"
              >
                {editingId === null ? 'Clear' : 'Cancel'}
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-4">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setAppliedQuery(query.trim())
            }}
            role="search"
            className="flex gap-2 rounded-xl border border-line bg-surface p-3"
          >
            <div className="relative flex-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
              <label htmlFor={`${kind}-search`} className="sr-only">
                Search {copy.title.toLowerCase()}
              </label>
              <input
                id={`${kind}-search`}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${copy.title.toLowerCase()}…`}
                maxLength={100}
                className="h-10 w-full rounded-[var(--radius)] border border-line bg-paper pl-9 pr-3 text-sm text-ink"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
            >
              Search
            </button>
            {appliedQuery !== '' ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setAppliedQuery('')
                }}
                className="inline-flex h-10 items-center gap-1 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink hover:border-ink"
              >
                <X aria-hidden className="size-4" />
                Clear
              </button>
            ) : null}
          </form>

          {successMessage ? (
            <div
              role="status"
              className="rounded-xl border border-forest/30 bg-forest/10 px-4 py-3 text-sm font-semibold text-forest"
            >
              {successMessage}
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
            <div
              aria-busy="true"
              className="overflow-hidden rounded-xl border border-line bg-surface"
            >
              <span className="sr-only">Loading {copy.title.toLowerCase()}…</span>
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse border-b border-line last:border-b-0"
                />
              ))}
            </div>
          ) : null}

          {!loading && error ? (
            <AdminErrorPanel
              title={`${copy.title} unavailable`}
              message={error}
              onRetry={() => void fetchItems(appliedQuery, 'refresh')}
            />
          ) : null}

          {!loading && !error && items.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <AdminEmptyState
                title={
                  appliedQuery !== ''
                    ? `No ${copy.title.toLowerCase()} match this search`
                    : `No ${copy.title.toLowerCase()} yet`
                }
                description={
                  appliedQuery !== ''
                    ? 'Try a different search term or clear the search.'
                    : `Create the first ${copy.singular} using the form.`
                }
              />
            </div>
          ) : null}

          {!loading && !error && items.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b border-line bg-paper-deep/60">
                    <tr>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
                      >
                        Name
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
                      >
                        Slug
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
                      >
                        Articles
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
                    {items.map((item) => (
                      <tr key={item.id} className="border-b border-line last:border-b-0">
                        <td className="px-4 py-3 align-top">
                          <p className="font-semibold text-ink">{item.name}</p>
                          {'description' in item && item.description ? (
                            <p className="mt-0.5 max-w-md text-xs text-muted">{item.description}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 align-top font-mono text-xs text-ink-soft">
                          {item.slug}
                        </td>
                        <td className="px-4 py-3 align-top text-ink-soft">{item.postCount}</td>
                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                            >
                              <Pencil aria-hidden className="size-3.5" />
                              Edit
                            </button>
                            {confirmId === item.id ? (
                              <>
                                <button
                                  type="button"
                                  disabled={deletingId === item.id}
                                  onClick={() => void handleDelete(item)}
                                  className="inline-flex items-center gap-1 rounded-[var(--radius)] bg-destructive px-2.5 py-1 text-xs font-semibold text-destructive-foreground disabled:opacity-60"
                                >
                                  {deletingId === item.id ? 'Deleting…' : 'Confirm delete'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmId(null)}
                                  className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmId(item.id)
                                  setActionError(null)
                                }}
                                className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:border-destructive hover:text-destructive"
                              >
                                <Trash2 aria-hidden className="size-3.5" />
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
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}
