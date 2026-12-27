import { adminApiRequest } from '@/features/admin/api/client'

export type TranslationEntityType =
  | 'post'
  | 'project'
  | 'service'
  | 'skill_category'
  | 'experience'
  | 'project_category'
  | 'category'
  | 'tag'
  | 'media'
  | 'profile'
  | 'settings'

export interface AdminTranslationRow {
  id?: number
  entityType: string
  entityId: string
  locale: string
  status: 'draft' | 'published'
  slug: string | null
  fields: Record<string, unknown>
  createdAt?: string
  updatedAt?: string
}

export interface AdminTranslationResponse {
  entityType: string
  entityId: string
  baseLanguage: string
  allowedFields: string[]
  allowSlug: boolean
  translation: AdminTranslationRow | null
  status: 'missing' | 'draft' | 'published'
}

export interface SaveTranslationPayload {
  locale: 'fa'
  status: 'draft' | 'published'
  slug?: string
  fields: Record<string, unknown>
}

function basePath(type: TranslationEntityType, id: string | number): string {
  return `/api/admin/translations/${encodeURIComponent(type)}/${encodeURIComponent(String(id))}`
}

export function getAdminTranslation(
  type: TranslationEntityType,
  id: string | number,
): Promise<AdminTranslationResponse> {
  return adminApiRequest<AdminTranslationResponse>(basePath(type, id))
}

export function saveAdminTranslation(
  type: TranslationEntityType,
  id: string | number,
  payload: SaveTranslationPayload,
): Promise<AdminTranslationResponse> {
  return adminApiRequest<AdminTranslationResponse>(basePath(type, id), {
    method: 'PUT',
    body: payload,
    csrf: true,
  })
}
