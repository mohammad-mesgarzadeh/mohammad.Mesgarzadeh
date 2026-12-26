import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  AdminApiError,
  ADMIN_UNAUTHORIZED_EVENT,
  clearCsrfToken,
  isAdminApiConfigured,
} from '@/features/admin/api/client'
import type { AdminUser } from '@/features/admin/api/types'
import {
  AdminAuthContext,
  type AdminAuthContextValue,
  type AdminAuthStatus,
} from './AdminAuthContext'
import { authService } from './services/authService'

interface AuthState {
  status: AdminAuthStatus
  admin: AdminUser | null
  error: string | null
  sessionExpired: boolean
}

function initialState(): AuthState {
  return isAdminApiConfigured()
    ? { status: 'loading', admin: null, error: null, sessionExpired: false }
    : { status: 'unavailable', admin: null, error: null, sessionExpired: false }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState)

  const bootstrap = useCallback(async () => {
    if (!isAdminApiConfigured()) {
      setState({ status: 'unavailable', admin: null, error: null, sessionExpired: false })
      return
    }

    setState((current) => ({ ...current, status: 'loading', error: null }))
    try {
      const admin = await authService.me()
      setState({ status: 'authenticated', admin, error: null, sessionExpired: false })
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        setState({ status: 'unauthenticated', admin: null, error: null, sessionExpired: false })
        return
      }
      setState({
        status: 'error',
        admin: null,
        error:
          error instanceof Error
            ? error.message
            : 'We could not verify your session. Please try again.',
        sessionExpired: false,
      })
    }
  }, [])

  useEffect(() => {
    void bootstrap()
  }, [bootstrap])

  useEffect(() => {
    const handleUnauthorized = () => {
      clearCsrfToken()
      setState((current) => {
        if (current.status !== 'authenticated') {
          return current
        }
        return {
          status: 'unauthenticated',
          admin: null,
          error: null,
          sessionExpired: true,
        }
      })
    }

    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login(email, password)
    setState({
      status: 'authenticated',
      admin: result.admin,
      error: null,
      sessionExpired: false,
    })
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch {
      clearCsrfToken()
    }
    setState({
      status: 'unauthenticated',
      admin: null,
      error: null,
      sessionExpired: false,
    })
  }, [])

  const clearSessionExpired = useCallback(() => {
    setState((current) => ({ ...current, sessionExpired: false }))
  }, [])

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      status: state.status,
      admin: state.admin,
      error: state.error,
      sessionExpired: state.sessionExpired,
      login,
      logout,
      retryBootstrap: bootstrap,
      clearSessionExpired,
    }),
    [state, login, logout, bootstrap, clearSessionExpired],
  )

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}
