import {
  adminApiRequest,
  clearCsrfToken,
  fetchCsrfToken,
  setCsrfToken,
} from '@/features/admin/api/client'
import type { AdminUser, LoginResponse } from '@/features/admin/api/types'

export const authService = {
  fetchCsrf(): Promise<string> {
    return fetchCsrfToken()
  },

  async login(email: string, password: string): Promise<LoginResponse> {
    const data = await adminApiRequest<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      csrf: true,
      notifyUnauthorized: false,
    })
    setCsrfToken(data.csrfToken)
    return data
  },

  async me(): Promise<AdminUser> {
    const data = await adminApiRequest<{ admin: AdminUser }>('/api/auth/me', {
      notifyUnauthorized: false,
    })
    return data.admin
  },

  async logout(): Promise<void> {
    try {
      await adminApiRequest<{ loggedOut: boolean }>('/api/auth/logout', {
        method: 'POST',
        csrf: true,
        notifyUnauthorized: false,
      })
    } finally {
      clearCsrfToken()
    }
  },
}
