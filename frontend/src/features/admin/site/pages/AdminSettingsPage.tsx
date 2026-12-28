import '@/features/admin/adminI18n'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { MediaPicker } from '@/features/admin/media/components/MediaPicker'
import { TranslationPanel } from '@/features/admin/translations/TranslationPanel'
import { adminMediaUrl } from '@/features/admin/media/utils'
import type { MediaItem } from '@/features/admin/media/types'
import { getAdminSettings, updateAdminSettings } from '../services/siteService'
import { SocialLinksEditor } from '../components/SocialLinksEditor'
import type { AdminIdentity, AdminIdentityPayload, AdminSocialLink } from '../types'

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'
const textareaClass =
  'mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm leading-relaxed text-ink focus:border-ink focus:outline-none'

function preview(url: string | null): string {
  if (!url) return ''
  if (url.startsWith('/media/')) return adminMediaUrl(url) ?? url
  return url.startsWith('/') || /^https?:/i.test(url) ? url : `/${url}`
}

export function AdminSettingsPage() {
  usePageMeta({
    title: 'Website settings',
    description: 'Manage website identity and footer settings.',
    path: '/admin/settings',
    noindex: true,
  })
  const [identity, setIdentity] = useState<AdminIdentity | null>(null)
  const [websiteName, setWebsiteName] = useState('')
  const [websiteDescription, setWebsiteDescription] = useState('')
  const [logoMediaId, setLogoMediaId] = useState<number | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [faviconMediaId, setFaviconMediaId] = useState<number | null>(null)
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null)
  const [footerDescription, setFooterDescription] = useState('')
  const [footerLinks, setFooterLinks] = useState<{ label: string; url: string }[]>([])
  const [copyrightText, setCopyrightText] = useState('')
  const [publicContactEmail, setPublicContactEmail] = useState('')
  const [socialLinks, setSocialLinks] = useState<AdminSocialLink[]>([])
  const [picker, setPicker] = useState<'logo' | 'favicon' | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const apply = (data: AdminIdentity, links: AdminSocialLink[]) => {
    setIdentity(data)
    setWebsiteName(data.websiteName)
    setWebsiteDescription(data.websiteDescription)
    setLogoMediaId(data.logoMediaId)
    setLogoPreview(data.logoUrl)
    setFaviconMediaId(data.faviconMediaId)
    setFaviconPreview(data.faviconUrl)
    setFooterDescription(data.footerDescription ?? '')
    setFooterLinks(data.footerLinks ?? [])
    setCopyrightText(data.copyrightText ?? '')
    setPublicContactEmail(data.publicContactEmail ?? '')
    setSocialLinks(links)
  }
  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const result = await getAdminSettings()
      apply(result.identity, result.socialLinks)
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'We could not load website settings.')
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    setSuccess(null)
    setErrors({})
    const payload: AdminIdentityPayload = {
      websiteName: websiteName.trim(),
      websiteDescription: websiteDescription.trim(),
      logoMediaId,
      faviconMediaId,
      footerDescription: footerDescription.trim() || null,
      footerLinks: footerLinks.filter((link) => link.label.trim() !== '' && link.url.trim() !== ''),
      copyrightText: copyrightText.trim() || null,
      publicContactEmail: publicContactEmail.trim() || null,
      socialLinks,
    }
    try {
      const result = await updateAdminSettings(payload)
      apply(result.identity, result.socialLinks)
      setSuccess('Website settings saved.')
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setErrors(caught.fields)
        setFormError(
          Object.keys(caught.fields).length > 0
            ? 'Please correct the highlighted fields.'
            : caught.message,
        )
      } else {
        setFormError(
          caught instanceof Error ? caught.message : 'We could not save website settings.',
        )
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <AdminFullScreenLoader label="Loading website settings…" />
  if (loadError || !identity) {
    return (
      <div className="space-y-5">
        <AdminPageHeading
          title="Website settings"
          description="Manage website identity, contact, and footer settings."
        />
        <AdminErrorPanel
          title="Settings unavailable"
          message={loadError ?? 'Settings not found.'}
          onRetry={() => void load()}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Website settings"
        description="Manage website identity, logos, public contact information, footer content, and social links. No raw HTML, CSS, or JavaScript settings are allowed."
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

      <form onSubmit={submit} noValidate className="space-y-6">
        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="font-display text-xl font-semibold text-ink">Identity</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="settings-name" className="block text-sm font-semibold text-ink">
                Website name
              </label>
              <input
                id="settings-name"
                type="text"
                value={websiteName}
                onChange={(e) => setWebsiteName(e.target.value)}
                className={cn(inputClass, errors.websiteName && 'border-destructive')}
              />
              {errors.websiteName ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.websiteName}
                </p>
              ) : null}
            </div>
            <div>
              <label
                htmlFor="settings-description"
                className="block text-sm font-semibold text-ink"
              >
                Website description
              </label>
              <textarea
                id="settings-description"
                value={websiteDescription}
                onChange={(e) => setWebsiteDescription(e.target.value)}
                rows={3}
                className={cn(textareaClass, errors.websiteDescription && 'border-destructive')}
              />
              {errors.websiteDescription ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.websiteDescription}
                </p>
              ) : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm font-semibold text-ink">Logo</p>
                {logoPreview ? (
                  <img
                    src={preview(logoPreview)}
                    alt="Logo preview"
                    className="mt-2 h-16 w-16 rounded border border-line bg-paper object-contain p-2"
                  />
                ) : (
                  <p className="mt-1 text-xs text-muted">
                    Default brand mark is used when no logo is selected.
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPicker('logo')}
                    className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-ink hover:border-ink"
                  >
                    Choose logo
                  </button>
                  {logoMediaId !== null ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoMediaId(null)
                        setLogoPreview(null)
                      }}
                      className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-muted"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
                {errors.logoMediaId ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {errors.logoMediaId}
                  </p>
                ) : null}
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Favicon</p>
                {faviconPreview ? (
                  <img
                    src={preview(faviconPreview)}
                    alt="Favicon preview"
                    className="mt-2 h-16 w-16 rounded border border-line bg-paper object-contain p-2"
                  />
                ) : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPicker('favicon')}
                    className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-ink hover:border-ink"
                  >
                    Choose favicon
                  </button>
                  {faviconMediaId !== null ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFaviconMediaId(null)
                        setFaviconPreview('/favicon.svg')
                      }}
                      className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-muted"
                    >
                      Reset
                    </button>
                  ) : null}
                </div>
                {errors.faviconMediaId ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {errors.faviconMediaId}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="font-display text-xl font-semibold text-ink">
            Public contact &amp; social
          </h2>
          <div className="mt-4">
            <label htmlFor="settings-email" className="block text-sm font-semibold text-ink">
              Public contact email
            </label>
            <input
              id="settings-email"
              type="email"
              value={publicContactEmail}
              onChange={(e) => setPublicContactEmail(e.target.value)}
              className={cn(inputClass, errors.publicContactEmail && 'border-destructive')}
            />
            {errors.publicContactEmail ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.publicContactEmail}
              </p>
            ) : null}
            <p className="mt-1 text-xs text-muted">
              This is the public contact address only. The administrator login email is never
              exposed here.
            </p>
          </div>
          <div className="mt-5">
            <p className="text-sm font-semibold text-ink">Social links</p>
            <div className="mt-2">
              <SocialLinksEditor links={socialLinks} onChange={setSocialLinks} />
            </div>
            {errors.socialLinks ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.socialLinks}
              </p>
            ) : null}
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="font-display text-xl font-semibold text-ink">Footer</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="settings-footer-description"
                className="block text-sm font-semibold text-ink"
              >
                Footer description
              </label>
              <textarea
                id="settings-footer-description"
                value={footerDescription}
                onChange={(e) => setFooterDescription(e.target.value)}
                rows={3}
                className={textareaClass}
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Footer links</p>
              <div className="mt-2 space-y-2">
                {footerLinks.map((link, index) => (
                  <div
                    key={index}
                    className="grid gap-2 rounded-lg border border-line bg-paper p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]"
                  >
                    <label className="sr-only" htmlFor={`footer-label-${index}`}>
                      Footer link label
                    </label>
                    <input
                      id={`footer-label-${index}`}
                      type="text"
                      value={link.label}
                      onChange={(e) =>
                        setFooterLinks(
                          footerLinks.map((item, i) =>
                            i === index ? { ...item, label: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="Label"
                      className={inputClass}
                    />
                    <label className="sr-only" htmlFor={`footer-url-${index}`}>
                      Footer link URL
                    </label>
                    <input
                      id={`footer-url-${index}`}
                      type="text"
                      value={link.url}
                      onChange={(e) =>
                        setFooterLinks(
                          footerLinks.map((item, i) =>
                            i === index ? { ...item, url: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="/projects or https://…"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      aria-label={`Remove footer link ${index + 1}`}
                      onClick={() => setFooterLinks(footerLinks.filter((_, i) => i !== index))}
                      className="inline-flex h-10 items-center justify-center rounded-[var(--radius)] border border-line px-3 text-muted hover:border-destructive hover:text-destructive"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  disabled={footerLinks.length >= 12}
                  onClick={() => setFooterLinks([...footerLinks, { label: '', url: '/' }])}
                  className="inline-flex h-9 items-center gap-2 rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50"
                >
                  <Plus aria-hidden className="size-3.5" />
                  Add footer link
                </button>
              </div>
              {errors.footerLinks ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.footerLinks}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="settings-copyright" className="block text-sm font-semibold text-ink">
                Copyright text
              </label>
              <input
                id="settings-copyright"
                type="text"
                value={copyrightText}
                onChange={(e) => setCopyrightText(e.target.value)}
                placeholder="Leave blank to use the default year and website name"
                className={cn(inputClass, errors.copyrightText && 'border-destructive')}
              />
              {errors.copyrightText ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.copyrightText}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
        >
          <Save aria-hidden className="size-4" />
          {saving ? 'Saving…' : 'Save website settings'}
        </button>
      </form>

      <div className="mt-6">
        <TranslationPanel
          entityType="settings"
          entityId="identity"
          fields={[
            { key: 'websiteDescription', labelKey: 'websiteDescription', kind: 'textarea' },
            { key: 'footerDescription', labelKey: 'footerDescription', kind: 'textarea' },
          ]}
        />
      </div>

      <MediaPicker
        open={picker !== null}
        onOpenChange={(open) => {
          if (!open) setPicker(null)
        }}
        title={picker === 'favicon' ? 'Choose a favicon' : 'Choose a logo'}
        onSelect={(media: MediaItem) => {
          if (picker === 'favicon') {
            setFaviconMediaId(media.id)
            setFaviconPreview(media.variants.thumb.url)
          } else {
            setLogoMediaId(media.id)
            setLogoPreview(media.variants.medium.url)
          }
          setPicker(null)
        }}
      />
    </div>
  )
}
