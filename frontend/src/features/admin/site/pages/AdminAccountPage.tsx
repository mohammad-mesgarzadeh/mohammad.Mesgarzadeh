import '@/features/admin/adminI18n'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Eye, EyeOff, KeyRound, LogOut, ShieldAlert } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import { useAdminAuth } from '@/features/admin/auth/hooks/useAdminAuth'
import { changePassword, getAccount, revokeOtherSessions } from '../services/siteService'
import type { AccountResponse } from '../types'

const inputClass =
  'mt-1 h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 pr-11 text-sm text-ink focus:border-ink focus:outline-none'

export function AdminAccountPage() {
  usePageMeta({
    title: 'Account security',
    description: 'Manage the administrator password and sessions.',
    path: '/admin/account',
    noindex: true,
  })
  const { logout } = useAdminAuth()
  const [account, setAccount] = useState<AccountResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmRevoke, setConfirmRevoke] = useState(false)
  const [revoking, setRevoking] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      setAccount(await getAccount())
    } catch (caught) {
      setLoadError(
        caught instanceof Error ? caught.message : 'We could not load account information.',
      )
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    setSuccess(null)
    setErrors({})
    try {
      const result = await changePassword({ currentPassword, newPassword, confirmPassword })
      setSuccess(result.message)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      await load()
    } catch (caught) {
      if (caught instanceof AdminApiError) {
        setErrors(caught.fields)
        setFormError(
          Object.keys(caught.fields).length > 0
            ? 'Please correct the highlighted fields.'
            : caught.message,
        )
      } else {
        setFormError(caught instanceof Error ? caught.message : 'We could not change the password.')
      }
    } finally {
      setSaving(false)
    }
  }

  const revokeSessions = async () => {
    setRevoking(true)
    setFormError(null)
    setSuccess(null)
    try {
      const result = await revokeOtherSessions()
      setSuccess(result.message)
      setConfirmRevoke(false)
      await load()
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'We could not revoke other sessions.')
    } finally {
      setRevoking(false)
    }
  }

  if (loading) return <AdminFullScreenLoader label="Loading account security…" />
  if (loadError || !account) {
    return (
      <div className="space-y-5">
        <AdminPageHeading
          title="Account security"
          description="Manage the administrator password and sessions."
        />
        <AdminErrorPanel
          title="Account unavailable"
          message={loadError ?? 'Account not found.'}
          onRetry={() => void load()}
        />
      </div>
    )
  }

  const passwordInput = (
    id: string,
    value: string,
    setValue: (value: string) => void,
    show: boolean,
    setShow: (value: boolean) => void,
    label: string,
    errorKey: string,
  ) => (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setErrors((current) => {
              if (!(errorKey in current)) return current
              const next = { ...current }
              delete next[errorKey]
              return next
            })
          }}
          autoComplete={errorKey === 'currentPassword' ? 'current-password' : 'new-password'}
          className={cn(inputClass, errors[errorKey] && 'border-destructive')}
          aria-describedby={errors[errorKey] ? `${id}-error` : undefined}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded text-muted hover:text-ink"
        >
          {show ? (
            <EyeOff aria-hidden className="size-4" />
          ) : (
            <Eye aria-hidden className="size-4" />
          )}
        </button>
      </div>
      {errors[errorKey] ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-destructive">
          {errors[errorKey]}
        </p>
      ) : null}
    </div>
  )

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Account security"
        description="Change the administrator password, invalidate other sessions, and review current session limits."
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

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
            <KeyRound aria-hidden className="size-5 text-accent" />
            Change password
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            Password must be at least 12 characters. Changing it signs out all other sessions while
            keeping this session active.
          </p>
          <form onSubmit={submitPassword} noValidate className="mt-5 space-y-4">
            {passwordInput(
              'account-current',
              currentPassword,
              setCurrentPassword,
              showCurrent,
              setShowCurrent,
              'Current password',
              'currentPassword',
            )}
            {passwordInput(
              'account-new',
              newPassword,
              setNewPassword,
              showNew,
              setShowNew,
              'New password',
              'newPassword',
            )}
            {passwordInput(
              'account-confirm',
              confirmPassword,
              setConfirmPassword,
              showConfirm,
              setShowConfirm,
              'Confirm new password',
              'confirmPassword',
            )}
            <p className="text-xs text-muted">
              Requirements: 12–128 characters, different from the current password, and matching
              confirmation.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink disabled:opacity-60"
            >
              <KeyRound aria-hidden className="size-4" />
              {saving ? 'Updating…' : 'Change password'}
            </button>
          </form>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="font-display text-xl font-semibold text-ink">Signed in as</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Name
                </dt>
                <dd className="mt-0.5 font-semibold text-ink">{account.admin.name}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Login email
                </dt>
                <dd className="mt-0.5 break-all text-ink-soft">{account.admin.email}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Role
                </dt>
                <dd className="mt-0.5 text-ink-soft">{account.admin.role}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Session started
                </dt>
                <dd className="mt-0.5 text-ink-soft">
                  {formatDateTime(account.session.startedAt)}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Last activity
                </dt>
                <dd className="mt-0.5 text-ink-soft">
                  {formatDateTime(account.session.lastActivityAt)}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Session limits
                </dt>
                <dd className="mt-0.5 text-ink-soft">
                  Idle {Math.round(account.session.idleTimeoutSeconds / 60)} min · absolute{' '}
                  {Math.round(account.session.absoluteLifetimeSeconds / 3600)} h
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-muted">
              Individual session lists and IP details are not tracked; revoking other sessions
              invalidates every older session version.
            </p>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
              <ShieldAlert aria-hidden className="size-5 text-accent" />
              Sessions
            </h2>
            <p className="mt-2 text-sm text-ink-soft">
              Sign out every other active session without affecting this browser.
            </p>
            {confirmRevoke ? (
              <div className="mt-4 space-y-3">
                <p className="text-sm font-semibold text-destructive">
                  Revoke all other sessions now?
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={revoking}
                    onClick={() => void revokeSessions()}
                    className="inline-flex h-9 items-center rounded-[var(--radius)] bg-destructive px-3 text-sm font-semibold text-destructive-foreground disabled:opacity-60"
                  >
                    {revoking ? 'Revoking…' : 'Confirm revoke'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRevoke(false)}
                    className="inline-flex h-9 items-center rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRevoke(true)}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-[var(--radius)] border border-line px-4 text-sm font-semibold text-ink hover:border-ink"
              >
                <ShieldAlert aria-hidden className="size-4" />
                Revoke other sessions
              </button>
            )}
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="font-display text-xl font-semibold text-ink">Sign out</h2>
            <p className="mt-2 text-sm text-ink-soft">
              End this administrator session and return to the login screen.
            </p>
            <button
              type="button"
              onClick={() => void logout()}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-[var(--radius)] border border-line px-4 text-sm font-semibold text-ink hover:border-ink"
            >
              <LogOut aria-hidden className="size-4" />
              Sign out
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}
