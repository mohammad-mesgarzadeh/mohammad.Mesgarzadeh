import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, Inbox, Loader2, RefreshCw, ServerOff, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/cn'

const PRIMARY_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-[var(--radius)] bg-ink px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-accent hover:text-accent-ink disabled:cursor-not-allowed disabled:opacity-60'
const OUTLINE_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-[var(--radius)] border border-line bg-transparent px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-60'

export function AdminFullScreenLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-paper px-6 text-ink"
    >
      <div className="flex flex-col items-center gap-3">
        <Loader2 aria-hidden className="size-6 animate-spin text-accent" />
        <p className="text-sm text-muted">{label}</p>
      </div>
    </div>
  )
}

export function AdminUnavailablePanel({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex min-h-screen items-center justify-center bg-paper px-5 py-12 text-ink',
        className,
      )}
    >
      <div className="w-full max-w-lg rounded-2xl border border-line bg-surface p-8 shadow-[0_24px_60px_-40px_rgb(0_0_0/0.45)]">
        <span className="inline-flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent">
          <ServerOff aria-hidden className="size-5" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-3xl">
          Administration is unavailable in this static deployment
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          The admin dashboard requires the PHP API and MySQL database. This build is served as
          static files only, so sign-in, inquiry data, and session management are disabled here — no
          placeholder login or sample statistics are shown.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Run the Docker stack locally or deploy the PHP backend to enable the administration area.
        </p>
        <Link to="/" className={cn(PRIMARY_BUTTON, 'mt-6')}>
          Return to website
        </Link>
      </div>
    </div>
  )
}

export function AdminErrorPanel({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
}: {
  title?: string
  message: string
  onRetry?: () => void
  retryLabel?: string
}) {
  return (
    <div role="alert" className="rounded-xl border border-line bg-surface p-6 text-center sm:p-8">
      <span className="mx-auto inline-flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent">
        <AlertTriangle aria-hidden className="size-5" />
      </span>
      <h2 className="mt-4 font-display text-xl font-semibold text-ink">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className={cn(OUTLINE_BUTTON, 'mt-5')}>
          <RefreshCw aria-hidden className="size-4" />
          {retryLabel}
        </button>
      ) : null}
    </div>
  )
}

export function AdminEmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string
  description: string
  icon?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-full border border-line bg-paper-deep text-ink-soft">
        {icon ?? <Inbox aria-hidden className="size-5" />}
      </span>
      <h2 className="mt-4 font-display text-xl font-semibold text-ink">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function AdminBootstrapError({
  message,
  onRetry,
}: {
  message: string | null
  onRetry: () => void
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-5 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-5 flex items-center justify-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          <ShieldAlert aria-hidden className="size-4" />
          Admin access
        </div>
        <AdminErrorPanel
          title="We could not verify your session"
          message={message ?? 'The administration service did not respond. Please try again.'}
          onRetry={onRetry}
          retryLabel="Retry connection"
        />
      </div>
    </div>
  )
}

export { PRIMARY_BUTTON, OUTLINE_BUTTON }
