import '@/features/admin/adminI18n'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Save } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { generateSlug } from '@/features/admin/blog/utils/slug'
import { TranslationPanel } from '@/features/admin/translations/TranslationPanel'
import { createService, getService, updateService } from '../services/portfolioService'
import { commaToList, linesToList } from '../utils'
import type { AdminService, AdminServicePayload } from '../types'

const ICONS = [
  'globe',
  'layout-dashboard',
  'shopping-bag',
  'code',
  'smartphone',
  'palette',
  'settings',
  'rocket',
  'layers',
  'database',
]
const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'
const textareaClass =
  'mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none'

interface FormState {
  id: string
  number: string
  title: string
  summary: string
  detailedDescription: string
  icon: string
  deliverables: string
  relatedProjectSlugs: string
  displayOrder: string
  isActive: boolean
}
const EMPTY: FormState = {
  id: '',
  number: '01',
  title: '',
  summary: '',
  detailedDescription: '',
  icon: '',
  deliverables: '',
  relatedProjectSlugs: '',
  displayOrder: '0',
  isActive: true,
}

function toForm(service: AdminService): FormState {
  return {
    id: service.id,
    number: service.number,
    title: service.title,
    summary: service.summary,
    detailedDescription: service.detailedDescription ?? '',
    icon: service.icon ?? '',
    deliverables: service.deliverables.join('\n'),
    relatedProjectSlugs: service.relatedProjectSlugs.join(', '),
    displayOrder: String(service.displayOrder),
    isActive: service.isActive,
  }
}

export function AdminServiceFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const flash = (location.state as { flash?: string } | null)?.flash ?? null
  usePageMeta({
    title: isEdit ? 'Edit service' : 'New service',
    description: 'Manage a portfolio service.',
    path: isEdit ? `/admin/services/${id}/edit` : '/admin/services/create',
    noindex: true,
  })
  const [form, setForm] = useState<FormState>(EMPTY)
  const [contactCount, setContactCount] = useState(0)
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(flash)
  const [saving, setSaving] = useState(false)
  const [idTouched, setIdTouched] = useState(isEdit)

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      const service = await getService(id)
      setForm(toForm(service))
      setContactCount(service.contactMessageCount)
      setIdTouched(true)
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'We could not load this service.')
    } finally {
      setLoading(false)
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

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    setSuccess(null)
    const payload: AdminServicePayload = {
      number: form.number.trim() || '01',
      title: form.title.trim(),
      summary: form.summary.trim(),
      detailedDescription: form.detailedDescription.trim() || null,
      icon: form.icon.trim() || null,
      deliverables: linesToList(form.deliverables),
      relatedProjectSlugs: commaToList(form.relatedProjectSlugs),
      displayOrder: Number.parseInt(form.displayOrder || '0', 10) || 0,
      isActive: form.isActive,
    }
    try {
      if (!isEdit) {
        const created = await createService({ ...payload, id: form.id.trim() })
        setForm(toForm(created))
        setContactCount(created.contactMessageCount)
        setSuccess('Service created.')
        navigate(`/admin/services/${created.id}/edit`, {
          replace: true,
          state: { flash: 'Service created.' },
        })
      } else {
        const updated = await updateService(id as string, payload)
        setForm(toForm(updated))
        setContactCount(updated.contactMessageCount)
        setSuccess('Changes saved.')
      }
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setErrors(caught.fields)
        setFormError(
          Object.keys(caught.fields).length > 0
            ? 'Please correct the highlighted fields.'
            : caught.message,
        )
      } else
        setFormError(caught instanceof Error ? caught.message : 'We could not save the service.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <AdminFullScreenLoader label="Loading service…" />
  if (loadError)
    return (
      <div className="space-y-5">
        <AdminPageHeading title="Edit service" description="Manage service details." />
        <AdminErrorPanel
          title="Service unavailable"
          message={loadError}
          onRetry={() => void load()}
        />
        <Link
          to="/admin/services"
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to services
        </Link>
      </div>
    )

  return (
    <div className="space-y-6">
      <Link
        to="/admin/services"
        className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        All services
      </Link>
      <AdminPageHeading
        title={isEdit ? 'Edit service' : 'New service'}
        description="Existing service identifiers remain stable so historical inquiries continue to resolve correctly."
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
      {contactCount > 0 ? (
        <div
          role="status"
          className="rounded-xl border border-gold/50 bg-surface px-4 py-3 text-sm text-ink"
        >
          This service is referenced by {contactCount} contact message
          {contactCount === 1 ? '' : 's'}. Deactivating it hides it from the public site but
          preserves historical inquiries; the service identifier cannot be changed.
        </div>
      ) : null}
      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-surface p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="service-id" className="block text-sm font-semibold text-ink">
                  Service ID
                </label>
                <input
                  id="service-id"
                  type="text"
                  value={form.id}
                  disabled={isEdit}
                  onChange={(e) => {
                    setIdTouched(true)
                    update('id', e.target.value)
                  }}
                  placeholder="website-development"
                  className={cn(
                    inputClass,
                    errors.id && 'border-destructive',
                    isEdit && 'opacity-60',
                  )}
                />
                <p className="mt-1 text-xs text-muted">
                  {isEdit
                    ? 'Stable identifier — cannot be changed.'
                    : 'Lowercase letters, numbers, and single hyphens.'}
                </p>
                {errors.id ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {errors.id}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="service-number" className="block text-sm font-semibold text-ink">
                  Number
                </label>
                <input
                  id="service-number"
                  type="text"
                  value={form.number}
                  onChange={(e) => update('number', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="mt-4">
              <label htmlFor="service-title" className="block text-sm font-semibold text-ink">
                Title
              </label>
              <input
                id="service-title"
                type="text"
                value={form.title}
                onChange={(e) => {
                  const value = e.target.value
                  setForm((c) => ({
                    ...c,
                    title: value,
                    id: isEdit || idTouched ? c.id : generateSlug(value),
                  }))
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
              <label htmlFor="service-summary" className="block text-sm font-semibold text-ink">
                Summary
              </label>
              <textarea
                id="service-summary"
                value={form.summary}
                onChange={(e) => update('summary', e.target.value)}
                rows={3}
                className={cn(textareaClass, errors.summary && 'border-destructive')}
              />
              {errors.summary ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.summary}
                </p>
              ) : null}
            </div>
            <div className="mt-4">
              <label htmlFor="service-detailed" className="block text-sm font-semibold text-ink">
                Detailed description
              </label>
              <textarea
                id="service-detailed"
                value={form.detailedDescription}
                onChange={(e) => update('detailedDescription', e.target.value)}
                rows={4}
                className={textareaClass}
              />
            </div>
          </div>
          <div className="rounded-xl border border-line bg-surface p-5">
            <div>
              <label
                htmlFor="service-deliverables"
                className="block text-sm font-semibold text-ink"
              >
                Deliverables (one per line)
              </label>
              <textarea
                id="service-deliverables"
                value={form.deliverables}
                onChange={(e) => update('deliverables', e.target.value)}
                rows={5}
                className={textareaClass}
              />
            </div>
            <div className="mt-4">
              <label htmlFor="service-related" className="block text-sm font-semibold text-ink">
                Related project slugs (comma separated)
              </label>
              <input
                id="service-related"
                type="text"
                value={form.relatedProjectSlugs}
                onChange={(e) => update('relatedProjectSlugs', e.target.value)}
                className={inputClass}
              />
              {errors.relatedProjectSlugs ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.relatedProjectSlugs}
                </p>
              ) : null}
            </div>
          </div>
        </div>
        <aside className="space-y-5">
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              Settings
            </p>
            <div className="mt-4">
              <label htmlFor="service-icon" className="block text-sm font-semibold text-ink">
                Icon
              </label>
              <select
                id="service-icon"
                value={form.icon}
                onChange={(e) => update('icon', e.target.value)}
                className={inputClass}
              >
                <option value="">No icon</option>
                {ICONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
              {errors.icon ? (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {errors.icon}
                </p>
              ) : null}
            </div>
            <div className="mt-4">
              <label htmlFor="service-order" className="block text-sm font-semibold text-ink">
                Display order
              </label>
              <input
                id="service-order"
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) => update('displayOrder', e.target.value)}
                className={inputClass}
              />
            </div>
            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => update('isActive', e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
              Active on public site
            </label>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
          >
            <Save aria-hidden className="size-4" />
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create service'}
          </button>
        </aside>
      </form>

      <div className="mt-6">
        <TranslationPanel entityType="service" entityId={isEdit ? (id ?? null) : null} />
      </div>
    </div>
  )
}
