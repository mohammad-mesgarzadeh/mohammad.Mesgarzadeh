import { createContext } from 'react'
import type { AdminUser } from '@/features/admin/api/types'

export type AdminAuthStatus =
  'loading' | 'authenticated' | 'unauthenticated' | 'unavailable' | 'error'

export interface AdminAuthContextValue {
  status: AdminAuthStatus
  admin: AdminUser | null
  error: string | null
  sessionExpired: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  retryBootstrap: () => Promise<void>
  clearSessionExpired: () => void
}

export const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)
