import '@/features/admin/adminI18n'
import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Check, Copy, Image as ImageIcon, RefreshCw, Search, Upload, X } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminEmptyState, AdminErrorPanel, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import { listMedia, uploadMediaFile } from '../services/mediaService'
import { absoluteAdminMediaUrl, adminMediaUrl } from '../utils'
import type { MediaItem, MediaPage } from '../types'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILE_BYTES = 5 * 1024 * 1024

interface UploadEntry {
  id: string
  name: string
  size: number
  progress: number
  status: 'queued' | 'uploading' | 'done' | 'error'
  error?: string
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const inputClass =
  'h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'

export function MediaLibraryPage() {
  usePageMeta({
    title: 'Media Library',
    description: 'Upload, organize, search, and manage images used across the blog.',
    path: '/admin/media',
    noindex: true,
  })

  const [searchParams, setSearchParams] = useSearchParams()
  const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const q = searchParams.get('q')?.trim() ?? ''
  const mimeType = searchParams.get('mimeType')?.trim() ?? ''
  const sortParam = searchParams.get('sort') ?? 'created_desc'
  const sort = [
    'created_desc',
    'created_asc',
    'filename_asc',
    'filename_desc',
    'size_desc',
    'size_asc',
  ].includes(sortParam)
    ? sortParam
    : 'created_desc'

  const [searchDraft, setSearchDraft] = useState(q)
  useEffect(() => {
    setSearchDraft(q)
  }, [q])

  const [data, setData] = useState<MediaPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestSeq = useRef(0)

  const [dragActive, setDragActive] = useState(false)
  const [uploadEntries, setUploadEntries] = useState<UploadEntry[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [copiedId, setCopiedId] = useState<number | null>(null)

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
        const result = await listMedia({
          page,
          perPage: 24,
          search: q !== '' ? q : undefined,
          mimeType: mimeType !== '' ? mimeType : undefined,
          sort,
        })
        if (seq === requestSeq.current) {
          setData(result)
        }
      } catch (caught) {
        if (seq === requestSeq.current) {
          setError(
            caught instanceof Error
              ? caught.message
              : 'We could not load the media library right now.',
          )
        }
      } finally {
        if (seq === requestSeq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [page, q, mimeType, sort],
  )

  useEffect(() => {
    void load('initial')
  }, [load])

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

  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList)
    if (files.length === 0 || uploading) {
      return
    }
    setUploadError(null)
    const valid: File[] = []
    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setUploadError(`${file.name}: only JPEG, PNG, and WebP images are supported.`)
        continue
      }
      if (file.size > MAX_FILE_BYTES) {
        setUploadError(`${file.name}: each image must be 5 MB or smaller.`)
        continue
      }
      valid.push(file)
    }
    if (valid.length === 0) {
      return
    }

    const entries: UploadEntry[] = valid.map((file, index) => ({
      id: `${Date.now()}-${index}-${file.name}`,
      name: file.name,
      size: file.size,
      progress: 0,
      status: 'queued',
    }))
    setUploadEntries(entries)
    setUploading(true)

    let anySucceeded = false
    for (let index = 0; index < valid.length; index++) {
      const file = valid[index] as File
      const entry = entries[index] as UploadEntry
      setUploadEntries((current) =>
        current.map((item) => (item.id === entry.id ? { ...item, status: 'uploading' } : item)),
      )
      try {
        await uploadMediaFile(file, (percent) => {
          setUploadEntries((current) =>
            current.map((item) => (item.id === entry.id ? { ...item, progress: percent } : item)),
          )
        })
        anySucceeded = true
        setUploadEntries((current) =>
          current.map((item) =>
            item.id === entry.id ? { ...item, progress: 100, status: 'done' } : item,
          ),
        )
      } catch (caught) {
        const message =
          caught instanceof AdminApiError
            ? caught.fields && Object.keys(caught.fields).length > 0
              ? Object.values(caught.fields).join(' ')
              : caught.message
            : caught instanceof Error
              ? caught.message
              : 'Upload failed.'
        setUploadEntries((current) =>
          current.map((item) =>
            item.id === entry.id ? { ...item, status: 'error', error: message } : item,
          ),
        )
      }
    }
    setUploading(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    if (anySucceeded) {
      updateParams({ page: null })
      await load('refresh')
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragActive(false)
    if (event.dataTransfer.files.length > 0) {
      void uploadFiles(event.dataTransfer.files)
    }
  }

  const copyPublicUrl = async (item: MediaItem) => {
    try {
      await navigator.clipboard.writeText(absoluteAdminMediaUrl(item.variants.large.url))
      setCopiedId(item.id)
      window.setTimeout(
        () => setCopiedId((current) => (current === item.id ? null : current)),
        2000,
      )
    } catch {
      setCopiedId(null)
    }
  }

  const hasFilters = q !== '' || mimeType !== '' || sort !== 'created_desc'
  const items = data?.media ?? []
  const pagination = data?.pagination

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Media Library"
        description="Upload images once, optimize them for the web, and reuse them in articles and featured images."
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
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
            >
              <Upload aria-hidden className="size-4" />
              {uploading ? 'Uploading…' : 'Upload images'}
            </button>
          </>
        }
      />

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={cn(
          'rounded-xl border-2 border-dashed p-6 text-center transition-colors',
          dragActive ? 'border-accent bg-accent-soft/40' : 'border-line bg-surface',
        )}
      >
        <input
          ref={fileInputRef}
          id="media-library-upload"
          aria-label="Choose image files"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(event) => void uploadFiles(event.target.files ?? [])}
        />
        <span className="mx-auto inline-flex size-11 items-center justify-center rounded-full border border-line bg-paper text-ink-soft">
          <Upload aria-hidden className="size-5" />
        </span>
        <p className="mt-3 text-sm font-semibold text-ink">
          Drag and drop images here, or{' '}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="text-accent underline underline-offset-2 hover:text-ink disabled:opacity-60"
          >
            choose files
          </button>
        </p>
        <p className="mt-1 text-xs text-muted">
          JPEG, PNG, or WebP · up to 5 MB each · up to 10 images per batch · optimized to WebP
          variants
        </p>
        {uploadError ? (
          <p role="alert" className="mt-2 text-xs text-destructive">
            {uploadError}
          </p>
        ) : null}
      </div>

      {uploadEntries.length > 0 ? (
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-ink">Uploads</h2>
            <button
              type="button"
              onClick={() => setUploadEntries([])}
              disabled={uploading}
              className="text-xs font-semibold text-muted hover:text-ink disabled:opacity-50"
            >
              Clear list
            </button>
          </div>
          <ul className="mt-3 space-y-2.5">
            {uploadEntries.map((entry) => (
              <li key={entry.id} className="rounded-lg border border-line bg-paper px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-sm font-semibold text-ink">
                    {entry.name}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    {formatBytes(entry.size)} ·{' '}
                    {entry.status === 'done'
                      ? 'Uploaded'
                      : entry.status === 'error'
                        ? 'Failed'
                        : entry.status === 'queued'
                          ? 'Queued'
                          : `${entry.progress}%`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`Upload progress for ${entry.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={entry.status === 'done' ? 100 : entry.progress}
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep"
                >
                  <div
                    className={cn(
                      'h-full transition-[width]',
                      entry.status === 'error' ? 'bg-destructive' : 'bg-accent',
                    )}
                    style={{ width: `${entry.status === 'done' ? 100 : entry.progress}%` }}
                  />
                </div>
                {entry.error ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {entry.error}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-xl border border-line bg-surface p-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-3 lg:flex-row lg:items-end"
        >
          <div className="flex-1">
            <label htmlFor="media-search" className="block text-xs font-semibold text-ink">
              Search
            </label>
            <div className="relative mt-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
              <input
                id="media-search"
                type="search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Search filename, alt text, caption, or token…"
                maxLength={100}
                className={cn(inputClass, 'pl-9')}
              />
            </div>
          </div>
          <div>
            <label htmlFor="media-mime" className="block text-xs font-semibold text-ink">
              File type
            </label>
            <select
              id="media-mime"
              value={mimeType}
              onChange={(event) =>
                updateParams({ mimeType: event.target.value || null, page: null })
              }
              className={cn(inputClass, 'mt-1')}
            >
              <option value="">All types</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WebP</option>
            </select>
          </div>
          <div>
            <label htmlFor="media-sort" className="block text-xs font-semibold text-ink">
              Sort
            </label>
            <select
              id="media-sort"
              value={sort}
              onChange={(event) =>
                updateParams({
                  sort: event.target.value === 'created_desc' ? null : event.target.value,
                  page: null,
                })
              }
              className={cn(inputClass, 'mt-1')}
            >
              <option value="created_desc">Newest first</option>
              <option value="created_asc">Oldest first</option>
              <option value="filename_asc">Filename A–Z</option>
              <option value="filename_desc">Filename Z–A</option>
              <option value="size_desc">Largest first</option>
              <option value="size_asc">Smallest first</option>
            </select>
          </div>
          <button
            type="submit"
            className="h-10 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
          >
            Apply
          </button>
        </form>
        {hasFilters ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
            <span>
              {pagination
                ? `${pagination.total} image${pagination.total === 1 ? '' : 's'} found`
                : 'Filtering images'}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchDraft('')
                updateParams({ q: null, mimeType: null, sort: null, page: null })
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
        <div aria-busy="true" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <span className="sr-only">Loading media…</span>
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="aspect-square animate-pulse bg-paper-deep" />
              <div className="space-y-2 p-3">
                <div className="h-3 w-3/4 animate-pulse rounded bg-paper-deep" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-paper-deep" />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {!loading && error ? (
        <AdminErrorPanel
          title="Media unavailable"
          message={error}
          onRetry={() => void load('refresh')}
        />
      ) : null}

      {!loading && !error && data ? (
        items.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface">
            <AdminEmptyState
              icon={<ImageIcon aria-hidden className="size-5" />}
              title={hasFilters ? 'No images match these filters' : 'No images yet'}
              description={
                hasFilters
                  ? 'Try a different search term or clear the filters.'
                  : 'Upload your first JPEG, PNG, or WebP image using the area above.'
              }
            />
          </div>
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="group overflow-hidden rounded-xl border border-line bg-surface"
                >
                  <Link
                    to={`/admin/media/${item.id}`}
                    className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <div className="aspect-square overflow-hidden border-b border-line bg-paper-deep">
                      <img
                        src={adminMediaUrl(item.variants.thumb.url) ?? undefined}
                        alt={item.altText ?? item.originalFilename}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="p-3">
                      <p className="truncate text-sm font-semibold text-ink">
                        {item.originalFilename}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-muted">
                        {item.width} × {item.height} · {formatBytes(item.fileSize)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                  </Link>
                  <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                      {item.mimeType.replace('image/', '')}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void copyPublicUrl(item)}
                        aria-label={`Copy public URL for ${item.originalFilename}`}
                        className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-line px-2 py-1 text-[10px] font-semibold text-ink hover:border-ink"
                      >
                        {copiedId === item.id ? (
                          <Check aria-hidden className="size-3" />
                        ) : (
                          <Copy aria-hidden className="size-3" />
                        )}
                        {copiedId === item.id ? 'Copied' : 'Copy URL'}
                      </button>
                      <Link
                        to={`/admin/media/${item.id}`}
                        className="rounded-[var(--radius)] border border-line px-2 py-1 text-[10px] font-semibold text-ink hover:border-ink"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {pagination && pagination.totalPages > 1 ? (
              <nav
                aria-label="Media pagination"
                className="flex items-center justify-between gap-4 border-t border-line pt-4"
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
                  Page {pagination.page} of {pagination.totalPages} · {pagination.total} images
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
          </>
        )
      ) : null}
    </div>
  )
}
