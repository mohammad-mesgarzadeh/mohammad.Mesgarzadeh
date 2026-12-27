import { adminApiRequest } from '@/features/admin/api/client'
import type { DashboardData } from '@/features/admin/api/types'

export function getDashboard(): Promise<DashboardData> {
  return adminApiRequest<DashboardData>('/api/admin/dashboard')
}
