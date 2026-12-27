import { adminApiRequest } from '@/features/admin/api/client'
import type {
  AccountResponse,
  AdminIdentityPayload,
  AdminProfile,
  AdminProfilePayload,
  AdminSeo,
  AdminSettingsResponse,
} from '../types'

export function getAdminProfile(): Promise<AdminProfile> {
  return adminApiRequest<{ profile: AdminProfile }>('/api/admin/profile').then(
    (data) => data.profile,
  )
}

export function updateAdminProfile(payload: AdminProfilePayload): Promise<AdminProfile> {
  return adminApiRequest<{ profile: AdminProfile }>('/api/admin/profile', {
    method: 'PUT',
    body: payload,
    csrf: true,
  }).then((data) => data.profile)
}

export function getAdminSettings(): Promise<AdminSettingsResponse> {
  return adminApiRequest<AdminSettingsResponse>('/api/admin/settings')
}

export function updateAdminSettings(payload: AdminIdentityPayload): Promise<AdminSettingsResponse> {
  return adminApiRequest<AdminSettingsResponse>('/api/admin/settings', {
    method: 'PUT',
    body: payload,
    csrf: true,
  })
}

export function getAdminSeo(): Promise<AdminSeo> {
  return adminApiRequest<{ seo: AdminSeo }>('/api/admin/settings/seo').then((data) => data.seo)
}

export function updateAdminSeo(payload: Omit<AdminSeo, 'ogImageUrl'>): Promise<AdminSeo> {
  return adminApiRequest<{ seo: AdminSeo }>('/api/admin/settings/seo', {
    method: 'PUT',
    body: payload,
    csrf: true,
  }).then((data) => data.seo)
}

export function getAccount(): Promise<AccountResponse> {
  return adminApiRequest<AccountResponse>('/api/admin/account')
}

export function changePassword(payload: {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}): Promise<{ message: string; admin: AccountResponse['admin'] }> {
  return adminApiRequest<{ message: string; admin: AccountResponse['admin'] }>(
    '/api/admin/account/password',
    { method: 'POST', body: payload, csrf: true },
  )
}

export function revokeOtherSessions(): Promise<{ message: string }> {
  return adminApiRequest<{ message: string }>('/api/admin/account/sessions/revoke', {
    method: 'POST',
    body: {},
    csrf: true,
  })
}
