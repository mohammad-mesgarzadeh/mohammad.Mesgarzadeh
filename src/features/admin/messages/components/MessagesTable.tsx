import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import type { MessageSummary } from '@/features/admin/api/types'
import { MessageStatusBadge } from '@/features/admin/ui/MessageStatusBadge'
import { formatDateTime, initialsOf, serviceLabel } from '@/features/admin/utils/format'

export function MessagesTable({ messages }: { messages: MessageSummary[] }) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">Contact inquiries</caption>
          <thead className="border-b border-line bg-paper-deep/50">
            <tr className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              <th scope="col" className="px-5 py-3 font-semibold">
                From
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Inquiry
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Received
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Status
              </th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {messages.map((message) => (
              <tr key={message.id} className="transition-colors hover:bg-paper-deep/35">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-paper-deep font-mono text-[10px] font-semibold uppercase text-ink-soft">
                      {initialsOf(message.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{message.name}</p>
                      <p className="truncate text-xs text-muted">{message.email}</p>
                    </div>
                  </div>
                </td>
                <td className="max-w-[280px] px-5 py-3.5">
                  <Link
                    to={`/admin/messages/${message.id}`}
                    className="block truncate font-semibold text-ink transition-colors hover:text-accent"
                  >
                    {message.subject}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {serviceLabel(message.service)}
                  </p>
                </td>
                <td className="whitespace-nowrap px-5 py-3.5">
                  <time className="font-mono text-[11px] text-muted">
                    {formatDateTime(message.createdAt)}
                  </time>
                </td>
                <td className="px-5 py-3.5">
                  <MessageStatusBadge status={message.status} />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <Link
                    to={`/admin/messages/${message.id}`}
                    aria-label={`View inquiry from ${message.name}`}
                    className="inline-flex size-8 items-center justify-center rounded-[var(--radius)] text-muted transition-colors hover:bg-paper-deep hover:text-ink"
                  >
                    <ArrowUpRight aria-hidden className="size-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line md:hidden">
        {messages.map((message) => (
          <li key={message.id}>
            <Link
              to={`/admin/messages/${message.id}`}
              className="block px-4 py-4 transition-colors hover:bg-paper-deep/35"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{message.subject}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {message.name} · {message.email}
                  </p>
                </div>
                <MessageStatusBadge status={message.status} className="shrink-0" />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-3 text-xs text-muted">
                <span className="truncate">{serviceLabel(message.service)}</span>
                <time className="whitespace-nowrap font-mono text-[10px]">
                  {formatDateTime(message.createdAt)}
                </time>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
