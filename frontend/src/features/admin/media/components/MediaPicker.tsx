import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import * as Dialog from '@radix-ui/react-dialog'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { adminMediaUrl } from '../utils'
import { listMedia, uploadMediaFile } from '../services/mediaService'
import type { MediaItem } from '../types'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILE_BYTES = 5 * 1024 * 1024

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function MediaPicker({
  open,
  onOpenChange,
  onSelect,
  title = 'Choose an image',
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (media: MediaItem) => void
  title?: string
}) {
  const { t } = useTranslation('admin')
  const [items, setItems] = useState<MediaItem[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [searchDraft, setSearchDraft] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [mimeFilter, setMimeFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<MediaItem | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    listMedia({
      page,
      perPage: 12,
      search: appliedSearch !== '' ? appliedSearch : undefined,
      mimeType: mimeFilter !== '' ? mimeFilter : undefined,
      sort: 'created_desc',
    })
      .then((result) => {
        if (!cancelled) {
          setItems(result.media)
          setTotalPages(result.pagination.totalPages)
          setPage(result.pagination.page)
          setSelected((current) =>
            current ? (result.media.find((item) => item.id === current.id) ?? current) : current,
          )
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(
            caught instanceof Error ? caught.message : 'We could not load the media library.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [open, page, appliedSearch, mimeFilter, reloadKey])

  useEffect(() => {
    if (open) {
      setPage(1)
      setSelected(null)
      setUploadError(null)
      setUploadProgress(0)
    }
  }, [open])

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPage(1)
    setAppliedSearch(searchDraft.trim())
  }

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      return
    }
    const list = Array.from(files)
    setUploadError(null)
    for (const file of list) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setUploadError('Only JPEG, PNG, and WebP images are supported.')
        return
      }
      if (file.size > MAX_FILE_BYTES) {
        setUploadError('Each image must be 5 MB or smaller.')
        return
      }
    }

    setUploading(true)
    setUploadProgress(0)
    let lastUploaded: MediaItem | null = null
    try {
      for (let index = 0; index < list.length; index++) {
        const file = list[index] as File
        const uploaded = await uploadMediaFile(file, (percent) => {
          const aggregate = Math.round(((index + percent / 100) / list.length) * 100)
          setUploadProgress(aggregate)
        })
        lastUploaded = uploaded
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setPage(1)
      setAppliedSearch('')
      setSearchDraft('')
      setReloadKey((value) => value + 1)
      if (lastUploaded) {
        setSelected(lastUploaded)
      }
    } catch (caught) {
      setUploadError(
        caught instanceof Error ? caught.message : 'The upload failed. Please try again.',
      )
    } finally {
      setUploading(false)
      setUploadProgress(100)
    }
  }

  const confirmSelection = () => {
    if (!selected) {
      return
    }
    onSelect(selected)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-night/70 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[min(1100px,94vw)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-line bg-surface text-ink shadow-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <Dialog.Title className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
                {title}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-ink-soft">
                Select an optimized image from the media library or upload a new one.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close media picker"
                className="inline-flex size-9 items-center justify-center rounded-[var(--radius)] border border-line text-ink hover:border-ink"
              >
                <X aria-hidden className="size-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="border-b border-line px-5 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <form onSubmit={handleSearch} role="search" className="flex flex-1 gap-2">
                <div className="relative min-w-[180px] flex-1">
                  <Search
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                  />
                  <label htmlFor="media-picker-search" className="sr-only">
                    Search media
                  </label>
                  <input
                    id="media-picker-search"
                    type="search"
                    value={searchDraft}
                    onChange={(event) => setSearchDraft(event.target.value)}
                    placeholder="Search filename, alt text, or caption…"
                    className="h-9 w-full rounded-[var(--radius)] border border-line bg-paper pl-9 pr-3 text-sm text-ink"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 rounded-[var(--radius)] bg-ink px-3 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
                >
                  Search
                </button>
              </form>
              <label htmlFor="media-picker-mime" className="sr-only">
                Filter by file type
              </label>
              <select
                id="media-picker-mime"
                value={mimeFilter}
                onChange={(event) => {
                  setPage(1)
                  setMimeFilter(event.target.value)
                }}
                className="h-9 rounded-[var(--radius)] border border-line bg-paper px-2 text-sm text-ink"
              >
                <option value="">All types</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/png">PNG</option>
                <option value="image/webp">WebP</option>
              </select>
              <input
                ref={fileInputRef}
                id="media-picker-upload"
                aria-label="Upload new image files"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(event) => void handleUpload(event.target.files)}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-3 text-sm font-semibold text-ink hover:border-ink disabled:opacity-60"
              >
                <Upload aria-hidden className="size-4" />
                {uploading ? 'Uploading…' : 'Upload new'}
              </button>
              <button
                type="button"
                aria-label="Refresh media"
                onClick={() => setReloadKey((value) => value + 1)}
                disabled={loading}
                className="inline-flex size-9 items-center justify-center rounded-[var(--radius)] border border-line text-ink hover:border-ink disabled:opacity-60"
              >
                <RefreshCw aria-hidden className={cn('size-4', loading && 'animate-spin')} />
              </button>
            </div>
            {uploading ? (
              <div className="mt-3">
                <div
                  role="progressbar"
                  aria-label="Upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={uploadProgress}
                  className="h-2 overflow-hidden rounded-full bg-paper-deep"
                >
                  <div
                    className="h-full bg-accent transition-[width]"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-muted">
                  Uploading and optimizing… {uploadProgress}%
                </p>
              </div>
            ) : null}
            {uploadError ? (
              <p role="alert" className="mt-2 text-xs text-destructive">
                {uploadError}
              </p>
            ) : null}
          </div>

          <div className="grid min-h-0 flex-1 overflow-hidden md:grid-cols-[minmax(0,1fr)_280px]">
            <div className="min-h-0 overflow-y-auto p-4">
              {loading ? (
                <div aria-busy="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <span className="sr-only">Loading media…</span>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="aspect-square animate-pulse rounded-lg border border-line bg-paper-deep"
                    />
                  ))}
                </div>
              ) : null}

              {!loading && error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-line bg-paper p-6 text-center"
                >
                  <p className="font-semibold text-ink">Media unavailable</p>
                  <p className="mt-1 text-sm text-ink-soft">{error}</p>
                  <button
                    type="button"
                    onClick={() => setReloadKey((value) => value + 1)}
                    className="mt-4 rounded-[var(--radius)] border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:border-ink"
                  >
                    Try again
                  </button>
                </div>
              ) : null}

              {!loading && !error && items.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line-strong bg-paper p-10 text-center">
                  <ImageIcon aria-hidden className="size-8 text-muted" />
                  <p className="mt-3 font-semibold text-ink">No images found</p>
                  <p className="mt-1 max-w-sm text-sm text-ink-soft">
                    Upload a JPEG, PNG, or WebP image to use it in articles.
                  </p>
                </div>
              ) : null}

              {!loading && !error && items.length > 0 ? (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {items.map((item) => {
                    const isSelected = selected?.id === item.id
                    const thumb = adminMediaUrl(item.variants.thumb.url)
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          onDoubleClick={() => {
                            onSelect(item)
                            onOpenChange(false)
                          }}
                          aria-pressed={isSelected}
                          aria-label={`Select ${item.originalFilename}`}
                          className={cn(
                            'group relative block w-full overflow-hidden rounded-lg border bg-paper text-left transition-colors',
                            isSelected
                              ? 'border-accent ring-2 ring-accent'
                              : 'border-line hover:border-ink',
                          )}
                        >
                          <span className="block aspect-square overflow-hidden bg-paper-deep">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={item.altText ?? item.originalFilename}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </span>
                          <span className="block px-2 py-1.5">
                            <span className="block truncate text-xs font-semibold text-ink">
                              {item.originalFilename}
                            </span>
                            <span className="mt-0.5 block font-mono text-[10px] text-muted">
                              {item.width} × {item.height}
                            </span>
                          </span>
                          {isSelected ? (
                            <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-accent text-accent-ink">
                              <Check aria-hidden className="size-3.5" />
                            </span>
                          ) : null}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : null}

              {totalPages > 1 ? (
                <nav
                  aria-label="Media picker pagination"
                  className="mt-4 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    disabled={page <= 1}
                    className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-line px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                  >
                    <ChevronLeft aria-hidden className="size-3.5 flip-rtl" />
                    {t('pagination.previous')}
                  </button>
                  <span className="text-xs text-muted">
                    {t('pagination.pageOf', { page, total: totalPages })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                    disabled={page >= totalPages}
                    className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-line px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                  >
                    {t('pagination.next')}
                    <ChevronRight aria-hidden className="size-3.5 flip-rtl" />
                  </button>
                </nav>
              ) : null}
            </div>

            <aside className="flex min-h-0 flex-col border-t border-line bg-paper p-4 md:border-l md:border-t-0">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                Selection
              </p>
              {selected ? (
                <div className="mt-3 flex min-h-0 flex-1 flex-col">
                  <div className="overflow-hidden rounded-lg border border-line bg-surface">
                    <img
                      src={adminMediaUrl(selected.variants.medium.url) ?? undefined}
                      alt={selected.altText ?? selected.originalFilename}
                      className="max-h-56 w-full object-contain"
                    />
                  </div>
                  <p className="mt-3 truncate text-sm font-semibold text-ink">
                    {selected.originalFilename}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted">
                    {selected.width} × {selected.height} · {formatBytes(selected.fileSize)}
                  </p>
                  {selected.altText ? (
                    <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                      Alt: {selected.altText}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-muted">No alt text set yet.</p>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                  Select an image from the grid to preview its metadata.
                </p>
              )}
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={confirmSelection}
                  disabled={!selected}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check aria-hidden className="size-4" />
                  Use this image
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="inline-flex h-10 items-center justify-center rounded-[var(--radius)] border border-line px-4 text-sm font-semibold text-ink hover:border-ink"
                >
                  Cancel
                </button>
              </div>
            </aside>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
