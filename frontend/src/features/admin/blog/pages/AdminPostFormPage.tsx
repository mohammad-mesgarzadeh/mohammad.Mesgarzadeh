import '@/features/admin/adminI18n'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Eye, RefreshCw, Save } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import type { BlogContent, PostStatus } from '@/features/blog/types'
import { MediaPicker } from '@/features/admin/media/components/MediaPicker'
import { TranslationPanel } from '@/features/admin/translations/TranslationPanel'
import { adminMediaUrl } from '@/features/admin/media/utils'
import type { MediaItem } from '@/features/admin/media/types'
import { ArticleEditor } from '../components/ArticleEditor'
import { EMPTY_DOCUMENT, isEditorContentEmpty } from '../components/editorUtils'
import { PostStatusBadge } from '../components/PostStatusBadge'
import {
  createAdminPost,
  getAdminPost,
  updateAdminPost,
  updateAdminPostStatus,
} from '../services/postsService'
import { listAdminCategories, listAdminTags } from '../services/taxonomyService'
import type { AdminCategory, AdminPost, AdminTag } from '../types'
import { generateSlug } from '../utils/slug'

interface FormState {
  title: string
  slug: string
  excerpt: string
  coverImageUrl: string
  categoryId: string
  tagIds: number[]
  isFeatured: boolean
  metaTitle: string
  metaDescription: string
}

const EMPTY_FORM: FormState = {
  title: '',
  slug: '',
  excerpt: '',
  coverImageUrl: '',
  categoryId: '',
  tagIds: [],
  isFeatured: false,
  metaTitle: '',
  metaDescription: '',
}

const SLUG_PATTERN = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'
const textareaClass =
  'mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-muted focus:border-ink focus:outline-none'

function toForm(post: AdminPost): FormState {
  return {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? '',
    coverImageUrl: post.coverImageUrl ?? '',
    categoryId: post.category ? String(post.category.id) : '',
    tagIds: post.tags.map((tag) => tag.id),
    isFeatured: post.isFeatured,
    metaTitle: post.metaTitle ?? '',
    metaDescription: post.metaDescription ?? '',
  }
}

function snapshotOf(form: FormState, content: BlogContent): string {
  return JSON.stringify({ form, content })
}

export function AdminPostFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const flash = (location.state as { flash?: string } | null)?.flash ?? null

  usePageMeta({
    title: isEdit ? 'Edit article' : 'New article',
    description: 'Write and manage a blog article.',
    path: isEdit ? `/admin/posts/${id}/edit` : '/admin/posts/create',
    noindex: true,
  })

  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [content, setContent] = useState<BlogContent>(EMPTY_DOCUMENT)
  const [postStatus, setPostStatus] = useState<PostStatus>('draft')
  const [postId, setPostId] = useState<number | null>(id ? Number(id) : null)
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [publishedAt, setPublishedAt] = useState<string | null>(null)

  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [tags, setTags] = useState<AdminTag[]>([])
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(flash)
  const [saving, setSaving] = useState<PostStatus | 'save' | null>(null)
  const [savedSnapshot, setSavedSnapshot] = useState<string>('')
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false)
  const loadSeq = useRef(0)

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

  const loadPost = useCallback(async () => {
    if (!id) {
      setForm(EMPTY_FORM)
      setContent(EMPTY_DOCUMENT)
      setPostStatus('draft')
      setPostId(null)
      setSlugTouched(false)
      setUpdatedAt(null)
      setPublishedAt(null)
      setSavedSnapshot(snapshotOf(EMPTY_FORM, EMPTY_DOCUMENT))
      setLoading(false)
      return
    }
    const seq = ++loadSeq.current
    setLoading(true)
    setLoadError(null)
    try {
      const post = await getAdminPost(id)
      if (seq !== loadSeq.current) {
        return
      }
      const nextForm = toForm(post)
      setForm(nextForm)
      setContent(post.content)
      setPostStatus(post.status)
      setPostId(post.id)
      setSlugTouched(true)
      setUpdatedAt(post.updatedAt)
      setPublishedAt(post.publishedAt)
      setSavedSnapshot(snapshotOf(nextForm, post.content))
    } catch (caught) {
      if (seq === loadSeq.current) {
        setLoadError(caught instanceof Error ? caught.message : 'We could not load this article.')
      }
    } finally {
      if (seq === loadSeq.current) {
        setLoading(false)
      }
    }
  }, [id])

  useEffect(() => {
    void loadPost()
  }, [loadPost])

  const currentSnapshot = useMemo(() => snapshotOf(form, content), [form, content])
  const dirty = !loading && currentSnapshot !== savedSnapshot

  useEffect(() => {
    if (!dirty) {
      return
    }
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const updateForm = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!(key in current)) {
        return current
      }
      const next = { ...current }
      delete next[key]
      return next
    })
    setSuccessMessage(null)
  }

  const handleTitleChange = (value: string) => {
    setForm((current) => ({
      ...current,
      title: value,
      slug: slugTouched ? current.slug : generateSlug(value),
    }))
    setErrors((current) => {
      const next = { ...current }
      delete next.title
      if (!slugTouched) {
        delete next.slug
      }
      return next
    })
    setSuccessMessage(null)
  }

  const toggleTag = (tagId: number) => {
    setForm((current) => ({
      ...current,
      tagIds: current.tagIds.includes(tagId)
        ? current.tagIds.filter((entry) => entry !== tagId)
        : [...current.tagIds, tagId],
    }))
    setSuccessMessage(null)
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {}
    const title = form.title.trim()
    const slug = form.slug.trim()
    if (title === '') {
      next.title = 'Please enter a title.'
    } else if (title.length > 200) {
      next.title = 'Title must be 200 characters or fewer.'
    }
    if (slug === '') {
      next.slug = 'Please enter a slug.'
    } else if (!SLUG_PATTERN.test(slug)) {
      next.slug = 'Slug may contain letters, numbers, and single hyphens only.'
    }
    if (isEditorContentEmpty(content)) {
      next.content = 'Article content cannot be empty.'
    }
    const cover = form.coverImageUrl.trim()
    const mediaPathPattern = /^\/media\/[a-f0-9]{32}\/(?:thumb|medium|large)$/
    if (cover !== '' && !/^https?:\/\/\S+$/i.test(cover) && !mediaPathPattern.test(cover)) {
      next.coverImageUrl =
        'Cover image URL must be a valid http or https URL or Media Library path.'
    }
    if (form.metaTitle.trim().length > 200) {
      next.metaTitle = 'Meta title must be 200 characters or fewer.'
    }
    if (form.metaDescription.trim().length > 320) {
      next.metaDescription = 'Meta description must be 320 characters or fewer.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const buildPayload = (status?: PostStatus) => ({
    title: form.title.trim(),
    slug: form.slug.trim(),
    excerpt: form.excerpt.trim() === '' ? null : form.excerpt.trim(),
    content,
    coverImageUrl: form.coverImageUrl.trim() === '' ? null : form.coverImageUrl.trim(),
    categoryId: form.categoryId === '' ? null : Number(form.categoryId),
    tagIds: form.tagIds,
    isFeatured: form.isFeatured,
    metaTitle: form.metaTitle.trim() === '' ? null : form.metaTitle.trim(),
    metaDescription: form.metaDescription.trim() === '' ? null : form.metaDescription.trim(),
    ...(status ? { status } : {}),
  })

  const applyApiError = (caught: unknown, fallback: string) => {
    if (caught instanceof AdminApiError) {
      setErrors(caught.fields)
      setFormError(
        caught.fields && Object.keys(caught.fields).length > 0
          ? 'Please correct the highlighted fields.'
          : caught.message,
      )
    } else {
      setFormError(caught instanceof Error ? caught.message : fallback)
    }
  }

  const refreshSavedSnapshot = (post: AdminPost) => {
    const nextForm = toForm(post)
    setForm(nextForm)
    setContent(post.content)
    setPostStatus(post.status)
    setUpdatedAt(post.updatedAt)
    setPublishedAt(post.publishedAt)
    setSavedSnapshot(snapshotOf(nextForm, post.content))
  }

  const save = async (status?: PostStatus) => {
    if (!validate()) {
      return
    }
    setSaving(status ?? 'save')
    setFormError(null)
    setSuccessMessage(null)
    try {
      if (postId === null) {
        const created = await createAdminPost(buildPayload(status ?? 'draft'))
        setPostId(created.id)
        refreshSavedSnapshot(created)
        setSlugTouched(true)
        setSuccessMessage(created.status === 'published' ? 'Article published.' : 'Draft saved.')
        navigate(`/admin/posts/${created.id}/edit`, {
          replace: true,
          state: { flash: 'Article created.' },
        })
      } else {
        const updated = await updateAdminPost(postId, buildPayload())
        refreshSavedSnapshot(updated)
        setSuccessMessage('Changes saved.')
      }
    } catch (caught) {
      applyApiError(caught, 'We could not save the article.')
    } finally {
      setSaving(null)
    }
  }

  const changeStatus = async (nextStatus: PostStatus) => {
    if (postId === null) {
      await save(nextStatus)
      return
    }
    if (dirty && !validate()) {
      return
    }
    setSaving(nextStatus)
    setFormError(null)
    setSuccessMessage(null)
    try {
      let updated = await updateAdminPostStatus(postId, nextStatus)
      if (dirty) {
        updated = await updateAdminPost(postId, buildPayload())
        updated = await updateAdminPostStatus(postId, nextStatus)
      }
      refreshSavedSnapshot(updated)
      setSuccessMessage(
        nextStatus === 'published'
          ? 'Article published.'
          : nextStatus === 'archived'
            ? 'Article archived.'
            : 'Article moved to drafts.',
      )
    } catch (caught) {
      applyApiError(caught, 'We could not update the article status.')
    } finally {
      setSaving(null)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save()
  }

  if (loading) {
    return <AdminFullScreenLoader label="Loading article…" />
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <AdminPageHeading
          title="Edit article"
          description="Update the article content and publishing details."
        />
        <AdminErrorPanel
          title="Article unavailable"
          message={loadError}
          onRetry={() => void loadPost()}
        />
        <Link
          to="/admin/posts"
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to articles
        </Link>
      </div>
    )
  }

  const busy = saving !== null

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin/posts"
          className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
        >
          <ArrowLeft aria-hidden className="size-3.5" />
          All articles
        </Link>
      </div>

      <AdminPageHeading
        title={postId === null ? 'New article' : 'Edit article'}
        description={
          postId === null
            ? 'Write a new article, then save it as a draft or publish it.'
            : 'Update the article content, metadata, and publishing state.'
        }
        actions={
          <>
            {postId !== null ? (
              <Link
                to={`/admin/posts/${postId}/preview`}
                className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-4 text-sm font-semibold text-ink hover:border-ink"
              >
                <Eye aria-hidden className="size-4" />
                Preview
              </Link>
            ) : null}
            <button
              type="submit"
              form="post-form"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
            >
              <Save aria-hidden className="size-4" />
              {saving === 'save' ? 'Saving…' : postId === null ? 'Save draft' : 'Save changes'}
            </button>
            {postStatus !== 'published' || postId === null ? (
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
                  className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-4 text-sm font-semibold text-ink hover:border-ink disabled:opacity-60"
                >
                  {saving === 'draft' ? 'Updating…' : 'Unpublish'}
                </button>
                <button
                  type="button"
                  onClick={() => void changeStatus('archived')}
                  disabled={busy}
                  className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-4 text-sm font-semibold text-muted hover:border-ink hover:text-ink disabled:opacity-60"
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
          Status <PostStatusBadge status={postStatus} />
        </span>
        {publishedAt ? (
          <span>Published {formatDateTime(publishedAt)}</span>
        ) : (
          <span>Not published yet</span>
        )}
        {updatedAt ? <span>Updated {formatDateTime(updatedAt)}</span> : null}
        {dirty ? <span className="font-semibold text-accent">Unsaved changes</span> : null}
        {dirty ? (
          <button
            type="button"
            onClick={() => void loadPost()}
            className="inline-flex items-center gap-1 font-semibold text-ink hover:text-accent"
          >
            <RefreshCw aria-hidden className="size-3.5" />
            Discard changes
          </button>
        ) : null}
      </div>

      {successMessage ? (
        <div
          role="status"
          className="rounded-xl border border-forest/30 bg-forest/10 px-4 py-3 text-sm font-semibold text-forest"
        >
          {successMessage}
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
        id="post-form"
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-surface p-5">
            <div>
              <label htmlFor="post-title" className="block text-sm font-semibold text-ink">
                Title
              </label>
              <input
                id="post-title"
                type="text"
                value={form.title}
                onChange={(event) => handleTitleChange(event.target.value)}
                maxLength={200}
                required
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'post-title-error' : undefined}
                className={cn(inputClass, errors.title && 'border-destructive')}
              />
              {errors.title ? (
                <p id="post-title-error" role="alert" className="mt-1 text-xs text-destructive">
                  {errors.title}
                </p>
              ) : null}
            </div>

            <div className="mt-4">
              <label htmlFor="post-slug" className="block text-sm font-semibold text-ink">
                Slug
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="post-slug"
                  type="text"
                  value={form.slug}
                  onChange={(event) => {
                    setSlugTouched(true)
                    updateForm('slug', event.target.value)
                  }}
                  maxLength={200}
                  required
                  aria-invalid={Boolean(errors.slug)}
                  aria-describedby={errors.slug ? 'post-slug-error' : undefined}
                  className={cn(inputClass, 'mt-0 flex-1', errors.slug && 'border-destructive')}
                />
                <button
                  type="button"
                  onClick={() => {
                    setForm((current) => ({ ...current, slug: generateSlug(current.title) }))
                    setSlugTouched(true)
                    setErrors((current) => {
                      const next = { ...current }
                      delete next.slug
                      return next
                    })
                  }}
                  className="h-10 shrink-0 rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-ink hover:border-ink"
                >
                  Generate
                </button>
              </div>
              {errors.slug ? (
                <p id="post-slug-error" role="alert" className="mt-1 text-xs text-destructive">
                  {errors.slug}
                </p>
              ) : (
                <p className="mt-1 text-xs text-muted">
                  Letters, numbers, and single hyphens. Public URL: /blog/{form.slug || 'slug'}
                </p>
              )}
            </div>

            <div className="mt-4">
              <label htmlFor="post-excerpt" className="block text-sm font-semibold text-ink">
                Excerpt
              </label>
              <textarea
                id="post-excerpt"
                value={form.excerpt}
                onChange={(event) => updateForm('excerpt', event.target.value)}
                rows={3}
                maxLength={500}
                className={textareaClass}
              />
              <div className="mt-1 flex items-center justify-between text-xs text-muted">
                <span>Shown on the blog listing and article header.</span>
                <span>{form.excerpt.length}/500</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">Article content</p>
                <p className="text-xs text-muted">
                  Rich text is stored as structured JSON and validated on the server.
                </p>
              </div>
            </div>
            <ArticleEditor content={content} onChange={setContent} error={errors.content ?? null} />
          </div>
        </div>

        <aside className="space-y-5">
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              Organization
            </p>
            <div className="mt-4">
              <label htmlFor="post-category" className="block text-sm font-semibold text-ink">
                Category
              </label>
              <select
                id="post-category"
                value={form.categoryId}
                onChange={(event) => updateForm('categoryId', event.target.value)}
                className={inputClass}
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {errors.categoryId ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.categoryId}
                </p>
              ) : null}
            </div>

            <fieldset className="mt-4">
              <legend className="text-sm font-semibold text-ink">Tags</legend>
              {tags.length === 0 ? (
                <p className="mt-2 text-xs text-muted">
                  No tags yet. Create tags from the Tags page to attach them.
                </p>
              ) : (
                <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                  {tags.map((tag) => (
                    <li key={tag.id}>
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
                        <input
                          type="checkbox"
                          checked={form.tagIds.includes(tag.id)}
                          onChange={() => toggleTag(tag.id)}
                          className="size-4 accent-[var(--accent)]"
                        />
                        {tag.name}
                      </label>
                    </li>
                  ))}
                </ul>
              )}
              {errors.tagIds ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.tagIds}
                </p>
              ) : null}
            </fieldset>

            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(event) => updateForm('isFeatured', event.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
              Featured article
            </label>

            <div className="mt-4">
              <p className="text-sm font-semibold text-ink">Featured / cover image</p>
              {form.coverImageUrl ? (
                <div className="mt-2 overflow-hidden rounded-lg border border-line bg-paper">
                  <img
                    src={adminMediaUrl(form.coverImageUrl) ?? form.coverImageUrl}
                    alt="Selected cover preview"
                    className="aspect-video w-full object-cover"
                  />
                </div>
              ) : null}
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setMediaPickerOpen(true)}
                  className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line bg-surface px-3 text-xs font-semibold text-ink hover:border-ink"
                >
                  {form.coverImageUrl ? 'Change cover image' : 'Choose from Media Library'}
                </button>
                {form.coverImageUrl ? (
                  <button
                    type="button"
                    onClick={() => updateForm('coverImageUrl', '')}
                    className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-muted hover:border-ink hover:text-ink"
                  >
                    Clear cover
                  </button>
                ) : null}
              </div>
              <label htmlFor="post-cover" className="mt-3 block text-xs font-semibold text-ink">
                Or use an external cover image URL
              </label>
              <input
                id="post-cover"
                type="text"
                value={form.coverImageUrl}
                onChange={(event) => updateForm('coverImageUrl', event.target.value)}
                placeholder="https://example.com/cover.png"
                className={cn(inputClass, errors.coverImageUrl && 'border-destructive')}
              />
              {errors.coverImageUrl ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.coverImageUrl}
                </p>
              ) : (
                <p className="mt-1 text-xs text-muted">
                  Select an optimized image from the Media Library or keep an existing external URL.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              SEO
            </p>
            <div className="mt-4">
              <label htmlFor="post-meta-title" className="block text-sm font-semibold text-ink">
                Meta title
              </label>
              <input
                id="post-meta-title"
                type="text"
                value={form.metaTitle}
                onChange={(event) => updateForm('metaTitle', event.target.value)}
                maxLength={200}
                className={cn(inputClass, errors.metaTitle && 'border-destructive')}
              />
              <div className="mt-1 flex justify-between text-xs text-muted">
                <span>Optional. Defaults to the article title.</span>
                <span>{form.metaTitle.length}/200</span>
              </div>
              {errors.metaTitle ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.metaTitle}
                </p>
              ) : null}
            </div>
            <div className="mt-4">
              <label
                htmlFor="post-meta-description"
                className="block text-sm font-semibold text-ink"
              >
                Meta description
              </label>
              <textarea
                id="post-meta-description"
                value={form.metaDescription}
                onChange={(event) => updateForm('metaDescription', event.target.value)}
                rows={3}
                maxLength={320}
                className={cn(textareaClass, errors.metaDescription && 'border-destructive')}
              />
              <div className="mt-1 flex justify-between text-xs text-muted">
                <span>Optional. Defaults to the excerpt.</span>
                <span>{form.metaDescription.length}/320</span>
              </div>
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
        <TranslationPanel entityType="post" entityId={postId} />
      </div>

      <MediaPicker
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        title="Choose a featured image"
        onSelect={(media: MediaItem) => updateForm('coverImageUrl', media.variants.large.url)}
      />
    </div>
  )
}
