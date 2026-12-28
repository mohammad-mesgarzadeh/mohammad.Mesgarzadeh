import '@/features/admin/adminI18n'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Save, UserRound, X } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { MediaPicker } from '@/features/admin/media/components/MediaPicker'
import { TranslationPanel } from '@/features/admin/translations/TranslationPanel'
import { adminMediaUrl } from '@/features/admin/media/utils'
import type { MediaItem } from '@/features/admin/media/types'
import { getAdminProfile, updateAdminProfile } from '../services/siteService'
import { SocialLinksEditor } from '../components/SocialLinksEditor'
import type { AdminProfile, AdminProfilePayload, AdminSocialLink } from '../types'

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'
const textareaClass =
  'mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm leading-relaxed text-ink focus:border-ink focus:outline-none'

function previewImage(url: string | null): string {
  if (!url) return ''
  if (url.startsWith('/media/')) return adminMediaUrl(url) ?? url
  return url.startsWith('/') || /^https?:/i.test(url) ? url : `/${url}`
}

export function AdminProfilePage() {
  usePageMeta({
    title: 'Profile',
    description: 'Manage public profile content.',
    path: '/admin/profile',
    noindex: true,
  })
  const [profile, setProfile] = useState<AdminProfile | null>(null)
  const [fullName, setFullName] = useState('')
  const [professionalTitle, setProfessionalTitle] = useState('')
  const [shortBio, setShortBio] = useState('')
  const [biography, setBiography] = useState('')
  const [location, setLocation] = useState('')
  const [publicEmail, setPublicEmail] = useState('')
  const [resumeUrl, setResumeUrl] = useState('')
  const [avatarMediaId, setAvatarMediaId] = useState<number | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [socialLinks, setSocialLinks] = useState<AdminSocialLink[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const applyProfile = (item: AdminProfile) => {
    setProfile(item)
    setFullName(item.fullName)
    setProfessionalTitle(item.professionalTitle)
    setShortBio(item.shortBio)
    setBiography(item.biography ?? '')
    setLocation(item.location ?? '')
    setPublicEmail(item.publicEmail ?? '')
    setResumeUrl(item.resumeUrl ?? '')
    setAvatarMediaId(item.avatarMediaId)
    setAvatarPreview(item.avatarUrl)
    setRemoveAvatar(false)
    setSocialLinks(item.socialLinks ?? [])
  }

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      applyProfile(await getAdminProfile())
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'We could not load the profile.')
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
    const payload: AdminProfilePayload = {
      fullName: fullName.trim(),
      professionalTitle: professionalTitle.trim(),
      shortBio: shortBio.trim(),
      biography: biography.trim() || null,
      location: location.trim() || null,
      publicEmail: publicEmail.trim() || null,
      resumeUrl: resumeUrl.trim() || null,
      avatarMediaId,
      removeAvatar,
      socialLinks,
    }
    try {
      const updated = await updateAdminProfile(payload)
      applyProfile(updated)
      setSuccess('Profile saved.')
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setErrors(caught.fields)
        setFormError(
          Object.keys(caught.fields).length > 0
            ? 'Please correct the highlighted fields.'
            : caught.message,
        )
      } else {
        setFormError(caught instanceof Error ? caught.message : 'We could not save the profile.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <AdminFullScreenLoader label="Loading profile…" />
  if (loadError || !profile) {
    return (
      <div className="space-y-5">
        <AdminPageHeading title="Profile" description="Manage public profile content." />
        <AdminErrorPanel
          title="Profile unavailable"
          message={loadError ?? 'Profile not found.'}
          onRetry={() => void load()}
        />
      </div>
    )
  }

  const preview = previewImage(removeAvatar ? null : avatarPreview)

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Profile"
        description="Manage the verified public profile shown on the homepage, About page, and contact screen. Only real personal information is displayed."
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="block text-sm font-semibold text-ink">
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={cn(inputClass, errors.fullName && 'border-destructive')}
              />
              {errors.fullName ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.fullName}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="profile-title" className="block text-sm font-semibold text-ink">
                Professional title
              </label>
              <input
                id="profile-title"
                type="text"
                value={professionalTitle}
                onChange={(e) => setProfessionalTitle(e.target.value)}
                className={cn(inputClass, errors.professionalTitle && 'border-destructive')}
              />
              {errors.professionalTitle ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.professionalTitle}
                </p>
              ) : null}
            </div>
          </div>
          <div>
            <label htmlFor="profile-short-bio" className="block text-sm font-semibold text-ink">
              Short biography
            </label>
            <textarea
              id="profile-short-bio"
              value={shortBio}
              onChange={(e) => setShortBio(e.target.value)}
              rows={3}
              maxLength={500}
              className={cn(textareaClass, errors.shortBio && 'border-destructive')}
            />
            <div className="mt-1 flex justify-between text-xs text-muted">
              <span>Used in hero and summaries.</span>
              <span>{shortBio.length}/500</span>
            </div>
            {errors.shortBio ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.shortBio}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="profile-biography" className="block text-sm font-semibold text-ink">
              Detailed biography
            </label>
            <textarea
              id="profile-biography"
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              rows={5}
              className={cn(textareaClass, errors.biography && 'border-destructive')}
            />
            {errors.biography ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.biography}
              </p>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-location" className="block text-sm font-semibold text-ink">
                Location
              </label>
              <input
                id="profile-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="profile-email" className="block text-sm font-semibold text-ink">
                Public contact email
              </label>
              <input
                id="profile-email"
                type="email"
                value={publicEmail}
                onChange={(e) => setPublicEmail(e.target.value)}
                className={cn(inputClass, errors.publicEmail && 'border-destructive')}
              />
              {errors.publicEmail ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.publicEmail}
                </p>
              ) : null}
            </div>
          </div>
          <div>
            <label htmlFor="profile-resume" className="block text-sm font-semibold text-ink">
              Resume URL
            </label>
            <input
              id="profile-resume"
              type="url"
              value={resumeUrl}
              onChange={(e) => setResumeUrl(e.target.value)}
              placeholder="https://…"
              className={cn(inputClass, errors.resumeUrl && 'border-destructive')}
            />
            {errors.resumeUrl ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.resumeUrl}
              </p>
            ) : null}
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Profile image</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-ink hover:border-ink"
              >
                Choose from Media Library
              </button>
              {avatarPreview ? (
                <button
                  type="button"
                  onClick={() => {
                    setRemoveAvatar(true)
                    setAvatarMediaId(null)
                    setAvatarPreview(null)
                  }}
                  className="inline-flex h-9 items-center gap-1 rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-muted hover:border-ink hover:text-ink"
                >
                  <X aria-hidden className="size-3.5" />
                  Remove image
                </button>
              ) : null}
            </div>
            {errors.avatarMediaId ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.avatarMediaId}
              </p>
            ) : null}
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Social links</p>
            <p className="mt-1 text-xs text-muted">
              Used across header/footer/contact/About. Unsafe URLs are rejected server-side.
            </p>
            <div className="mt-2">
              <SocialLinksEditor links={socialLinks} onChange={setSocialLinks} />
            </div>
            {errors.socialLinks ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.socialLinks}
              </p>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
          >
            <Save aria-hidden className="size-4" />
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </form>

        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              Live preview
            </p>
            <div className="mt-4 overflow-hidden rounded-lg border border-line bg-paper">
              {preview ? (
                <img
                  src={preview}
                  alt="Profile preview"
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="grid aspect-[4/3] place-items-center bg-paper-deep text-muted">
                  <UserRound aria-hidden className="size-8" />
                </div>
              )}
            </div>
            <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
              {fullName || 'Full name'}
            </h3>
            <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-accent">
              {professionalTitle || 'Professional title'}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              {shortBio || 'Short biography preview.'}
            </p>
            {location ? <p className="mt-3 text-xs text-muted">Based in {location}</p> : null}
            {publicEmail ? (
              <p className="mt-1 break-all text-xs text-muted">{publicEmail}</p>
            ) : null}
            <ul className="mt-4 space-y-2 border-t border-line pt-3">
              {socialLinks.map((link, index) => (
                <li key={`${link.platform}-${index}`} className="text-xs">
                  <span className="font-semibold text-ink">{link.label}</span>{' '}
                  <span className="break-all text-muted">{link.url}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <div className="mt-6">
        <TranslationPanel entityType="profile" entityId="1" />
      </div>

      <MediaPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="Choose a profile image"
        onSelect={(media: MediaItem) => {
          setAvatarMediaId(media.id)
          setAvatarPreview(media.variants.large.url)
          setRemoveAvatar(false)
          setPickerOpen(false)
        }}
      />
    </div>
  )
}
