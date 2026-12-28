import '@/features/admin/adminI18n'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { MediaPicker } from '@/features/admin/media/components/MediaPicker'
import { TranslationPanel } from '@/features/admin/translations/TranslationPanel'
import { adminMediaUrl } from '@/features/admin/media/utils'
import type { MediaItem } from '@/features/admin/media/types'
import { getAdminSeo, updateAdminSeo } from '../services/siteService'
import type { AdminSeo } from '../types'

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'
const textareaClass =
  'mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm leading-relaxed text-ink focus:border-ink focus:outline-none'

function preview(url: string | null): string {
  if (!url) return ''
  if (url.startsWith('/media/')) return adminMediaUrl(url) ?? url
  return url.startsWith('/') || /^https?:/i.test(url) ? url : `/${url}`
}

export function AdminSeoPage() {
  usePageMeta({
    title: 'SEO settings',
    description: 'Manage global SEO defaults.',
    path: '/admin/settings/seo',
    noindex: true,
  })
  const [seo, setSeo] = useState<AdminSeo | null>(null)
  const [defaultTitle, setDefaultTitle] = useState('')
  const [defaultDescription, setDefaultDescription] = useState('')
  const [ogImageMediaId, setOgImageMediaId] = useState<number | null>(null)
  const [ogImagePreview, setOgImagePreview] = useState<string | null>(null)
  const [ogSiteName, setOgSiteName] = useState('')
  const [twitterCard, setTwitterCard] = useState<'summary' | 'summary_large_image'>(
    'summary_large_image',
  )
  const [canonicalOrigin, setCanonicalOrigin] = useState('')
  const [indexable, setIndexable] = useState(true)
  const [confirmNoindex, setConfirmNoindex] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const apply = (data: AdminSeo) => {
    setSeo(data)
    setDefaultTitle(data.defaultTitle)
    setDefaultDescription(data.defaultDescription)
    setOgImageMediaId(data.ogImageMediaId)
    setOgImagePreview(data.ogImageUrl)
    setOgSiteName(data.ogSiteName ?? '')
    setTwitterCard(data.twitterCard)
    setCanonicalOrigin(data.canonicalOrigin)
    setIndexable(data.indexable)
    setConfirmNoindex(false)
  }
  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      apply(await getAdminSeo())
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'We could not load SEO settings.')
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!indexable && !confirmNoindex) {
      setFormError(
        'Confirm that you want search engines to stop indexing the public website before saving.',
      )
      return
    }
    setSaving(true)
    setFormError(null)
    setSuccess(null)
    setErrors({})
    try {
      const updated = await updateAdminSeo({
        defaultTitle: defaultTitle.trim(),
        defaultDescription: defaultDescription.trim(),
        ogImageMediaId,
        ogSiteName: ogSiteName.trim() || null,
        twitterCard,
        canonicalOrigin: canonicalOrigin.trim(),
        indexable,
      })
      apply(updated)
      setSuccess('SEO settings saved.')
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setErrors(caught.fields)
        setFormError(
          Object.keys(caught.fields).length > 0
            ? 'Please correct the highlighted fields.'
            : caught.message,
        )
      } else {
        setFormError(caught instanceof Error ? caught.message : 'We could not save SEO settings.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <AdminFullScreenLoader label="Loading SEO settings…" />
  if (loadError || !seo) {
    return (
      <div className="space-y-5">
        <AdminPageHeading title="SEO settings" description="Manage global SEO defaults." />
        <AdminErrorPanel
          title="SEO settings unavailable"
          message={loadError ?? 'SEO settings not found.'}
          onRetry={() => void load()}
        />
      </div>
    )
  }

  const searchUrl = `${canonicalOrigin.replace(/\/+$/, '')}/`

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="SEO defaults"
        description="Global defaults used when a page does not provide its own title or description. Per-page article and project metadata still override these values."
      />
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

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <form
          onSubmit={submit}
          noValidate
          className="space-y-5 rounded-xl border border-line bg-surface p-5"
        >
          <div>
            <label htmlFor="seo-title" className="block text-sm font-semibold text-ink">
              Default page title
            </label>
            <input
              id="seo-title"
              type="text"
              value={defaultTitle}
              onChange={(e) => setDefaultTitle(e.target.value)}
              maxLength={200}
              className={cn(inputClass, errors.defaultTitle && 'border-destructive')}
            />
            <div className="mt-1 flex justify-between text-xs text-muted">
              <span>Used when a page has no specific title.</span>
              <span>{defaultTitle.length}/200</span>
            </div>
            {errors.defaultTitle ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.defaultTitle}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="seo-description" className="block text-sm font-semibold text-ink">
              Default meta description
            </label>
            <textarea
              id="seo-description"
              value={defaultDescription}
              onChange={(e) => setDefaultDescription(e.target.value)}
              rows={4}
              maxLength={320}
              className={cn(textareaClass, errors.defaultDescription && 'border-destructive')}
            />
            <div className="mt-1 flex justify-between text-xs text-muted">
              <span>Recommended length: 120–160 characters.</span>
              <span className={defaultDescription.length > 160 ? 'text-gold' : ''}>
                {defaultDescription.length}/320
              </span>
            </div>
            {errors.defaultDescription ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.defaultDescription}
              </p>
            ) : null}
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Default Open Graph image</p>
            {ogImagePreview ? (
              <img
                src={preview(ogImagePreview)}
                alt="Open Graph preview"
                className="mt-2 aspect-[1200/630] w-full max-w-md rounded border border-line bg-paper object-cover"
              />
            ) : (
              <p className="mt-1 text-xs text-muted">
                Default share image is used when none is selected.
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-ink hover:border-ink"
              >
                Choose OG image
              </button>
              {ogImageMediaId !== null ? (
                <button
                  type="button"
                  onClick={() => {
                    setOgImageMediaId(null)
                    setOgImagePreview('/og-cover.png')
                  }}
                  className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-muted"
                >
                  Reset
                </button>
              ) : null}
            </div>
            {errors.ogImageMediaId ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.ogImageMediaId}
              </p>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="seo-site-name" className="block text-sm font-semibold text-ink">
                Open Graph site name
              </label>
              <input
                id="seo-site-name"
                type="text"
                value={ogSiteName}
                onChange={(e) => setOgSiteName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="seo-twitter" className="block text-sm font-semibold text-ink">
                Twitter card
              </label>
              <select
                id="seo-twitter"
                value={twitterCard}
                onChange={(e) =>
                  setTwitterCard(e.target.value as 'summary' | 'summary_large_image')
                }
                className={inputClass}
              >
                <option value="summary_large_image">summary_large_image</option>
                <option value="summary">summary</option>
              </select>
              {errors.twitterCard ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.twitterCard}
                </p>
              ) : null}
            </div>
          </div>
          <div>
            <label htmlFor="seo-origin" className="block text-sm font-semibold text-ink">
              Canonical origin
            </label>
            <input
              id="seo-origin"
              type="url"
              value={canonicalOrigin}
              onChange={(e) => setCanonicalOrigin(e.target.value)}
              placeholder="https://example.com/base"
              className={cn(inputClass, errors.canonicalOrigin && 'border-destructive')}
            />
            <p className="mt-1 text-xs text-muted">
              Include the deployment base path (for example /mohammad.Mesgarzadeh) when required.
            </p>
            {errors.canonicalOrigin ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.canonicalOrigin}
              </p>
            ) : null}
          </div>
          <div className="rounded-lg border border-line bg-paper p-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={indexable}
                onChange={(e) => {
                  setIndexable(e.target.checked)
                  setConfirmNoindex(false)
                }}
                className="size-4 accent-[var(--accent)]"
              />
              Allow search engines to index the public website
            </label>
            {!indexable ? (
              <div className="mt-3 rounded border border-destructive/40 bg-surface p-3">
                <p className="text-sm font-semibold text-destructive">
                  This will switch the whole public website to noindex.
                </p>
                <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs text-ink-soft">
                  <input
                    type="checkbox"
                    checked={confirmNoindex}
                    onChange={(e) => setConfirmNoindex(e.target.checked)}
                    className="mt-0.5 size-4 accent-[var(--accent)]"
                  />
                  I understand this asks search engines not to index public pages and will update
                  exported robots.txt.
                </label>
              </div>
            ) : null}
            {errors.indexable ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.indexable}
              </p>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={saving || (!indexable && !confirmNoindex)}
            className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save aria-hidden className="size-4" />
            {saving ? 'Saving…' : 'Save SEO settings'}
          </button>
        </form>

        <aside className="h-fit rounded-xl border border-line bg-surface p-5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
            Search preview
          </p>
          <div className="mt-4 rounded-lg border border-line bg-paper p-4">
            <p className="break-all text-xs text-ink-soft">{searchUrl}</p>
            <p className="mt-1 line-clamp-2 text-lg font-medium text-accent">
              {defaultTitle || 'Default page title'}
            </p>
            <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-ink-soft">
              {defaultDescription || 'Default meta description preview.'}
            </p>
          </div>
          <div className="mt-4 space-y-2 text-xs text-muted">
            <p>Title: {defaultTitle.length}/200 characters</p>
            <p>Description: {defaultDescription.length}/320 characters</p>
            <p>Twitter card: {twitterCard}</p>
            <p>Robots: {indexable ? 'index, follow' : 'noindex, follow'}</p>
          </div>
        </aside>
      </div>

      <div className="mt-6">
        <TranslationPanel
          entityType="settings"
          entityId="seo"
          fields={[
            { key: 'defaultTitle', labelKey: 'defaultTitle' },
            { key: 'defaultDescription', labelKey: 'defaultDescription', kind: 'textarea' },
            { key: 'ogSiteName', labelKey: 'name' },
          ]}
        />
      </div>

      <MediaPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="Choose an Open Graph image"
        onSelect={(media: MediaItem) => {
          setOgImageMediaId(media.id)
          setOgImagePreview(media.variants.large.url)
          setPickerOpen(false)
        }}
      />
    </div>
  )
}
