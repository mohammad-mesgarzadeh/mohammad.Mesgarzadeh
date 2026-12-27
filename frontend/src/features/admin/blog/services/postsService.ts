import { adminApiRequest } from '@/features/admin/api/client'
import type { PostStatus } from '@/features/blog/types'
import type { AdminPost, AdminPostPayload, AdminPostsPage, AdminPostsQuery } from '../types'

function buildQuery(params: AdminPostsQuery): string {
  const search = new URLSearchParams()
  if (params.page !== undefined) {
    search.set('page', String(params.page))
  }
  if (params.perPage !== undefined) {
    search.set('perPage', String(params.perPage))
  }
  if (params.q && params.q.trim() !== '') {
    search.set('q', params.q.trim())
  }
  if (params.status) {
    search.set('status', params.status)
  }
  if (params.categoryId !== undefined && params.categoryId !== '') {
    search.set('categoryId', String(params.categoryId))
  }
  if (params.tagId !== undefined && params.tagId !== '') {
    search.set('tagId', String(params.tagId))
  }
  if (params.sort) {
    search.set('sort', params.sort)
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export function listAdminPosts(params: AdminPostsQuery): Promise<AdminPostsPage> {
  return adminApiRequest<AdminPostsPage>(`/api/admin/posts${buildQuery(params)}`)
}

export function getAdminPost(id: string | number): Promise<AdminPost> {
  return adminApiRequest<{ post: AdminPost }>(
    `/api/admin/posts/${encodeURIComponent(String(id))}`,
  ).then((data) => data.post)
}

export function createAdminPost(payload: AdminPostPayload): Promise<AdminPost> {
  return adminApiRequest<{ post: AdminPost }>('/api/admin/posts', {
    method: 'POST',
    body: payload,
    csrf: true,
  }).then((data) => data.post)
}

export function updateAdminPost(
  id: string | number,
  payload: AdminPostPayload,
): Promise<AdminPost> {
  return adminApiRequest<{ post: AdminPost }>(
    `/api/admin/posts/${encodeURIComponent(String(id))}`,
    { method: 'PUT', body: payload, csrf: true },
  ).then((data) => data.post)
}

export function updateAdminPostStatus(id: string | number, status: PostStatus): Promise<AdminPost> {
  return adminApiRequest<{ post: AdminPost }>(
    `/api/admin/posts/${encodeURIComponent(String(id))}/status`,
    { method: 'PATCH', body: { status }, csrf: true },
  ).then((data) => data.post)
}

export function getAdminPostPreview(id: string | number): Promise<AdminPost> {
  return adminApiRequest<{ post: AdminPost; preview: boolean }>(
    `/api/admin/posts/${encodeURIComponent(String(id))}/preview`,
  ).then((data) => data.post)
}
