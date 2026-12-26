import { Navigate } from 'react-router'
import { AdminLayout } from '@/features/admin/layout/AdminLayout'
import {
  AdminBootstrapError,
  AdminFullScreenLoader,
  AdminUnavailablePanel,
} from '@/features/admin/ui/AdminStates'
import { useAdminAuth } from '../hooks/useAdminAuth'

export function RequireAdminAuth() {
  const { status, error, retryBootstrap } = useAdminAuth()

  if (status === 'loading') {
    return <AdminFullScreenLoader label="Checking your session…" />
  }

  if (status === 'unavailable') {
    return <AdminUnavailablePanel />
  }

  if (status === 'error') {
    return <AdminBootstrapError message={error} onRetry={() => void retryBootstrap()} />
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/admin/login" replace />
  }

  return <AdminLayout />
}
