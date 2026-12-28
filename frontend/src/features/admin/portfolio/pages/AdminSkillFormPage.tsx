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
import {
  createSkill,
  getSkill,
  listSkillCategories,
  updateSkill,
} from '../services/portfolioService'
import type { AdminSkill, AdminSkillCategory, AdminSkillPayload } from '../types'

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'

export function AdminSkillFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const flash = (location.state as { flash?: string } | null)?.flash ?? null
  usePageMeta({
    title: isEdit ? 'Edit skill' : 'New skill',
    description: 'Manage a portfolio skill.',
    path: isEdit ? `/admin/skills/${id}/edit` : '/admin/skills/create',
    noindex: true,
  })
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [icon, setIcon] = useState('')
  const [displayOrder, setDisplayOrder] = useState('0')
  const [featured, setFeatured] = useState(false)
  const [isActive, setIsActive] = useState(true)
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [categories, setCategories] = useState<AdminSkillCategory[]>([])
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(flash)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    listSkillCategories()
      .then(setCategories)
      .catch(() => undefined)
  }, [])
  const load = useCallback(async () => {
    if (!id) {
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      const skill = await getSkill(id)
      setName(skill.name)
      setSlug(skill.slug)
      setCategoryId(skill.categoryId)
      setIcon(skill.icon ?? '')
      setDisplayOrder(String(skill.displayOrder))
      setFeatured(skill.featured)
      setIsActive(skill.isActive)
      setSlugTouched(true)
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'We could not load this skill.')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => {
    void load()
  }, [load])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    setSuccess(null)
    const payload: AdminSkillPayload = {
      name: name.trim(),
      slug: slug.trim(),
      categoryId,
      icon: icon.trim() || null,
      displayOrder: Number.parseInt(displayOrder || '0', 10) || 0,
      featured,
      isActive,
    }
    try {
      if (!isEdit) {
        const created: AdminSkill = await createSkill(payload)
        setSuccess('Skill created.')
        navigate(`/admin/skills/${created.id}/edit`, {
          replace: true,
          state: { flash: 'Skill created.' },
        })
      } else {
        await updateSkill(id as string, payload)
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
      } else setFormError(caught instanceof Error ? caught.message : 'We could not save the skill.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <AdminFullScreenLoader label="Loading skill…" />
  if (loadError)
    return (
      <div className="space-y-5">
        <AdminPageHeading title="Edit skill" description="Manage skill details." />
        <AdminErrorPanel
          title="Skill unavailable"
          message={loadError}
          onRetry={() => void load()}
        />
        <Link
          to="/admin/skills"
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to skills
        </Link>
      </div>
    )

  return (
    <div className="space-y-6">
      <Link
        to="/admin/skills"
        className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        All skills
      </Link>
      <AdminPageHeading
        title={isEdit ? 'Edit skill' : 'New skill'}
        description="Skills appear grouped by category on the public site."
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
      <form
        onSubmit={submit}
        noValidate
        className="max-w-2xl space-y-5 rounded-xl border border-line bg-surface p-5"
      >
        <div>
          <label htmlFor="skill-name" className="block text-sm font-semibold text-ink">
            Name
          </label>
          <input
            id="skill-name"
            type="text"
            value={name}
            onChange={(e) => {
              const value = e.target.value
              setName(value)
              if (!slugTouched) setSlug(generateSlug(value))
            }}
            className={cn(inputClass, errors.name && 'border-destructive')}
          />
          {errors.name ? (
            <p role="alert" className="mt-1 text-xs text-destructive">
              {errors.name}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="skill-slug" className="block text-sm font-semibold text-ink">
            Slug
          </label>
          <input
            id="skill-slug"
            type="text"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true)
              setSlug(e.target.value)
            }}
            className={cn(inputClass, errors.slug && 'border-destructive')}
          />
          {errors.slug ? (
            <p role="alert" className="mt-1 text-xs text-destructive">
              {errors.slug}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="skill-category" className="block text-sm font-semibold text-ink">
            Category
          </label>
          <select
            id="skill-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={cn(inputClass, errors.categoryId && 'border-destructive')}
          >
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.title}
              </option>
            ))}
          </select>
          {errors.categoryId ? (
            <p role="alert" className="mt-1 text-xs text-destructive">
              {errors.categoryId}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="skill-icon" className="block text-sm font-semibold text-ink">
            Icon path or URL
          </label>
          <input
            id="skill-icon"
            type="text"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            placeholder="skills/react-original.svg or /media/…/thumb"
            className={cn(inputClass, errors.icon && 'border-destructive')}
          />
          {errors.icon ? (
            <p role="alert" className="mt-1 text-xs text-destructive">
              {errors.icon}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="skill-order" className="block text-sm font-semibold text-ink">
            Display order
          </label>
          <input
            id="skill-order"
            type="number"
            min={0}
            value={displayOrder}
            onChange={(e) => setDisplayOrder(e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="flex flex-wrap gap-5">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            Featured skill
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            Active on public site
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
        >
          <Save aria-hidden className="size-4" />
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create skill'}
        </button>
      </form>
    </div>
  )
}
