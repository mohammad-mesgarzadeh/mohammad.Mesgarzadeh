import '@/features/admin/adminI18n'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { ArrowLeft, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react'
import { BrandMark } from '@/components/ui/BrandMark'
import { AdminApiError } from '@/features/admin/api/client'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { useAdminAuth } from '../hooks/useAdminAuth'
import {
  AdminBootstrapError,
  AdminFullScreenLoader,
  PRIMARY_BUTTON,
  AdminUnavailablePanel,
} from '@/features/admin/ui/AdminStates'

export function AdminLoginPage() {
  const { t } = useTranslation(['admin', 'validation'])
  usePageMeta({
    title: t('login.metaTitle'),
    description: t('login.metaDescription'),
    path: '/admin/login',
    noindex: true,
    hasTranslation: false,
  })

  const navigate = useNavigate()
  const {
    status,
    login,
    sessionExpired,
    clearSessionExpired,
    error: bootstrapError,
    retryBootstrap,
  } = useAdminAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  if (status === 'unavailable') {
    return <AdminUnavailablePanel />
  }
  if (status === 'loading') {
    return <AdminFullScreenLoader label={t('states.checkingSession')} />
  }
  if (status === 'authenticated') {
    return <Navigate to="/admin/dashboard" replace />
  }
  if (status === 'error') {
    return <AdminBootstrapError message={bootstrapError} onRetry={() => void retryBootstrap()} />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setFieldErrors({})
    clearSessionExpired()

    const trimmedEmail = email.trim()
    if (trimmedEmail === '') {
      setFieldErrors({ email: t('login.emailRequired') })
      return
    }
    if (password === '') {
      setFieldErrors({ password: t('login.passwordRequired') })
      return
    }

    setSubmitting(true)
    try {
      await login(trimmedEmail, password)
      navigate('/admin/dashboard', { replace: true })
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setFieldErrors(caught.fields)
        if (caught.status === 429) {
          const retryAfter = caught.retryAfter
          setError(
            retryAfter !== null
              ? t('validation:adminTooManyAttempts', {
                  seconds: retryAfter,
                  defaultValue: `Too many sign-in attempts. Please try again in ${retryAfter} seconds.`,
                })
              : caught.message,
          )
        } else {
          setError(caught.message)
        }
      } else {
        setError(
          t('validation:adminSignInFailed', {
            defaultValue: 'We could not sign you in right now. Please try again.',
          }),
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-shell grid min-h-screen bg-paper text-ink lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-deep px-12 py-12 text-deep-ink lg:flex">
        <div aria-hidden className="blueprint-grid pointer-events-none absolute inset-0" />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 top-24 size-64 rounded-full bg-accent-bright/20 blur-3xl"
        />
        <div className="relative flex items-center gap-3">
          <BrandMark inverted className="size-10" />
          <div className="leading-none">
            <p className="font-display text-base font-semibold tracking-[-0.01em]">
              {t('brandName')}
            </p>
            <p className="mt-1.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-cream/50">
              {t('administration')}
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-bright">
            {t('login.privateWorkspace')}
          </p>
          <h1 className="mt-5 font-display text-[clamp(2.8rem,5vw,4.6rem)] font-semibold leading-[0.9] tracking-[-0.045em]">
            {t('login.heroTitle')}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-cream/65">{t('login.heroBody')}</p>
        </div>

        <div className="tick-frame relative border border-cream/15 bg-cream/[0.03] px-4 py-4 backdrop-blur-sm">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-cream/55">
            <li className="flex items-center gap-2">
              <span aria-hidden className="text-gold">
                01
              </span>
              {t('login.sessionProtected')}
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden className="text-gold">
                02
              </span>
              {t('login.csrfHardened')}
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden className="text-gold">
                03
              </span>
              {t('login.mysqlBacked')}
            </li>
          </ul>
        </div>
      </section>

      <section className="relative flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="absolute end-4 top-4 flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-4 flip-rtl" />
            {t('login.backToWebsite')}
          </Link>

          <div className="mt-8 flex items-center gap-3 lg:hidden">
            <BrandMark className="size-9" />
            <span className="font-display text-base font-semibold text-ink">
              {t('administration')}
            </span>
          </div>

          <h2 className="mt-7 font-display text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl lg:mt-0">
            {t('login.signIn')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t('login.subtitle')}</p>

          {sessionExpired ? (
            <div
              role="status"
              className="mt-6 rounded-[var(--radius)] border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-ink"
            >
              {t('login.sessionExpired')}
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mt-6 rounded-[var(--radius)] border border-destructive/30 bg-accent-soft px-4 py-3 text-sm text-ink"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label htmlFor="admin-email" className="text-sm font-semibold text-ink">
                {t('login.email')}
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
                className={cn(
                  'mt-2 h-11 w-full rounded-[var(--radius)] border bg-surface px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20',
                  fieldErrors.email ? 'border-destructive' : 'border-line',
                )}
                placeholder={t('login.emailPlaceholder')}
              />
              {fieldErrors.email ? (
                <p id="admin-email-error" className="mt-1.5 text-sm text-destructive">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="admin-password" className="text-sm font-semibold text-ink">
                {t('login.password')}
              </label>
              <div className="relative mt-2">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={fieldErrors.password ? true : undefined}
                  aria-describedby={fieldErrors.password ? 'admin-password-error' : undefined}
                  className={cn(
                    'h-11 w-full rounded-[var(--radius)] border bg-surface px-3.5 pe-12 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20',
                    fieldErrors.password ? 'border-destructive' : 'border-line',
                  )}
                  placeholder={t('login.passwordPlaceholder')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                  className="absolute inset-y-0 end-0 grid w-11 place-items-center text-muted transition-colors hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden className="size-4" />
                  ) : (
                    <Eye aria-hidden className="size-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p id="admin-password-error" className="mt-1.5 text-sm text-destructive">
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={cn(PRIMARY_BUTTON, 'h-11 w-full')}
            >
              {submitting ? (
                t('login.signingIn')
              ) : (
                <>
                  <LockKeyhole aria-hidden className="size-4" />
                  {t('login.signIn')}
                </>
              )}
            </button>
          </form>

          <p className="mt-6 flex items-center gap-1.5 text-xs text-muted">
            <ShieldCheck aria-hidden className="size-3.5" />
            {t('login.serverNote')}
          </p>
        </div>
      </section>
    </div>
  )
}
