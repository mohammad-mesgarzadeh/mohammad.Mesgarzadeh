import { useContext } from 'react'
import { AdminAuthContext, type AdminAuthContextValue } from '../AdminAuthContext'

export function useAdminAuth(): AdminAuthContextValue {
  const context = useContext(AdminAuthContext)
  if (context === null) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider')
  }
  return context
}
