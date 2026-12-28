import '@/features/admin/adminI18n'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Save } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { PostStatusBadge } from '@/features/admin/blog/components/PostStatusBadge'
import {
  createExperience,
  getExperience,
  updateExperience,
  updateExperienceStatus,
} from '../services/portfolioService'
import { commaToList } from '../utils'
import type { AdminExperience, AdminExperiencePayload, ContentStatus } from '../types'

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'
const textareaClass =
  'mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none'

interface FormState {
  positionTitle: string
  organization: string
  employmentType: string
  location: string
  description: string
  startDate: string
  endDate: string
  isCurrent: boolean
  technologies: string
  displayOrder: string
}
const EMPTY: FormState = {
  positionTitle: '',
  organization: '',
  employmentType: '',
  location: '',
  description: '',
  startDate: '',
  endDate: '',
  isCurrent: false,
  technologies: '',
  displayOrder: '0',
}

function toForm(exp: AdminExperience): FormState {
  return {
    positionTitle: exp.positionTitle,
    organization: exp.organization,
    employmentType: exp.employmentType ?? '',
    location: exp.location ?? '',
    description: exp.description ?? '',
    startDate: exp.startDate,
    endDate: exp.endDate ?? '',
    isCurrent: exp.isCurrent,
    technologies: exp.technologies.join(', '),
    displayOrder: String(exp.displayOrder),
  }
}

export function AdminExperienceFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const flash = (location.state as { flash?: string } | null)?.flash ?? null
  usePageMeta({
    title: isEdit ? 'Edit experience' : 'New experience',
    description: 'Manage a professional experience entry.',
    path: isEdit ? `/admin/experience/${id}/edit` : '/admin/experience/create',
    noindex: true,
  })
  const [form, setForm] = useState<FormState>(EMPTY)
  const [status, setStatus] = useState<ContentStatus>('draft')
  const [experienceId, setExperienceId] = useState<number | null>(id ? Number(id) : null)
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(flash)
  const [saving, setSaving] = useState<ContentStatus | 'save' | null>(null)

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      const exp = await getExperience(id)
      setForm(toForm(exp))
      setStatus(exp.status)
      setExperienceId(exp.id)
    } catch (caught) {
      setLoadError(
        caught instanceof Error ? caught.message : 'We could not load this experience entry.',
      )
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
  const payload = (nextStatus?: ContentStatus): AdminExperiencePayload => ({
    positionTitle: form.positionTitle.trim(),
    organization: form.organization.trim(),
    employmentType: form.employmentType.trim() || null,
    location: form.location.trim() || null,
    description: form.description.trim() || null,
    startDate: form.startDate,
    endDate: form.isCurrent ? null : form.endDate || null,
    isCurrent: form.isCurrent,
    technologies: commaToList(form.technologies),
    displayOrder: Number.parseInt(form.displayOrder || '0', 10) || 0,
    status: nextStatus ?? status,
  })
  const applyError = (caught: unknown, fallback: string) => {
    if (caught instanceof AdminApiError) {
      setErrors(caught.fields)
      setFormError(
        Object.keys(caught.fields).length > 0
          ? 'Please correct the highlighted fields.'
          : caught.message,
      )
    } else setFormError(caught instanceof Error ? caught.message : fallback)
  }
  const save = async (nextStatus?: ContentStatus) => {
    setSaving(nextStatus ?? 'save')
    setFormError(null)
    setSuccess(null)
    try {
      if (experienceId === null) {
        const created = await createExperience(payload(nextStatus ?? 'draft'))
        setStatus(created.status)
        setExperienceId(created.id)
        setSuccess(created.status === 'published' ? 'Experience entry published.' : 'Draft saved.')
        navigate(`/admin/experience/${created.id}/edit`, {
          replace: true,
          state: { flash: 'Experience entry created.' },
        })
      } else {
        const updated = await updateExperience(experienceId, payload())
        setStatus(updated.status)
        setSuccess('Changes saved.')
      }
    } catch (caught) {
      applyError(caught, 'We could not save the experience entry.')
    } finally {
      setSaving(null)
    }
  }
  const changeStatus = async (nextStatus: ContentStatus) => {
    if (experienceId === null) {
      await save(nextStatus)
      return
    }
    setSaving(nextStatus)
    setFormError(null)
    try {
      const updated = await updateExperienceStatus(experienceId, nextStatus)
      setStatus(updated.status)
      setSuccess(
        nextStatus === 'published' ? 'Experience entry published.' : 'Experience entry updated.',
      )
    } catch (caught) {
      applyError(caught, 'We could not update the experience status.')
    } finally {
      setSaving(null)
    }
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void save()
  }

  if (loading) return <AdminFullScreenLoader label="Loading experience…" />
  if (loadError)
    return (
      <div className="space-y-5">
        <AdminPageHeading title="Edit experience" description="Manage experience details." />
        <AdminErrorPanel
          title="Experience unavailable"
          message={loadError}
          onRetry={() => void load()}
        />
        <Link
          to="/admin/experience"
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to experience
        </Link>
      </div>
    )
  const busy = saving !== null

  return (
    <div className="space-y-6">
      <Link
        to="/admin/experience"
        className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        All experience
      </Link>
      <AdminPageHeading
        title={experienceId === null ? 'New experience' : 'Edit experience'}
        description="Only add verified roles, dates, and descriptions. No fabricated employment history."
        actions={
          <>
            <button
              type="submit"
              form="experience-form"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
            >
              <Save aria-hidden className="size-4" />
              {saving === 'save'
                ? 'Saving…'
                : experienceId === null
                  ? 'Save draft'
                  : 'Save changes'}
            </button>
            {status !== 'published' || experienceId === null ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void changeStatus('published')}
                className="inline-flex h-10 items-center rounded-[var(--radius)] border border-forest/30 bg-forest px-4 text-sm font-semibold text-forest-ink disabled:opacity-60"
              >
                {saving === 'published' ? 'Publishing…' : 'Publish'}
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void changeStatus('draft')}
                className="inline-flex h-10 items-center rounded-[var(--radius)] border border-line bg-surface px-4 text-sm font-semibold text-ink disabled:opacity-60"
              >
                {saving === 'draft' ? 'Updating…' : 'Unpublish'}
              </button>
            )}
          </>
        }
      />
      <div className="flex items-center gap-2 text-xs text-muted">
        Status <PostStatusBadge status={status} />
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
        id="experience-form"
        onSubmit={submit}
        noValidate
        className="max-w-3xl space-y-5 rounded-xl border border-line bg-surface p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-title" className="block text-sm font-semibold text-ink">
              Position title
            </label>
            <input
              id="exp-title"
              type="text"
              value={form.positionTitle}
              onChange={(e) => update('positionTitle', e.target.value)}
              className={cn(inputClass, errors.positionTitle && 'border-destructive')}
            />
            {errors.positionTitle ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.positionTitle}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="exp-org" className="block text-sm font-semibold text-ink">
              Organization
            </label>
            <input
              id="exp-org"
              type="text"
              value={form.organization}
              onChange={(e) => update('organization', e.target.value)}
              className={cn(inputClass, errors.organization && 'border-destructive')}
            />
            {errors.organization ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.organization}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="exp-type" className="block text-sm font-semibold text-ink">
              Employment type
            </label>
            <input
              id="exp-type"
              type="text"
              value={form.employmentType}
              onChange={(e) => update('employmentType', e.target.value)}
              placeholder="Full-time, Contract…"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="exp-location" className="block text-sm font-semibold text-ink">
              Location
            </label>
            <input
              id="exp-location"
              type="text"
              value={form.location}
              onChange={(e) => update('location', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="exp-start" className="block text-sm font-semibold text-ink">
              Start date
            </label>
            <input
              id="exp-start"
              type="date"
              value={form.startDate}
              onChange={(e) => update('startDate', e.target.value)}
              className={cn(inputClass, errors.startDate && 'border-destructive')}
            />
            {errors.startDate ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.startDate}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="exp-end" className="block text-sm font-semibold text-ink">
              End date
            </label>
            <input
              id="exp-end"
              type="date"
              value={form.endDate}
              disabled={form.isCurrent}
              onChange={(e) => update('endDate', e.target.value)}
              className={cn(
                inputClass,
                errors.endDate && 'border-destructive',
                form.isCurrent && 'opacity-60',
              )}
            />
            {errors.endDate ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.endDate}
              </p>
            ) : null}
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            checked={form.isCurrent}
            onChange={(e) => {
              update('isCurrent', e.target.checked)
              if (e.target.checked) update('endDate', '')
            }}
            className="size-4 accent-[var(--accent)]"
          />
          Current position
        </label>
        <div>
          <label htmlFor="exp-description" className="block text-sm font-semibold text-ink">
            Description
          </label>
          <textarea
            id="exp-description"
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            rows={4}
            className={textareaClass}
          />
        </div>
        <div>
          <label htmlFor="exp-tech" className="block text-sm font-semibold text-ink">
            Technologies (comma separated)
          </label>
          <input
            id="exp-tech"
            type="text"
            value={form.technologies}
            onChange={(e) => update('technologies', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="exp-order" className="block text-sm font-semibold text-ink">
            Display order
          </label>
          <input
            id="exp-order"
            type="number"
            min={0}
            value={form.displayOrder}
            onChange={(e) => update('displayOrder', e.target.value)}
            className={inputClass}
          />
        </div>
      </form>
    </div>
  )
}
