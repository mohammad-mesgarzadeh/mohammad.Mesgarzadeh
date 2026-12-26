import { adminApiRequest } from '@/features/admin/api/client'
import type { AdminCategory, AdminTag } from '../types'

export function listAdminCategories(q?: string): Promise<AdminCategory[]> {
  const suffix = q && q.trim() !== '' ? `?q=${encodeURIComponent(q.trim())}` : ''
  return adminApiRequest<{ categories: AdminCategory[] }>(`/api/admin/categories${suffix}`).then(
    (data) => data.categories,
  )
}

export interface CategoryPayload {
  name: string
  slug: string
  description: string | null
}

export function createAdminCategory(payload: CategoryPayload): Promise<AdminCategory> {
  return adminApiRequest<{ category: AdminCategory }>('/api/admin/categories', {
    method: 'POST',
    body: payload,
    csrf: true,
  }).then((data) => data.category)
}

export function updateAdminCategory(id: number, payload: CategoryPayload): Promise<AdminCategory> {
  return adminApiRequest<{ category: AdminCategory }>(`/api/admin/categories/${id}`, {
    method: 'PUT',
    body: payload,
    csrf: true,
  }).then((data) => data.category)
}

export function deleteAdminCategory(id: number): Promise<void> {
  return adminApiRequest<{ deleted: boolean }>(`/api/admin/categories/${id}`, {
    method: 'DELETE',
    csrf: true,
  }).then(() => undefined)
}

export function listAdminTags(q?: string): Promise<AdminTag[]> {
  const suffix = q && q.trim() !== '' ? `?q=${encodeURIComponent(q.trim())}` : ''
  return adminApiRequest<{ tags: AdminTag[] }>(`/api/admin/tags${suffix}`).then((data) => data.tags)
}

export interface TagPayload {
  name: string
  slug: string
}

export function createAdminTag(payload: TagPayload): Promise<AdminTag> {
  return adminApiRequest<{ tag: AdminTag }>('/api/admin/tags', {
    method: 'POST',
    body: payload,
    csrf: true,
  }).then((data) => data.tag)
}

export function updateAdminTag(id: number, payload: TagPayload): Promise<AdminTag> {
  return adminApiRequest<{ tag: AdminTag }>(`/api/admin/tags/${id}`, {
    method: 'PUT',
    body: payload,
    csrf: true,
  }).then((data) => data.tag)
}

export function deleteAdminTag(id: number): Promise<void> {
  return adminApiRequest<{ deleted: boolean }>(`/api/admin/tags/${id}`, {
    method: 'DELETE',
    csrf: true,
  }).then(() => undefined)
}
