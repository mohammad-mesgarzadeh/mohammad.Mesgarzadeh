import { adminApiRequest } from '@/features/admin/api/client'
import type {
  ContactMessageDetail,
  MessagesPage,
  MessagesQuery,
  MessageStatus,
} from '@/features/admin/api/types'

function buildQuery(params: MessagesQuery): string {
  const search = new URLSearchParams()
  if (params.page !== undefined) {
    search.set('page', String(params.page))
  }
  if (params.perPage !== undefined) {
    search.set('perPage', String(params.perPage))
  }
  if (params.status) {
    search.set('status', params.status)
  }
  if (params.q && params.q.trim() !== '') {
    search.set('q', params.q.trim())
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export function listMessages(params: MessagesQuery): Promise<MessagesPage> {
  return adminApiRequest<MessagesPage>(`/api/admin/messages${buildQuery(params)}`)
}

export function getMessage(id: string | number): Promise<ContactMessageDetail> {
  return adminApiRequest<{ message: ContactMessageDetail }>(
    `/api/admin/messages/${encodeURIComponent(String(id))}`,
  ).then((data) => data.message)
}

export function updateMessageStatus(
  id: string | number,
  status: MessageStatus,
): Promise<ContactMessageDetail> {
  return adminApiRequest<{ message: ContactMessageDetail }>(
    `/api/admin/messages/${encodeURIComponent(String(id))}/status`,
    { method: 'PATCH', body: { status }, csrf: true },
  ).then((data) => data.message)
}
