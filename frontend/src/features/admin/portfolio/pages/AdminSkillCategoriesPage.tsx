import '@/features/admin/adminI18n'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Save, Trash2 } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminEmptyState, AdminErrorPanel } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { generateSlug } from '@/features/admin/blog/utils/slug'
import {
  createSkillCategory,
  deleteSkillCategory,
  listSkillCategories,
  updateSkillCategory,
} from '../services/portfolioService'
import type { AdminSkillCategory } from '../types'

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink focus:border-ink focus:outline-none'

export function AdminSkillCategoriesPage() {
  usePageMeta({
    title: 'Skill categories',
    description: 'Manage skill categories.',
    path: '/admin/skill-categories',
    noindex: true,
  })
  const [categories, setCategories] = useState<AdminSkillCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [id, setId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [displayOrder, setDisplayOrder] = useState('0')
  const [idTouched, setIdTouched] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setCategories(await listSkillCategories())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'We could not load skill categories.')
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const reset = () => {
    setEditingId(null)
    setId('')
    setTitle('')
    setDescription('')
    setDisplayOrder('0')
    setIdTouched(false)
    setErrors({})
  }
  const startEdit = (category: AdminSkillCategory) => {
    setEditingId(category.id)
    setId(category.id)
    setTitle(category.title)
    setDescription(category.description)
    setDisplayOrder(String(category.displayOrder))
    setIdTouched(true)
    setErrors({})
    setFormError(null)
    setSuccess(null)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    setSuccess(null)
    const payload = {
      title: title.trim(),
      description: description.trim(),
      displayOrder: Number.parseInt(displayOrder || '0', 10) || 0,
    }
    try {
      if (editingId === null) {
        await createSkillCategory({ ...payload, id: id.trim() })
        setSuccess('Skill category created.')
      } else {
        await updateSkillCategory(editingId, payload)
        setSuccess('Skill category updated.')
      }
      reset()
      await load()
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setErrors(caught.fields)
        setFormError(
          Object.keys(caught.fields).length > 0
            ? 'Please correct the highlighted fields.'
            : caught.message,
        )
      } else
        setFormError(caught instanceof Error ? caught.message : 'Could not save skill category.')
    } finally {
      setSaving(false)
    }
  }
  const handleDelete = async (category: AdminSkillCategory) => {
    setFormError(null)
    setSuccess(null)
    try {
      await deleteSkillCategory(category.id)
      setConfirmId(null)
      setSuccess('Skill category deleted.')
      if (editingId === category.id) reset()
      await load()
    } catch (caught) {
      setConfirmId(null)
      setFormError(caught instanceof Error ? caught.message : 'Could not delete skill category.')
    }
  }

  return (
    <div className="space-y-6">
      <Link
        to="/admin/skills"
        className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        All skills
      </Link>
      <AdminPageHeading
        title="Skill categories"
        description="Group skills into categories shown on the public site. Categories containing skills cannot be deleted."
      />
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section className="h-fit rounded-xl border border-line bg-surface p-5">
          <h2 className="font-display text-xl font-semibold text-ink">
            {editingId === null ? 'New category' : 'Edit category'}
          </h2>
          <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
            <div>
              <label htmlFor="skill-cat-id" className="block text-sm font-semibold text-ink">
                Category ID
              </label>
              <input
                id="skill-cat-id"
                type="text"
                value={id}
                disabled={editingId !== null}
                onChange={(e) => {
                  setIdTouched(true)
                  setId(e.target.value)
                }}
                className={cn(
                  inputClass,
                  errors.id && 'border-destructive',
                  editingId !== null && 'opacity-60',
                )}
              />
              {errors.id ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.id}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="skill-cat-title" className="block text-sm font-semibold text-ink">
                Title
              </label>
              <input
                id="skill-cat-title"
                type="text"
                value={title}
                onChange={(e) => {
                  const value = e.target.value
                  setTitle(value)
                  if (!idTouched) setId(generateSlug(value))
                }}
                className={cn(inputClass, errors.title && 'border-destructive')}
              />
              {errors.title ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.title}
                </p>
              ) : null}
            </div>
            <div>
              <label
                htmlFor="skill-cat-description"
                className="block text-sm font-semibold text-ink"
              >
                Description
              </label>
              <textarea
                id="skill-cat-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
              />
              {errors.description ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.description}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="skill-cat-order" className="block text-sm font-semibold text-ink">
                Display order
              </label>
              <input
                id="skill-cat-order"
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
              >
                <Save aria-hidden className="size-4" />
                {saving ? 'Saving…' : editingId === null ? 'Create category' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-10 items-center rounded-[var(--radius)] border border-line px-4 text-sm font-semibold text-ink hover:border-ink"
              >
                {editingId === null ? 'Clear' : 'Cancel'}
              </button>
            </div>
          </form>
        </section>
        <section className="space-y-4">
          {success ? (
            <div
              role="status"
              className="rounded-xl border border-forest/30 bg-forest/10 px-4 py-3 text-sm font-semibold text-forest"
            >
              {success}
            </div>
          ) : null}
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-destructive/40 bg-surface px-4 py-3 text-sm text-destructive"
            >
              {formError}
            </div>
          ) : null}
          {loading ? (
            <div
              aria-busy="true"
              className="h-40 animate-pulse rounded-xl border border-line bg-surface"
            />
          ) : null}
          {!loading && error ? (
            <AdminErrorPanel
              title="Categories unavailable"
              message={error}
              onRetry={() => void load()}
            />
          ) : null}
          {!loading && !error && categories.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <AdminEmptyState
                title="No skill categories yet"
                description="Create a category using the form."
              />
            </div>
          ) : null}
          {!loading && !error && categories.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b border-line bg-paper-deep/60">
                  <tr>
                    {['Category', 'ID', 'Skills', 'Order', 'Actions'].map((h) => (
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
                  {categories.map((category) => (
                    <tr key={category.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-ink">{category.title}</p>
                        <p className="mt-0.5 text-xs text-muted">{category.description}</p>
                      </td>
                      <td className="px-4 py-3 align-top font-mono text-xs text-ink-soft">
                        {category.id}
                      </td>
                      <td className="px-4 py-3 align-top text-ink-soft">{category.skillCount}</td>
                      <td className="px-4 py-3 align-top text-ink-soft">{category.displayOrder}</td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(category)}
                            className="rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                          >
                            Edit
                          </button>
                          {confirmId === category.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleDelete(category)}
                                className="rounded-[var(--radius)] bg-destructive px-2.5 py-1 text-xs font-semibold text-destructive-foreground"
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
                              onClick={() => setConfirmId(category.id)}
                              className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:border-destructive hover:text-destructive"
                            >
                              <Trash2 aria-hidden className="size-3" />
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
          ) : null}
        </section>
      </div>
    </div>
  )
}
