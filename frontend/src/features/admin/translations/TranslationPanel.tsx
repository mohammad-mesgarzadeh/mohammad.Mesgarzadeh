import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Languages, Save, Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AdminApiError } from '@/features/admin/api/client'
import { PRIMARY_BUTTON } from '@/features/admin/ui/AdminStates'
import { cn } from '@/lib/cn'
import { EMPTY_DOCUMENT } from '@/features/admin/blog/components/editorUtils'

const ArticleEditor = lazy(() =>
  import('@/features/admin/blog/components/ArticleEditor').then((module) => ({
    default: module.ArticleEditor,
  })),
)
import type { BlogContent } from '@/features/blog/types'
import {
  getAdminTranslation,
  saveAdminTranslation,
  type TranslationEntityType,
} from './translationService'

interface FieldDefinition {
  key: string
  labelKey: string
  kind?: 'text' | 'textarea' | 'list' | 'editor'
}

const FIELD_SETS: Record<TranslationEntityType, FieldDefinition[]> = {
  post: [
    { key: 'title', labelKey: 'title' },
    { key: 'excerpt', labelKey: 'excerpt', kind: 'textarea' },
    { key: 'content', labelKey: 'content', kind: 'editor' },
    { key: 'metaTitle', labelKey: 'metaTitle' },
    { key: 'metaDescription', labelKey: 'metaDescription', kind: 'textarea' },
  ],
  project: [
    { key: 'title', labelKey: 'title' },
    { key: 'description', labelKey: 'description', kind: 'textarea' },
    { key: 'longDescription', labelKey: 'body', kind: 'textarea' },
    { key: 'features', labelKey: 'features', kind: 'list' },
    { key: 'imageAlt', labelKey: 'imageAlt' },
    { key: 'metaTitle', labelKey: 'metaTitle' },
    { key: 'metaDescription', labelKey: 'metaDescription', kind: 'textarea' },
  ],
  service: [
    { key: 'title', labelKey: 'title' },
    { key: 'summary', labelKey: 'summary', kind: 'textarea' },
    { key: 'detailedDescription', labelKey: 'body', kind: 'textarea' },
    { key: 'deliverables', labelKey: 'deliverables', kind: 'list' },
  ],
  skill_category: [
    { key: 'title', labelKey: 'title' },
    { key: 'description', labelKey: 'description', kind: 'textarea' },
  ],
  experience: [
    { key: 'positionTitle', labelKey: 'positionTitle' },
    { key: 'organization', labelKey: 'organization' },
    { key: 'employmentType', labelKey: 'label' },
    { key: 'location', labelKey: 'location' },
    { key: 'description', labelKey: 'description', kind: 'textarea' },
  ],
  project_category: [
    { key: 'label', labelKey: 'label' },
    { key: 'shortLabel', labelKey: 'shortLabel' },
  ],
  category: [
    { key: 'name', labelKey: 'name' },
    { key: 'description', labelKey: 'description', kind: 'textarea' },
  ],
  tag: [{ key: 'name', labelKey: 'name' }],
  media: [
    { key: 'altText', labelKey: 'imageAlt' },
    { key: 'caption', labelKey: 'description', kind: 'textarea' },
  ],
  profile: [
    { key: 'professionalTitle', labelKey: 'professionalTitle' },
    { key: 'shortBio', labelKey: 'shortBio', kind: 'textarea' },
    { key: 'biography', labelKey: 'biography', kind: 'textarea' },
    { key: 'location', labelKey: 'location' },
  ],
  settings: [
    { key: 'websiteDescription', labelKey: 'websiteDescription', kind: 'textarea' },
    { key: 'footerDescription', labelKey: 'footerDescription', kind: 'textarea' },
    { key: 'defaultTitle', labelKey: 'defaultTitle' },
    { key: 'defaultDescription', labelKey: 'defaultDescription', kind: 'textarea' },
    { key: 'ogSiteName', labelKey: 'ogSiteName' },
  ],
}

const FIELD_LABEL_EXTRA: Record<string, string> = {
  features: 'ویژگی‌ها',
  deliverables: 'تحویل‌دادنی‌ها',
  ogSiteName: 'نام سایت Open Graph',
}

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'
const textareaClass =
  'mt-1 w-full rounded-[var(--radius)] border border-line bg-paper px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-muted focus:border-ink focus:outline-none'

export function TranslationPanel({
  entityType,
  entityId,
  fields,
  title,
}: {
  entityType: TranslationEntityType
  entityId: string | number | null
  fields?: FieldDefinition[]
  title?: string
}) {
  const { t, i18n } = useTranslation('admin')
  const definitions = useMemo(() => fields ?? FIELD_SETS[entityType], [fields, entityType])
  const [tab, setTab] = useState<'en' | 'fa'>('en')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<'missing' | 'draft' | 'published'>('missing')
  const [allowSlug, setAllowSlug] = useState(false)
  const [slug, setSlug] = useState('')
  const [values, setValues] = useState<Record<string, unknown>>({})
  const [savedSnapshot, setSavedSnapshot] = useState('')
  const [saving, setSaving] = useState<'draft' | 'published' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const snapshot = useMemo(() => JSON.stringify({ slug, values }), [slug, values])
  const dirty = snapshot !== savedSnapshot

  const load = useCallback(async () => {
    if (entityId === null || entityId === '') {
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await getAdminTranslation(entityType, entityId)
      setStatus(data.status)
      setAllowSlug(data.allowSlug)
      setSlug(data.translation?.slug ?? '')
      const initial: Record<string, unknown> = {}
      for (const def of definitions) {
        const existing = data.translation?.fields?.[def.key]
        initial[def.key] =
          existing ?? (def.kind === 'editor' ? EMPTY_DOCUMENT : def.kind === 'list' ? [] : '')
      }
      setValues(initial)
      setSavedSnapshot(JSON.stringify({ slug: data.translation?.slug ?? '', values: initial }))
      setStatus(data.status)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('common.somethingWentWrong'))
    } finally {
      setLoading(false)
    }
  }, [definitions, entityId, entityType, t])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!dirty) {
      return
    }
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const update = (key: string, value: unknown) => {
    setValues((current) => ({ ...current, [key]: value }))
    setMessage(null)
    setError(null)
    setFieldErrors((current) => {
      if (!(key in current)) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  const save = async (nextStatus: 'draft' | 'published') => {
    if (entityId === null || entityId === '') {
      return
    }
    setSaving(nextStatus)
    setMessage(null)
    setError(null)
    setFieldErrors({})
    try {
      const payloadFields: Record<string, unknown> = {}
      for (const def of definitions) {
        const value = values[def.key]
        if (def.kind === 'list') {
          payloadFields[def.key] = Array.isArray(value)
            ? value
            : String(value ?? '')
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean)
        } else if (def.kind === 'editor') {
          payloadFields[def.key] = (value as BlogContent) ?? EMPTY_DOCUMENT
        } else if (typeof value === 'string' && value.trim() !== '') {
          payloadFields[def.key] = value.trim()
        }
      }
      const result = await saveAdminTranslation(entityType, entityId, {
        locale: 'fa',
        status: nextStatus,
        slug: allowSlug ? slug.trim() : undefined,
        fields: payloadFields,
      })
      setStatus(result.status)
      const saved = result.translation
      const nextValues: Record<string, unknown> = {}
      for (const def of definitions) {
        const existing = saved?.fields?.[def.key]
        nextValues[def.key] =
          existing ?? (def.kind === 'editor' ? EMPTY_DOCUMENT : def.kind === 'list' ? [] : '')
      }
      setValues(nextValues)
      setSlug(saved?.slug ?? '')
      setSavedSnapshot(JSON.stringify({ slug: saved?.slug ?? '', values: nextValues }))
      setMessage(
        nextStatus === 'published' ? t('translations.published') : t('translations.draftSaved'),
      )
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setFieldErrors(caught.fields)
        setError(caught.message)
      } else {
        setError(caught instanceof Error ? caught.message : t('common.somethingWentWrong'))
      }
    } finally {
      setSaving(null)
    }
  }

  if (entityId === null || entityId === '') {
    return (
      <section className="rounded-xl border border-dashed border-line bg-surface p-5">
        <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
          <Languages aria-hidden className="size-4" />
          {title ?? t('translations.title')}
        </div>
        <p className="mt-2 text-sm text-ink-soft">{t('editor.saveFirst')}</p>
      </section>
    )
  }

  const statusLabel =
    status === 'published'
      ? t('translations.statusPublished')
      : status === 'draft'
        ? t('translations.statusDraft')
        : t('translations.statusMissing')

  return (
    <section
      className="rounded-xl border border-line bg-surface p-5 sm:p-6"
      aria-label={t('translations.title')}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
          <Languages aria-hidden className="size-4" />
          {title ?? t('translations.title')}
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]',
            status === 'published'
              ? 'border-forest bg-forest text-forest-ink'
              : status === 'draft'
                ? 'border-gold bg-paper-deep text-ink'
                : 'border-line bg-paper text-muted',
          )}
        >
          {status === 'published' ? <CheckCircle2 aria-hidden className="size-3" /> : null}
          {statusLabel}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'en'}
          onClick={() => setTab('en')}
          className={cn(
            'rounded-[var(--radius)] border px-3 py-1.5 text-sm font-semibold transition-colors',
            tab === 'en'
              ? 'border-ink bg-ink text-paper'
              : 'border-line text-ink-soft hover:border-ink',
          )}
        >
          {t('translations.english')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'fa'}
          onClick={() => setTab('fa')}
          className={cn(
            'rounded-[var(--radius)] border px-3 py-1.5 text-sm font-semibold transition-colors',
            tab === 'fa'
              ? 'border-ink bg-ink text-paper'
              : 'border-line text-ink-soft hover:border-ink',
          )}
        >
          {t('translations.persian')}
        </button>
        {dirty ? (
          <span className="ms-auto text-xs font-medium text-accent" role="status">
            {t('translations.unsavedWarning')}
          </span>
        ) : null}
      </div>

      {tab === 'en' ? (
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t('editor.englishTab')}</p>
      ) : loading ? (
        <p className="mt-4 text-sm text-muted">{t('common.loading')}</p>
      ) : (
        <div className="mt-4 space-y-4">
          <p className="text-xs leading-relaxed text-muted">
            {status === 'published'
              ? t('translations.publishedHint')
              : status === 'draft'
                ? t('translations.draftHint')
                : t('translations.missingHint')}
          </p>
          {allowSlug ? (
            <div>
              <label
                className="text-sm font-semibold text-ink"
                htmlFor={`translation-slug-${entityType}`}
              >
                {t('translations.slug')}
              </label>
              <input
                id={`translation-slug-${entityType}`}
                dir="ltr"
                className={inputClass}
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder="فارسی-نامک"
              />
              <p className="mt-1 text-xs text-muted">{t('translations.slugHint')}</p>
              {fieldErrors.slug ? (
                <p className="mt-1 text-xs font-medium text-destructive">{fieldErrors.slug}</p>
              ) : null}
            </div>
          ) : null}
          {definitions.map((def) => {
            const label =
              i18n.language === 'fa'
                ? t(`translations.fields.${def.labelKey}`, {
                    defaultValue: FIELD_LABEL_EXTRA[def.key] ?? def.key,
                  })
                : t(`translations.fields.${def.labelKey}`)
            const value = values[def.key]
            const error = fieldErrors[def.key]
            if (def.kind === 'editor') {
              return (
                <div key={def.key}>
                  <p className="mb-2 text-sm font-semibold text-ink">{label}</p>
                  <div className="overflow-hidden rounded-[var(--radius)] border border-line">
                    <Suspense
                      fallback={
                        <div className="space-y-3 p-4" role="status" aria-live="polite">
                          <span className="sr-only">{t('common:loading')}</span>
                          <div className="h-8 w-full animate-pulse border border-line bg-paper-deep" />
                          <div className="h-24 w-full animate-pulse border border-line bg-paper-deep" />
                        </div>
                      }
                    >
                      <ArticleEditor
                        content={(value as BlogContent) ?? EMPTY_DOCUMENT}
                        onChange={(content) => update(def.key, content)}
                      />
                    </Suspense>
                  </div>
                  {error ? (
                    <p className="mt-1 text-xs font-medium text-destructive">{error}</p>
                  ) : null}
                </div>
              )
            }
            if (def.kind === 'list') {
              const listValue = Array.isArray(value) ? value.join('\n') : String(value ?? '')
              return (
                <div key={def.key}>
                  <label
                    className="text-sm font-semibold text-ink"
                    htmlFor={`translation-${def.key}`}
                  >
                    {label}
                  </label>
                  <textarea
                    id={`translation-${def.key}`}
                    dir="rtl"
                    rows={4}
                    className={textareaClass}
                    value={listValue}
                    onChange={(event) => update(def.key, event.target.value.split('\n'))}
                    placeholder="هر مورد در یک خط"
                  />
                  {error ? (
                    <p className="mt-1 text-xs font-medium text-destructive">{error}</p>
                  ) : null}
                </div>
              )
            }
            if (def.kind === 'textarea') {
              return (
                <div key={def.key}>
                  <label
                    className="text-sm font-semibold text-ink"
                    htmlFor={`translation-${def.key}`}
                  >
                    {label}
                  </label>
                  <textarea
                    id={`translation-${def.key}`}
                    dir="rtl"
                    rows={4}
                    className={textareaClass}
                    value={typeof value === 'string' ? value : ''}
                    onChange={(event) => update(def.key, event.target.value)}
                  />
                  {error ? (
                    <p className="mt-1 text-xs font-medium text-destructive">{error}</p>
                  ) : null}
                </div>
              )
            }
            return (
              <div key={def.key}>
                <label
                  className="text-sm font-semibold text-ink"
                  htmlFor={`translation-${def.key}`}
                >
                  {label}
                </label>
                <input
                  id={`translation-${def.key}`}
                  dir={def.key === 'slug' ? 'ltr' : 'rtl'}
                  className={inputClass}
                  value={typeof value === 'string' ? value : ''}
                  onChange={(event) => update(def.key, event.target.value)}
                />
                {error ? (
                  <p className="mt-1 text-xs font-medium text-destructive">{error}</p>
                ) : null}
              </div>
            )
          })}

          {error ? (
            <p
              role="alert"
              className="rounded-[var(--radius)] border border-destructive/30 bg-accent-soft px-3 py-2 text-sm text-ink"
            >
              {error}
            </p>
          ) : null}
          {message ? (
            <p
              role="status"
              className="rounded-[var(--radius)] border border-forest/30 bg-forest/10 px-3 py-2 text-sm text-ink"
            >
              {message}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => void save('draft')}
              disabled={saving !== null}
              className="inline-flex items-center gap-2 rounded-[var(--radius)] border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60"
            >
              <Save aria-hidden className="size-4" />
              {saving === 'draft' ? t('common.saving') : t('translations.saveTranslation')}
            </button>
            <button
              type="button"
              onClick={() => void save('published')}
              disabled={saving !== null}
              className={cn(PRIMARY_BUTTON, 'min-h-10')}
            >
              <Send aria-hidden className="size-4" />
              {saving === 'published' ? t('common.saving') : t('translations.publishing')}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
