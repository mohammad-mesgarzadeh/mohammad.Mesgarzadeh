import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowUpRight,
  Download,
  ExternalLink,
  Github,
  Linkedin,
  LoaderCircle,
  Mail,
  MapPin,
  Send,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Container } from '@/components/ui/Container'
import { PageHeader } from '@/components/ui/PageHeader'
import { services as fallbackServices } from '@/data/services'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import type { Service } from '@/types/content'
import {
  ContactApiError,
  getContactMode,
  submitContactInquiry,
  type ContactMode,
} from '@/lib/contactApi'
import { usePageMeta } from '@/lib/seo'
import { useLocale } from '@/i18n/LocaleProvider'
import {
  buildContactPayload,
  buildMailtoUrl,
  contactFieldOrder,
  contactLimits,
  createEmptyContactForm,
  toContactFormErrors,
  validateContactForm,
  type ContactEditableField,
  type ContactFormErrors,
  type ContactFormValues,
} from './contactValidation'

const socialIcons: Record<string, LucideIcon> = {
  github: Github,
  linkedin: Linkedin,
  email: Mail,
}

export function ContactPage() {
  const { services, loading, error, reload, provided, profile, identity, socialLinks } =
    usePortfolioContent()
  const { t } = useTranslation(['contact', 'common'])
  const { to } = useLocale()
  const serviceList = provided ? services : fallbackServices
  const isLoadingServices = provided && loading
  const serviceError = provided ? error : null
  const contactEmail = identity.publicContactEmail ?? profile.publicEmail
  const contactLinks: {
    label: string
    value: string
    href: string
    icon: LucideIcon
    external?: boolean
  }[] = []
  if (contactEmail) {
    contactLinks.push({
      label: t('email'),
      value: contactEmail,
      href: `mailto:${contactEmail}`,
      icon: Mail,
    })
  }
  for (const link of socialLinks) {
    if (link.platform === 'email') continue
    const Icon = socialIcons[link.platform] ?? ExternalLink
    contactLinks.push({
      label: link.label,
      value: link.url.replace(/^https?:\/\//, ''),
      href: link.url,
      icon: Icon,
      external: link.url.startsWith('http'),
    })
  }
  if (profile.resumeUrl) {
    contactLinks.push({
      label: t('common:resume'),
      value: t('common:downloadResume'),
      href: profile.resumeUrl,
      icon: Download,
      external: true,
    })
  }

  usePageMeta({
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: to('/contact'),
  })

  return (
    <>
      <PageHeader
        index="05"
        eyebrow={t('eyebrow')}
        title={
          <>
            {t('titleBefore')}{' '}
            <em className="font-light italic text-accent">{t('titleEmphasis')}</em>{' '}
            {t('titleAfter')}
          </>
        }
        description={t('description')}
      />

      <section className="border-b border-line py-16 sm:py-24">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-5">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                {t('directContact')}
              </p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink">
                {t('directTitle')}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-soft">{t('directDesc')}</p>

              <ul className="mt-8 divide-y divide-line border-y border-line">
                {contactLinks.map(({ label, value, href, icon: Icon, external }) => (
                  <li key={label}>
                    <a
                      href={href}
                      {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
                      className="group flex items-start gap-4 py-4 transition-colors"
                    >
                      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center border border-line bg-surface text-ink transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-paper">
                        <Icon aria-hidden className="size-4" strokeWidth={1.9} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                          {label}
                        </span>
                        <span className="mt-1 block wrap-anywhere text-sm font-semibold text-ink transition-colors group-hover:text-accent">
                          {value}
                        </span>
                      </span>
                      {external ? (
                        <ArrowUpRight
                          aria-hidden
                          className="mt-1 size-4 shrink-0 text-muted transition-colors group-hover:text-accent"
                          strokeWidth={2}
                        />
                      ) : null}
                      {external ? (
                        <span className="sr-only">({t('common:opensInNewTab')})</span>
                      ) : null}
                    </a>
                  </li>
                ))}
              </ul>

              <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted">
                <MapPin aria-hidden className="size-4" />
                {t('common:basedIn', { location: profile.location || '—' })}
              </p>
            </div>

            <div className="min-w-0 lg:col-span-7">
              {isLoadingServices ? (
                <div aria-busy="true" className="border border-line bg-surface p-6 sm:p-8">
                  <span className="sr-only">{t('loadingForm')}</span>
                  <div className="h-4 w-32 animate-pulse rounded bg-paper-deep" />
                  <div className="mt-4 h-8 w-2/3 animate-pulse rounded bg-paper-deep" />
                  <div className="mt-8 space-y-4">
                    <div className="h-11 animate-pulse rounded bg-paper-deep" />
                    <div className="h-11 animate-pulse rounded bg-paper-deep" />
                    <div className="h-28 animate-pulse rounded bg-paper-deep" />
                  </div>
                </div>
              ) : serviceError ? (
                <div role="alert" className="border border-line bg-surface p-6 sm:p-8">
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
                    {t('formUnavailable')}
                  </p>
                  <h2 className="mt-3 font-display text-2xl font-semibold text-ink">
                    {t('serviceListError')}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{serviceError}</p>
                  <button
                    type="button"
                    onClick={reload}
                    className="mt-5 inline-flex items-center rounded-[var(--radius)] border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink"
                  >
                    {t('common:tryAgain')}
                  </button>
                </div>
              ) : serviceList.length === 0 ? (
                <div role="alert" className="border border-line bg-surface p-6 sm:p-8">
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
                    {t('formUnavailable')}
                  </p>
                  <h2 className="mt-3 font-display text-2xl font-semibold text-ink">
                    {t('noActiveServices')}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {t('noServicesDesc', { email: contactEmail ?? t('contactEmailFallback') })}
                  </p>
                </div>
              ) : (
                <ContactForm serviceList={serviceList} contactEmail={contactEmail} />
              )}
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}

const fieldBaseClasses =
  'w-full rounded-[var(--radius)] border border-line bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-70'

const fieldErrorClasses =
  'border-destructive focus:border-destructive focus-visible:outline-destructive'

type Feedback =
  | { kind: 'success'; message: string }
  | { kind: 'info'; message: string }
  | { kind: 'error'; message: string }

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="mt-2 text-xs font-medium text-destructive">
      {message}
    </p>
  ) : null
}

function focusFirstError(errors: ContactFormErrors) {
  const firstError = contactFieldOrder.find((field) => errors[field])
  if (firstError) {
    document.getElementById(firstError)?.focus()
  }
}

function ContactForm({
  serviceList,
  contactEmail,
}: {
  serviceList: Service[]
  contactEmail: string | null
}) {
  const { t } = useTranslation(['contact', 'common'])
  const contactServiceOptions = serviceList.map((service) => ({
    value: service.id,
    label: service.title,
  }))
  const allowedServices = serviceList.map((service) => service.id)
  const contactMode: ContactMode = getContactMode()
  const [form, setForm] = useState<ContactFormValues>(createEmptyContactForm)
  const [errors, setErrors] = useState<ContactFormErrors>({})
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const inFlightRef = useRef(false)

  function updateField<K extends keyof ContactFormValues>(field: K, value: ContactFormValues[K]) {
    setForm((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => {
      if (!(field in previous) && !('_form' in previous)) {
        return previous
      }
      const next = { ...previous }
      delete next[field as ContactEditableField]
      if (field !== 'website') {
        delete next._form
      }
      return next
    })
    if (feedback) {
      setFeedback(null)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlightRef.current) {
      return
    }

    const nextErrors = validateContactForm(form, allowedServices)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setFeedback(null)
      focusFirstError(nextErrors)
      return
    }

    if (contactMode === 'mailto') {
      const mailto = buildMailtoUrl(form, serviceList, contactEmail ?? '')
      const link = document.createElement('a')
      link.href = mailto
      link.rel = 'noopener'
      link.click()
      setFeedback({
        kind: 'info',
        message: t('mailtoNotice', {
          emailSuffix: contactEmail ? t('mailtoEmailSuffix', { email: contactEmail }) : '',
        }),
      })
      return
    }

    inFlightRef.current = true
    setIsSubmitting(true)
    setFeedback(null)

    try {
      const result = await submitContactInquiry(buildContactPayload(form))
      setForm(createEmptyContactForm())
      setErrors({})
      setFeedback({
        kind: 'success',
        message: result.message ?? t('success'),
      })
    } catch (error) {
      if (error instanceof ContactApiError) {
        const fieldErrors = toContactFormErrors(error.fields)
        if (Object.keys(fieldErrors).length > 0) {
          setErrors(fieldErrors)
          focusFirstError(fieldErrors)
        }
        setFeedback({ kind: 'error', message: fieldErrors._form ?? error.message })
      } else {
        setFeedback({
          kind: 'error',
          message: t('sendError'),
        })
      }
    } finally {
      inFlightRef.current = false
      setIsSubmitting(false)
    }
  }

  const isApiMode = contactMode === 'api'
  const submitDisabled = isApiMode && isSubmitting

  return (
    <div className="tick-frame relative border border-ink/40 bg-surface p-6 shadow-[0_20px_50px_-42px_rgb(0_0_0/0.45)] sm:p-8">
      <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
        {t('formEyebrow')}
      </p>
      <h2 className="mt-4 font-display text-2xl font-semibold leading-[1.02] tracking-[-0.03em] text-ink sm:text-4xl">
        {t('formTitle')}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        {isApiMode ? t('formIntroApi') : t('formIntroMailto')}
      </p>

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={isSubmitting || undefined}
        className="mt-7 space-y-5"
      >
        <div aria-hidden="true" className="sr-only">
          <label htmlFor="website">{t('websiteHoneypot')}</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={(event) => updateField('website', event.target.value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="mb-2 block text-sm font-semibold text-ink">
              {t('name')} <span className="text-accent">*</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={contactLimits.nameMax}
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
              className={`${fieldBaseClasses} ${errors.name ? fieldErrorClasses : ''}`}
            />
            <FieldError id="name-error" message={errors.name} />
          </div>

          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold text-ink">
              {t('email')} <span className="text-accent">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={`${fieldBaseClasses} ${errors.email ? fieldErrorClasses : ''}`}
            />
            <FieldError id="email-error" message={errors.email} />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="service" className="mb-2 block text-sm font-semibold text-ink">
              {t('service')} <span className="text-accent">*</span>
            </label>
            <select
              id="service"
              name="service"
              required
              value={form.service}
              onChange={(event) => updateField('service', event.target.value)}
              aria-invalid={Boolean(errors.service)}
              aria-describedby={errors.service ? 'service-error' : undefined}
              className={`${fieldBaseClasses} ${errors.service ? fieldErrorClasses : ''}`}
            >
              <option value="">{t('selectService')}</option>
              {contactServiceOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FieldError id="service-error" message={errors.service} />
          </div>

          <div>
            <label htmlFor="budget" className="mb-2 block text-sm font-semibold text-ink">
              {t('budget')}
            </label>
            <input
              id="budget"
              name="budget"
              type="text"
              autoComplete="off"
              maxLength={contactLimits.budgetMax}
              value={form.budget}
              onChange={(event) => updateField('budget', event.target.value)}
              aria-invalid={Boolean(errors.budget)}
              aria-describedby={errors.budget ? 'budget-error' : undefined}
              placeholder={t('optional')}
              className={`${fieldBaseClasses} ${errors.budget ? fieldErrorClasses : ''}`}
            />
            <FieldError id="budget-error" message={errors.budget} />
          </div>
        </div>

        <div>
          <label htmlFor="subject" className="mb-2 block text-sm font-semibold text-ink">
            {t('subject')} <span className="text-accent">*</span>
          </label>
          <input
            id="subject"
            name="subject"
            type="text"
            autoComplete="off"
            required
            maxLength={contactLimits.subjectMax}
            value={form.subject}
            onChange={(event) => updateField('subject', event.target.value)}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? 'subject-error' : undefined}
            placeholder={t('subjectPlaceholder')}
            className={`${fieldBaseClasses} ${errors.subject ? fieldErrorClasses : ''}`}
          />
          <FieldError id="subject-error" message={errors.subject} />
        </div>

        <div>
          <label htmlFor="message" className="mb-2 block text-sm font-semibold text-ink">
            {t('projectDetails')} <span className="text-accent">*</span>
          </label>
          <textarea
            id="message"
            name="message"
            rows={5}
            required
            maxLength={contactLimits.messageMax}
            value={form.message}
            onChange={(event) => updateField('message', event.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'message-error' : undefined}
            placeholder={t('messagePlaceholder')}
            className={`${fieldBaseClasses} resize-y ${errors.message ? fieldErrorClasses : ''}`}
          />
          <FieldError id="message-error" message={errors.message} />
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            disabled={submitDisabled}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius)] border border-ink bg-ink px-6 text-[0.9375rem] font-semibold leading-none text-paper transition-colors hover:border-accent hover:bg-accent hover:text-accent-ink disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isApiMode ? (
              isSubmitting ? (
                <>
                  <LoaderCircle aria-hidden className="size-4 animate-spin" strokeWidth={2} />
                  {t('sending')}
                </>
              ) : (
                <>
                  <Send aria-hidden className="size-4" strokeWidth={2} />
                  {t('sendInquiry')}
                </>
              )
            ) : (
              <>
                <ExternalLink aria-hidden className="size-4" strokeWidth={2} />
                {t('openEmailDraft')}
              </>
            )}
          </button>
          {contactEmail ? (
            <p className="text-xs leading-relaxed text-muted">
              {t('orEmailDirectly')}{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="font-semibold text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
              >
                {contactEmail}
              </a>
            </p>
          ) : null}
        </div>

        <p role="status" aria-live="polite" className="min-h-5 text-sm leading-relaxed text-accent">
          {feedback?.kind === 'success' || feedback?.kind === 'info' ? feedback.message : null}
        </p>
        {feedback?.kind === 'error' ? (
          <p role="alert" className="text-sm leading-relaxed text-destructive">
            {feedback.message}
          </p>
        ) : null}
      </form>
    </div>
  )
}
