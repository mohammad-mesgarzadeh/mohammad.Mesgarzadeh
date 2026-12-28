import '@/features/admin/adminI18n'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Save } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import { MediaPicker } from '@/features/admin/media/components/MediaPicker'
import { TranslationPanel } from '@/features/admin/translations/TranslationPanel'
import type { MediaItem } from '@/features/admin/media/types'
import { generateSlug } from '@/features/admin/blog/utils/slug'
import { PostStatusBadge } from '@/features/admin/blog/components/PostStatusBadge'
import {
  createProject,
  getProject,
  listProjectCategories,
  updateProject,
  updateProjectStatus,
} from '../services/portfolioService'
import { commaToList, linesToList, portfolioImageUrl } from '../utils'
import type {
  AdminProject,
  AdminProjectCategory,
  AdminProjectPayload,
  ContentStatus,
} from '../types'

interface FormState {
  title: string
  slug: string
  shortDescription: string
  longDescription: string
  categoryId: string
  features: string
  technologies: string
  githubUrl: string
  liveUrl: string
  coverImageUrl: string
  imageAlt: string
  imageWidth: string
  imageHeight: string
  accent: string
  featured: boolean
  displayOrder: string
  metaTitle: string
  metaDescription: string
}

const EMPTY: FormState = {
  title: '',
  slug: '',
  shortDescription: '',
  longDescription: '',
  categoryId: '',
  features: '',
  technologies: '',
  githubUrl: '',
  liveUrl: '',
  coverImageUrl: '',
  imageAlt: '',
  imageWidth: '',
  imageHeight: '',
  accent: 'terracotta',
  featured: false,
  displayOrder: '0',
  metaTitle: '',
  metaDescription: '',
}
const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'
const textareaClass =
  'mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'

function toForm(project: AdminProject): FormState {
  return {
    title: project.title,
    slug: project.slug,
    shortDescription: project.description,
    longDescription: project.longDescription ?? '',
    categoryId: project.category,
    features: project.features.join('\n'),
    technologies: project.technologies.join(', '),
    githubUrl: project.githubUrl ?? '',
    liveUrl: project.liveUrl ?? '',
    coverImageUrl: project.image,
    imageAlt: project.imageAlt,
    imageWidth: project.imageWidth ? String(project.imageWidth) : '',
    imageHeight: project.imageHeight ? String(project.imageHeight) : '',
    accent: project.accent,
    featured: project.featured,
    displayOrder: String(project.displayOrder),
    metaTitle: project.metaTitle ?? '',
    metaDescription: project.metaDescription ?? '',
  }
}

export function AdminProjectFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const flash = (location.state as { flash?: string } | null)?.flash ?? null
  usePageMeta({
    title: isEdit ? 'Edit project' : 'New project',
    description: 'Manage a portfolio project.',
    path: isEdit ? `/admin/projects/${id}/edit` : '/admin/projects/create',
    noindex: true,
  })

  const [form, setForm] = useState<FormState>(EMPTY)
  const [status, setStatus] = useState<ContentStatus>('draft')
  const [projectId, setProjectId] = useState<number | null>(id ? Number(id) : null)
  const [categories, setCategories] = useState<AdminProjectCategory[]>([])
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(flash)
  const [saving, setSaving] = useState<ContentStatus | 'save' | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const seq = useRef(0)

  useEffect(() => {
    listProjectCategories()
      .then(setCategories)
      .catch(() => undefined)
  }, [])

  const load = useCallback(async () => {
    if (!id) {
      setForm(EMPTY)
      setStatus('draft')
      setProjectId(null)
      setSlugTouched(false)
      setLoading(false)
      return
    }
    const current = ++seq.current
    setLoading(true)
    setLoadError(null)
    try {
      const project = await getProject(id)
      if (current !== seq.current) return
      setForm(toForm(project))
      setStatus(project.status)
      setProjectId(project.id)
      setUpdatedAt(project.updatedAt)
      setSlugTouched(true)
    } catch (caught) {
      if (current === seq.current)
        setLoadError(caught instanceof Error ? caught.message : 'We could not load this project.')
    } finally {
      if (current === seq.current) setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!(key in current)) return current
      const next = { ...current }
      delete next[key]
      return next
    })
    setSuccess(null)
  }

  const payload = (nextStatus?: ContentStatus): AdminProjectPayload => ({
    title: form.title.trim(),
    slug: form.slug.trim(),
    shortDescription: form.shortDescription.trim(),
    description: form.longDescription.trim() || null,
    categoryId: form.categoryId,
    features: linesToList(form.features),
    technologies: commaToList(form.technologies),
    githubUrl: form.githubUrl.trim() || null,
    liveUrl: form.liveUrl.trim() || null,
    coverImageUrl: form.coverImageUrl.trim() || null,
    imageAlt: form.imageAlt.trim() || null,
    imageWidth: form.imageWidth.trim() === '' ? null : Number(form.imageWidth),
    imageHeight: form.imageHeight.trim() === '' ? null : Number(form.imageHeight),
    accent: form.accent,
    featured: form.featured,
    displayOrder: Number.parseInt(form.displayOrder || '0', 10) || 0,
    metaTitle: form.metaTitle.trim() || null,
    metaDescription: form.metaDescription.trim() || null,
    ...(nextStatus ? { status: nextStatus } : {}),
  })

  const applyError = (caught: unknown, fallback: string) => {
    if (caught instanceof AdminApiError) {
      setErrors(caught.fields)
      setFormError(
        Object.keys(caught.fields).length > 0
          ? 'Please correct the highlighted fields.'
          : caught.message,
      )
    } else {
      setFormError(caught instanceof Error ? caught.message : fallback)
    }
  }

  const setFromProject = (project: AdminProject) => {
    setForm(toForm(project))
    setStatus(project.status)
    setUpdatedAt(project.updatedAt)
    setProjectId(project.id)
    setSlugTouched(true)
  }

  const save = async (nextStatus?: ContentStatus) => {
    setSaving(nextStatus ?? 'save')
    setFormError(null)
    setSuccess(null)
    try {
      if (projectId === null) {
        const created = await createProject(payload(nextStatus ?? 'draft'))
        setFromProject(created)
        setSuccess(created.status === 'published' ? 'Project published.' : 'Draft saved.')
        navigate(`/admin/projects/${created.id}/edit`, {
          replace: true,
          state: { flash: 'Project created.' },
        })
      } else {
        const updated = await updateProject(projectId, payload())
        setFromProject(updated)
        setSuccess('Changes saved.')
      }
    } catch (caught) {
      applyError(caught, 'We could not save the project.')
    } finally {
      setSaving(null)
    }
  }

  const changeStatus = async (nextStatus: ContentStatus) => {
    if (projectId === null) {
      await save(nextStatus)
      return
    }
    setSaving(nextStatus)
    setFormError(null)
    try {
      const updated = await updateProjectStatus(projectId, nextStatus)
      setFromProject(updated)
      setSuccess(
        nextStatus === 'published'
          ? 'Project published.'
          : nextStatus === 'archived'
            ? 'Project archived.'
            : 'Project moved to drafts.',
      )
    } catch (caught) {
      applyError(caught, 'We could not update the project status.')
    } finally {
      setSaving(null)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void save()
  }

  if (loading) return <AdminFullScreenLoader label="Loading project…" />
  if (loadError)
    return (
      <div className="space-y-5">
        <AdminPageHeading title="Edit project" description="Manage project details." />
        <AdminErrorPanel
          title="Project unavailable"
          message={loadError}
          onRetry={() => void load()}
        />
        <Link
          to="/admin/projects"
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to projects
        </Link>
      </div>
    )
  const busy = saving !== null

  return (
    <div className="space-y-6">
      <Link
        to="/admin/projects"
        className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        All projects
      </Link>
      <AdminPageHeading
        title={projectId === null ? 'New project' : 'Edit project'}
        description={
          projectId === null
            ? 'Create a portfolio project, then save it as a draft or publish it.'
            : 'Update the project content, links, visuals, and publishing state.'
        }
        actions={
          <>
            <button
              type="submit"
              form="project-form"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
            >
              <Save aria-hidden className="size-4" />
              {saving === 'save' ? 'Saving…' : projectId === null ? 'Save draft' : 'Save changes'}
            </button>
            {status !== 'published' || projectId === null ? (
              <button
                type="button"
                onClick={() => void changeStatus('published')}
                disabled={busy}
                className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] border border-forest/30 bg-forest px-4 text-sm font-semibold text-forest-ink hover:opacity-90 disabled:opacity-60"
              >
                {saving === 'published' ? 'Publishing…' : 'Publish'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void changeStatus('draft')}
                  disabled={busy}
                  className="inline-flex h-10 items-center rounded-[var(--radius)] border border-line bg-surface px-4 text-sm font-semibold text-ink hover:border-ink disabled:opacity-60"
                >
                  {saving === 'draft' ? 'Updating…' : 'Unpublish'}
                </button>
                <button
                  type="button"
                  onClick={() => void changeStatus('archived')}
                  disabled={busy}
                  className="inline-flex h-10 items-center rounded-[var(--radius)] border border-line bg-surface px-4 text-sm font-semibold text-muted hover:border-ink hover:text-ink disabled:opacity-60"
                >
                  {saving === 'archived' ? 'Archiving…' : 'Archive'}
                </button>
              </>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line bg-surface px-4 py-3 text-xs text-muted">
        <span className="inline-flex items-center gap-2">
          Status <PostStatusBadge status={status} />
        </span>
        {updatedAt ? <span>Updated {formatDateTime(updatedAt)}</span> : null}
      </div>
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

      <form
        id="project-form"
        onSubmit={submit}
        noValidate
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-surface p-5">
            <div>
              <label htmlFor="project-title" className="block text-sm font-semibold text-ink">
                Title
              </label>
              <input
                id="project-title"
                type="text"
                value={form.title}
                onChange={(e) => {
                  const value = e.target.value
                  setForm((c) => ({
                    ...c,
                    title: value,
                    slug: slugTouched ? c.slug : generateSlug(value),
                  }))
                  setErrors((c) => {
                    const n = { ...c }
                    delete n.title
                    return n
                  })
                }}
                className={cn(inputClass, errors.title && 'border-destructive')}
              />
              {errors.title ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.title}
                </p>
              ) : null}
            </div>
            <div className="mt-4">
              <label htmlFor="project-slug" className="block text-sm font-semibold text-ink">
                Slug
              </label>
              <input
                id="project-slug"
                type="text"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  update('slug', e.target.value)
                }}
                className={cn(inputClass, errors.slug && 'border-destructive')}
              />
              {errors.slug ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.slug}
                </p>
              ) : (
                <p className="mt-1 text-xs text-muted">
                  Public URL: /projects/{form.slug || 'slug'}
                </p>
              )}
            </div>
            <div className="mt-4">
              <label htmlFor="project-short" className="block text-sm font-semibold text-ink">
                Short description
              </label>
              <textarea
                id="project-short"
                value={form.shortDescription}
                onChange={(e) => update('shortDescription', e.target.value)}
                rows={2}
                className={cn(textareaClass, errors.shortDescription && 'border-destructive')}
              />
              {errors.shortDescription ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.shortDescription}
                </p>
              ) : null}
            </div>
            <div className="mt-4">
              <label htmlFor="project-description" className="block text-sm font-semibold text-ink">
                Long description
              </label>
              <textarea
                id="project-description"
                value={form.longDescription}
                onChange={(e) => update('longDescription', e.target.value)}
                rows={4}
                className={textareaClass}
              />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="project-github" className="block text-sm font-semibold text-ink">
                  GitHub URL
                </label>
                <input
                  id="project-github"
                  type="url"
                  value={form.githubUrl}
                  onChange={(e) => update('githubUrl', e.target.value)}
                  placeholder="https://github.com/…"
                  className={cn(inputClass, errors.githubUrl && 'border-destructive')}
                />
                {errors.githubUrl ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {errors.githubUrl}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="project-live" className="block text-sm font-semibold text-ink">
                  Live demo URL
                </label>
                <input
                  id="project-live"
                  type="url"
                  value={form.liveUrl}
                  onChange={(e) => update('liveUrl', e.target.value)}
                  placeholder="https://example.com"
                  className={cn(inputClass, errors.liveUrl && 'border-destructive')}
                />
                {errors.liveUrl ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {errors.liveUrl}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <div>
              <label htmlFor="project-features" className="block text-sm font-semibold text-ink">
                Features (one per line)
              </label>
              <textarea
                id="project-features"
                value={form.features}
                onChange={(e) => update('features', e.target.value)}
                rows={5}
                className={textareaClass}
              />
              {errors.features ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.features}
                </p>
              ) : null}
            </div>
            <div className="mt-4">
              <label
                htmlFor="project-technologies"
                className="block text-sm font-semibold text-ink"
              >
                Technologies (comma separated)
              </label>
              <input
                id="project-technologies"
                type="text"
                value={form.technologies}
                onChange={(e) => update('technologies', e.target.value)}
                className={inputClass}
              />
              {errors.technologies ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.technologies}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              Organization
            </p>
            <div className="mt-4">
              <label htmlFor="project-category" className="block text-sm font-semibold text-ink">
                Category
              </label>
              <select
                id="project-category"
                value={form.categoryId}
                onChange={(e) => update('categoryId', e.target.value)}
                className={inputClass}
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label}
                  </option>
                ))}
              </select>
              {errors.categoryId ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.categoryId}
                </p>
              ) : null}
            </div>
            <div className="mt-4">
              <label htmlFor="project-accent" className="block text-sm font-semibold text-ink">
                Accent
              </label>
              <select
                id="project-accent"
                value={form.accent}
                onChange={(e) => update('accent', e.target.value)}
                className={inputClass}
              >
                {['terracotta', 'navy', 'forest', 'gold', 'coral'].map((accent) => (
                  <option key={accent} value={accent}>
                    {accent}
                  </option>
                ))}
              </select>
            </div>
            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => update('featured', e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
              Featured project
            </label>
            <div className="mt-4">
              <label htmlFor="project-order" className="block text-sm font-semibold text-ink">
                Display order
              </label>
              <input
                id="project-order"
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) => update('displayOrder', e.target.value)}
                className={inputClass}
              />
              {errors.displayOrder ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.displayOrder}
                </p>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              Visual
            </p>
            {form.coverImageUrl ? (
              <div className="mt-3 overflow-hidden rounded-lg border border-line bg-paper">
                <img
                  src={portfolioImageUrl(form.coverImageUrl)}
                  alt="Project cover preview"
                  className="aspect-video w-full object-cover"
                />
              </div>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-ink hover:border-ink"
              >
                {form.coverImageUrl ? 'Change cover image' : 'Choose from Media Library'}
              </button>
              {form.coverImageUrl ? (
                <button
                  type="button"
                  onClick={() => update('coverImageUrl', '')}
                  className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-muted hover:border-ink hover:text-ink"
                >
                  Clear cover
                </button>
              ) : null}
            </div>
            <div className="mt-4">
              <label htmlFor="project-image-alt" className="block text-sm font-semibold text-ink">
                Image alt text
              </label>
              <input
                id="project-image-alt"
                type="text"
                value={form.imageAlt}
                onChange={(e) => update('imageAlt', e.target.value)}
                className={inputClass}
              />
              {errors.imageAlt ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.imageAlt}
                </p>
              ) : null}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="project-image-width"
                  className="block text-xs font-semibold text-ink"
                >
                  Width
                </label>
                <input
                  id="project-image-width"
                  type="number"
                  min={0}
                  value={form.imageWidth}
                  onChange={(e) => update('imageWidth', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="project-image-height"
                  className="block text-xs font-semibold text-ink"
                >
                  Height
                </label>
                <input
                  id="project-image-height"
                  type="number"
                  min={0}
                  value={form.imageHeight}
                  onChange={(e) => update('imageHeight', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            {errors.coverImageUrl ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.coverImageUrl}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              SEO
            </p>
            <div className="mt-4">
              <label htmlFor="project-meta-title" className="block text-sm font-semibold text-ink">
                Meta title
              </label>
              <input
                id="project-meta-title"
                type="text"
                value={form.metaTitle}
                onChange={(e) => update('metaTitle', e.target.value)}
                className={inputClass}
              />
              {errors.metaTitle ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.metaTitle}
                </p>
              ) : null}
            </div>
            <div className="mt-4">
              <label
                htmlFor="project-meta-description"
                className="block text-sm font-semibold text-ink"
              >
                Meta description
              </label>
              <textarea
                id="project-meta-description"
                value={form.metaDescription}
                onChange={(e) => update('metaDescription', e.target.value)}
                rows={3}
                className={textareaClass}
              />
              {errors.metaDescription ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.metaDescription}
                </p>
              ) : null}
            </div>
          </div>
        </aside>
      </form>

      <div className="mt-6">
        <TranslationPanel entityType="project" entityId={projectId} />
      </div>

      <MediaPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="Choose a project cover"
        onSelect={(media: MediaItem) => {
          setForm((current) => ({
            ...current,
            coverImageUrl: media.variants.large.url,
            imageAlt: current.imageAlt || media.altText || '',
            imageWidth: String(media.width),
            imageHeight: String(media.height),
          }))
          setPickerOpen(false)
        }}
      />
    </div>
  )
}
