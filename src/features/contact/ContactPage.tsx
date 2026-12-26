import { useState, type FormEvent } from 'react'
import { ArrowUpRight, Download, ExternalLink, Github, Linkedin, Mail, MapPin } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Container } from '@/components/ui/Container'
import { PageHeader } from '@/components/ui/PageHeader'
import { siteConfig } from '@/data/site'
import { usePageMeta } from '@/lib/seo'

const contactLinks: {
  label: string
  value: string
  href: string
  icon: LucideIcon
  external?: boolean
}[] = [
  {
    label: 'Email',
    value: siteConfig.email,
    href: `mailto:${siteConfig.email}`,
    icon: Mail,
  },
  {
    label: 'Alternate email',
    value: siteConfig.alternateEmail,
    href: `mailto:${siteConfig.alternateEmail}`,
    icon: Mail,
  },
  {
    label: 'LinkedIn',
    value: 'in/mohammad-mesgarzadeh-a5422837a',
    href: siteConfig.linkedin,
    icon: Linkedin,
    external: true,
  },
  {
    label: 'GitHub',
    value: 'github.com/mohammad-mesgarzadeh',
    href: siteConfig.github,
    icon: Github,
    external: true,
  },
  {
    label: 'Resume',
    value: 'Download PDF resume',
    href: siteConfig.resume,
    icon: Download,
    external: true,
  },
]

export function ContactPage() {
  usePageMeta({
    title: 'Contact',
    description:
      'Get in touch with Mohammad Mesgarzadeh about frontend development projects, website work, web applications, and e-commerce interfaces.',
    path: '/contact',
  })

  return (
    <>
      <PageHeader
        index="05"
        eyebrow="Contact"
        title={
          <>
            Let&apos;s talk about what you&apos;re{' '}
            <em className="font-light italic text-accent">building.</em>
          </>
        }
        description="Whether you have a clear brief or just an idea, share a little about the project and we can start the conversation."
      />

      <section className="border-b border-line py-16 sm:py-24">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-5">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                Direct contact
              </p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink">
                Prefer to reach out directly?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-soft">
                Email is the most direct way to get in touch. You can also find me on GitHub and
                LinkedIn.
              </p>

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
                      {external ? <span className="sr-only">(opens in a new tab)</span> : null}
                    </a>
                  </li>
                ))}
              </ul>

              <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted">
                <MapPin aria-hidden className="size-4" />
                Based in {siteConfig.location}
              </p>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}

type ProjectType = '' | 'website' | 'web-app' | 'ecommerce' | 'other'

const projectTypeOptions: { value: ProjectType; label: string }[] = [
  { value: '', label: 'General inquiry' },
  { value: 'website', label: 'Website' },
  { value: 'web-app', label: 'Web application / dashboard' },
  { value: 'ecommerce', label: 'E-commerce interface' },
  { value: 'other', label: 'Something else' },
]

type FieldName = 'name' | 'email' | 'projectType' | 'message'

interface InquiryForm {
  name: string
  email: string
  projectType: ProjectType
  message: string
}

type FormErrors = Partial<Record<FieldName, string>>

const initialForm: InquiryForm = {
  name: '',
  email: '',
  projectType: '',
  message: '',
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateForm(values: InquiryForm): FormErrors {
  const errors: FormErrors = {}
  if (values.name.trim().length < 2) {
    errors.name = 'Please enter your name.'
  }
  if (!emailPattern.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.'
  }
  if (values.message.trim().length < 10) {
    errors.message = 'Please add a little more detail about the project (at least 10 characters).'
  }
  return errors
}

const fieldBaseClasses =
  'w-full rounded-[var(--radius)] border border-line bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

const fieldErrorClasses =
  'border-destructive focus:border-destructive focus-visible:outline-destructive'

function ContactForm() {
  const [form, setForm] = useState<InquiryForm>(initialForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [status, setStatus] = useState<string | null>(null)

  function updateField<K extends FieldName>(field: K, value: InquiryForm[K]) {
    setForm((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => {
      if (!(field in previous)) {
        return previous
      }
      const next = { ...previous }
      delete next[field]
      return next
    })
    if (status) {
      setStatus(null)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateForm(form)
    setErrors(nextErrors)

    const firstError = (['name', 'email', 'message'] as const).find((field) => nextErrors[field])
    if (firstError) {
      setStatus(null)
      document.getElementById(firstError)?.focus()
      return
    }

    const typeLabel =
      projectTypeOptions.find((option) => option.value === form.projectType)?.label ??
      'General inquiry'
    const subject = `Project inquiry — ${typeLabel} — ${form.name.trim()}`
    const body = [
      'Hi Mohammad,',
      '',
      form.message.trim(),
      '',
      `— ${form.name.trim()}`,
      form.email.trim(),
    ].join('\n')
    const mailto = `mailto:${siteConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

    window.location.href = mailto
    setStatus(
      `Your email app should open with the message prepared. If nothing happens, email me directly at ${siteConfig.email}.`,
    )
  }

  return (
    <div className="border border-line bg-surface p-6 sm:p-8">
      <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
        Project inquiry
      </p>
      <h2 className="mt-4 font-display text-2xl font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-3xl">
        Compose a message
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        Fill in the fields below and your email app will open with the message ready to send.
        Nothing is stored or sent from this page.
      </p>

      <form noValidate onSubmit={handleSubmit} className="mt-7 space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="mb-2 block text-sm font-semibold text-ink">
              Your name <span className="text-accent">*</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
              className={`${fieldBaseClasses} ${errors.name ? fieldErrorClasses : ''}`}
            />
            {errors.name ? (
              <p id="name-error" className="mt-2 text-xs font-medium text-destructive">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold text-ink">
              Email <span className="text-accent">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={`${fieldBaseClasses} ${errors.email ? fieldErrorClasses : ''}`}
            />
            {errors.email ? (
              <p id="email-error" className="mt-2 text-xs font-medium text-destructive">
                {errors.email}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor="projectType" className="mb-2 block text-sm font-semibold text-ink">
            Project type
          </label>
          <select
            id="projectType"
            name="projectType"
            value={form.projectType}
            onChange={(event) => updateField('projectType', event.target.value as ProjectType)}
            className={fieldBaseClasses}
          >
            {projectTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="message" className="mb-2 block text-sm font-semibold text-ink">
            Project details <span className="text-accent">*</span>
          </label>
          <textarea
            id="message"
            name="message"
            rows={5}
            required
            value={form.message}
            onChange={(event) => updateField('message', event.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'message-error' : undefined}
            placeholder="What are you building, and what would you like help with?"
            className={`${fieldBaseClasses} resize-y ${errors.message ? fieldErrorClasses : ''}`}
          />
          {errors.message ? (
            <p id="message-error" className="mt-2 text-xs font-medium text-destructive">
              {errors.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius)] border border-ink bg-ink px-6 text-[0.9375rem] font-semibold leading-none text-paper transition-colors hover:border-accent hover:bg-accent hover:text-accent-ink"
          >
            <ExternalLink aria-hidden className="size-4" strokeWidth={2} />
            Open email draft
          </button>
          <p className="text-xs leading-relaxed text-muted">
            Or email directly:{' '}
            <a
              href={`mailto:${siteConfig.email}`}
              className="font-semibold text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
            >
              {siteConfig.email}
            </a>
          </p>
        </div>

        <p role="status" aria-live="polite" className="min-h-5 text-sm leading-relaxed text-accent">
          {status}
        </p>
      </form>
    </div>
  )
}
