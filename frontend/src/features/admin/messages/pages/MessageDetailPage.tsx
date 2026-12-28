import '@/features/admin/adminI18n'
import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import {
  Archive,
  ArrowLeft,
  Briefcase,
  CalendarClock,
  Mail,
  MailOpen,
  RefreshCw,
  User,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/app/components/ui/alert-dialog'
import type { MessageStatus } from '@/features/admin/api/types'
import { AdminEmptyState, AdminErrorPanel, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'
import { MessageStatusBadge } from '@/features/admin/ui/MessageStatusBadge'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { formatDateTime, serviceLabel } from '@/features/admin/utils/format'
import { useMessage } from '../hooks/useMessage'
import { updateMessageStatus } from '../services/messagesService'

function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading inquiry…</span>
      <div className="h-28 animate-pulse rounded-xl border border-line bg-surface" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="h-72 animate-pulse rounded-xl border border-line bg-surface" />
        <div className="h-72 animate-pulse rounded-xl border border-line bg-surface" />
      </div>
    </div>
  )
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof User
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-line bg-paper-deep text-ink-soft">
        <Icon aria-hidden className="size-3.5" strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          {label}
        </dt>
        <dd className="mt-0.5 break-words text-sm text-ink">{children}</dd>
      </div>
    </div>
  )
}

export function MessageDetailPage() {
  usePageMeta({
    title: 'Inquiry details',
    description: 'Review a contact inquiry and update its status.',
    path: '/admin/messages',
    noindex: true,
  })

  const { id } = useParams<{ id: string }>()
  const { message, setMessage, loading, notFound, error, refresh } = useMessage(id ?? '')
  const [updating, setUpdating] = useState<MessageStatus | null>(null)

  const changeStatus = async (nextStatus: MessageStatus) => {
    if (!message) {
      return
    }
    setUpdating(nextStatus)
    try {
      const updated = await updateMessageStatus(message.id, nextStatus)
      setMessage(updated)
      const successMessage =
        nextStatus === 'read'
          ? 'Inquiry marked as read.'
          : nextStatus === 'archived'
            ? 'Inquiry archived.'
            : 'Inquiry marked as new.'
      toast.success(successMessage)
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : 'We could not update this inquiry.')
    } finally {
      setUpdating(null)
    }
  }

  return (
    <div className="space-y-5">
      <Link
        to="/admin/messages"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to messages
      </Link>

      {loading ? <DetailSkeleton /> : null}

      {!loading && notFound ? (
        <div className="rounded-xl border border-line bg-surface">
          <AdminEmptyState
            title="Inquiry not found"
            description="This message does not exist or is no longer available. It may have been mistyped."
            action={
              <Link to="/admin/messages" className={OUTLINE_BUTTON}>
                <ArrowLeft aria-hidden className="size-4" />
                Back to messages
              </Link>
            }
          />
        </div>
      ) : null}

      {!loading && !notFound && error ? (
        <AdminErrorPanel
          title="Inquiry unavailable"
          message={error}
          onRetry={() => void refresh()}
        />
      ) : null}

      {!loading && !notFound && !error && message ? (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                Inquiry #{message.id}
              </p>
              <h1 className="mt-2 break-words font-display text-2xl font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-3xl">
                {message.subject}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <MessageStatusBadge status={message.status} />
                <span className="text-sm text-muted">
                  Received {formatDateTime(message.createdAt)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void refresh()}
                aria-label="Refresh inquiry"
                disabled={updating !== null}
                className="inline-flex size-10 items-center justify-center rounded-[var(--radius)] border border-line text-ink transition-colors hover:border-ink disabled:opacity-50"
              >
                <RefreshCw aria-hidden className="size-4" />
              </button>

              {message.status === 'new' ? (
                <button
                  type="button"
                  onClick={() => void changeStatus('read')}
                  disabled={updating !== null}
                  className="inline-flex items-center gap-2 rounded-[var(--radius)] bg-ink px-3.5 py-2 text-sm font-semibold text-paper transition-colors hover:bg-accent hover:text-accent-ink disabled:opacity-60"
                >
                  <MailOpen aria-hidden className="size-4" />
                  {updating === 'read' ? 'Updating…' : 'Mark as read'}
                </button>
              ) : null}

              {message.status !== 'archived' ? (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      disabled={updating !== null}
                      className="inline-flex items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60"
                    >
                      <Archive aria-hidden className="size-4" />
                      {updating === 'archived' ? 'Archiving…' : 'Archive'}
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Archive this inquiry?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Archived inquiries stay in the database and remain searchable with the
                        Archived filter. Nothing is deleted.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          void changeStatus('archived')
                        }}
                      >
                        Archive inquiry
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              ) : null}
            </div>
          </header>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr]">
            <section className="rounded-xl border border-line bg-surface">
              <header className="border-b border-line px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-ink">Message</h2>
              </header>
              <div className="px-5 py-5">
                <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink">
                  {message.message}
                </p>
              </div>
            </section>

            <section className="rounded-xl border border-line bg-surface">
              <header className="border-b border-line px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-ink">Sender details</h2>
              </header>
              <dl className="divide-y divide-line px-5 py-2">
                <DetailRow icon={User} label="Full name">
                  {message.name}
                </DetailRow>
                <DetailRow icon={Mail} label="Email address">
                  <a
                    href={`mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(
                      `Re: ${message.subject}`,
                    )}`}
                    className="font-semibold text-accent underline-offset-4 hover:underline"
                  >
                    {message.email}
                  </a>
                </DetailRow>
                <DetailRow icon={Briefcase} label="Requested service">
                  {serviceLabel(message.service)}
                </DetailRow>
                <DetailRow icon={Wallet} label="Budget">
                  {message.budget ?? 'Not provided'}
                </DetailRow>
                <DetailRow icon={CalendarClock} label="Received">
                  <time dateTime={message.createdAt}>{formatDateTime(message.createdAt)}</time>
                </DetailRow>
                <DetailRow icon={CalendarClock} label="Last updated">
                  <time dateTime={message.updatedAt}>{formatDateTime(message.updatedAt)}</time>
                </DetailRow>
              </dl>
              <div className="border-t border-line px-5 py-4">
                <a
                  href={`mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(
                    `Re: ${message.subject}`,
                  )}`}
                  className={cn(
                    'inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-ink hover:text-paper',
                  )}
                >
                  <Mail aria-hidden className="size-4" />
                  Reply by email
                </a>
                <p className="mt-2 text-center text-xs text-muted">
                  Opens your email client. No email is sent automatically.
                </p>
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}
