import '@/features/admin/adminI18n'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Check, Copy, RefreshCw, Save, Trash2 } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { formatDateTime } from '@/features/admin/utils/format'
import { deleteMedia, getMedia, updateMedia } from '../services/mediaService'
import { absoluteAdminMediaUrl, adminMediaUrl } from '../utils'
import type { MediaItem } from '../types'

const inputClass =
  'mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function MediaDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()

  usePageMeta({
    title: 'Media details',
    description: 'Inspect and edit metadata for a media library image.',
    path: `/admin/media/${id}`,
    noindex: true,
  })

  const [media, setMedia] = useState<MediaItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [altText, setAltText] = useState('')
  const [caption, setCaption] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const applyMedia = (item: MediaItem) => {
    setMedia(item)
    setAltText(item.altText ?? '')
    setCaption(item.caption ?? '')
  }

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const item = await getMedia(id)
      applyMedia(item)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'We could not load this media asset.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!media) {
      return
    }
    setSaving(true)
    setFieldErrors({})
    setActionError(null)
    setSaveMessage(null)
    try {
      const updated = await updateMedia(media.id, {
        altText: altText.trim() === '' ? null : altText.trim(),
        caption: caption.trim() === '' ? null : caption.trim(),
      })
      applyMedia(updated)
      setSaveMessage('Metadata saved.')
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setFieldErrors(caught.fields)
        if (Object.keys(caught.fields).length === 0) {
          setActionError(caught.message)
        }
      } else {
        setActionError(caught instanceof Error ? caught.message : 'We could not save the metadata.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!media) {
      return
    }
    setDeleting(true)
    setActionError(null)
    try {
      await deleteMedia(media.id)
      navigate('/admin/media', { replace: true })
    } catch (caught) {
      setConfirmDelete(false)
      if (caught instanceof AdminApiError) {
        setActionError(
          caught.fields?.usage ? `${caught.message} ${caught.fields.usage}` : caught.message,
        )
      } else {
        setActionError(caught instanceof Error ? caught.message : 'We could not delete this image.')
      }
    } finally {
      setDeleting(false)
    }
  }

  const copyUrl = async () => {
    if (!media) {
      return
    }
    try {
      await navigator.clipboard.writeText(absoluteAdminMediaUrl(media.publicUrl))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (loading) {
    return <AdminFullScreenLoader label="Loading media details…" />
  }

  if (error || !media) {
    return (
      <div className="space-y-5">
        <Link
          to="/admin/media"
          className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
        >
          <ArrowLeft aria-hidden className="size-3.5" />
          Media Library
        </Link>
        <AdminErrorPanel
          title="Media unavailable"
          message={error ?? 'This media asset could not be found.'}
          onRetry={() => void load()}
        />
      </div>
    )
  }

  const usage = media.usage ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/media"
          className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
        >
          <ArrowLeft aria-hidden className="size-3.5" />
          Media Library
        </Link>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex h-9 items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-3 text-sm font-semibold text-ink hover:border-ink"
        >
          <RefreshCw aria-hidden className="size-4" />
          Refresh
        </button>
      </div>

      <div>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
          {media.originalFilename}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          Uploaded {formatDateTime(media.createdAt)} · {media.mimeType}
        </p>
      </div>

      {saveMessage ? (
        <div
          role="status"
          className="rounded-xl border border-forest/30 bg-forest/10 px-4 py-3 text-sm font-semibold text-forest"
        >
          {saveMessage}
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

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="overflow-hidden rounded-lg border border-line bg-paper-deep">
            <img
              src={adminMediaUrl(media.variants.large.url) ?? undefined}
              alt={media.altText ?? media.originalFilename}
              className="mx-auto max-h-[480px] w-full object-contain"
            />
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Dimensions
              </dt>
              <dd className="mt-1 font-semibold text-ink">
                {media.width} × {media.height}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Original size
              </dt>
              <dd className="mt-1 font-semibold text-ink">{formatBytes(media.fileSize)}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Format
              </dt>
              <dd className="mt-1 font-semibold uppercase text-ink">{media.fileExtension}</dd>
            </div>
          </dl>

          <div className="mt-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              Public large URL
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-[var(--radius)] border border-line bg-paper px-2.5 py-2 text-xs text-ink-soft">
                {absoluteAdminMediaUrl(media.variants.large.url)}
              </code>
              <button
                type="button"
                onClick={() => void copyUrl()}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-ink hover:border-ink"
              >
                {copied ? (
                  <Check aria-hidden className="size-3.5" />
                ) : (
                  <Copy aria-hidden className="size-3.5" />
                )}
                {copied ? 'Copied' : 'Copy URL'}
              </button>
            </div>
            <p className="mt-2 text-xs text-muted">
              Optimized WebP variants are generated at 320, 640, and 1200 px maximum dimensions.
            </p>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
              Metadata
            </h2>
            <form onSubmit={handleSave} className="mt-4 space-y-4" noValidate>
              <div>
                <label htmlFor="media-alt" className="block text-sm font-semibold text-ink">
                  Alt text
                </label>
                <textarea
                  id="media-alt"
                  value={altText}
                  onChange={(event) => setAltText(event.target.value)}
                  rows={2}
                  maxLength={300}
                  placeholder="Describe the image for screen readers"
                  className={cn(inputClass, fieldErrors.alt_text && 'border-destructive')}
                />
                <div className="mt-1 flex justify-between text-xs text-muted">
                  <span>Used for accessibility when the image is inserted.</span>
                  <span>{altText.length}/300</span>
                </div>
                {fieldErrors.alt_text ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {fieldErrors.alt_text}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="media-caption" className="block text-sm font-semibold text-ink">
                  Caption
                </label>
                <textarea
                  id="media-caption"
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="Optional caption for editorial context"
                  className={cn(inputClass, fieldErrors.caption && 'border-destructive')}
                />
                <div className="mt-1 flex justify-between text-xs text-muted">
                  <span>Optional.</span>
                  <span>{caption.length}/500</span>
                </div>
                {fieldErrors.caption ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {fieldErrors.caption}
                  </p>
                ) : null}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
              >
                <Save aria-hidden className="size-4" />
                {saving ? 'Saving…' : 'Save metadata'}
              </button>
            </form>
          </section>

          <section
            className={cn(
              'rounded-xl border bg-surface p-5',
              usage.length > 0 ? 'border-gold/50' : 'border-line',
            )}
          >
            <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
              Usage
            </h2>
            {usage.length > 0 ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-ink-soft">
                  This image is used by {usage.length} article{usage.length === 1 ? '' : 's'} and
                  cannot be deleted until it is removed from them.
                </p>
                <ul className="space-y-2">
                  {usage.map((entry) => (
                    <li
                      key={entry.articleId}
                      className="rounded-lg border border-line bg-paper px-3 py-2 text-sm"
                    >
                      <Link
                        to={
                          entry.target === 'project'
                            ? `/admin/projects/${entry.articleId}/edit`
                            : entry.target === 'skill'
                              ? `/admin/skills/${entry.articleId}/edit`
                              : `/admin/posts/${entry.articleId}/edit`
                        }
                        className="font-semibold text-ink hover:text-accent"
                      >
                        {entry.title}
                      </Link>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                        {entry.status} · {entry.locations.join(', ')}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-soft">
                No article currently references this image. It can be safely deleted.
              </p>
            )}

            <div className="mt-5 border-t border-line pt-4">
              {confirmDelete ? (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-destructive">
                    Delete this image permanently? This cannot be undone.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void handleDelete()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius)] bg-destructive px-3 text-sm font-semibold text-destructive-foreground disabled:opacity-60"
                    >
                      {deleting ? 'Deleting…' : 'Confirm delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink hover:border-ink"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={usage.length > 0}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-muted hover:border-destructive hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 aria-hidden className="size-4" />
                  Delete image
                </button>
              )}
              {usage.length > 0 ? (
                <p className="mt-2 text-xs text-muted">
                  Delete is disabled while the image is referenced. Remove it from those articles
                  first.
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
