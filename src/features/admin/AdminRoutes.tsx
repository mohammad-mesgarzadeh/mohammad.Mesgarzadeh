import { Navigate, Route, Routes } from 'react-router'
import { AdminAuthProvider } from './auth/AdminAuthProvider'
import { RequireAdminAuth } from './auth/components/RequireAdminAuth'
import { AdminLoginPage } from './auth/pages/AdminLoginPage'
import { DashboardPage } from './dashboard/pages/DashboardPage'
import { AdminNotFoundPage } from './layout/AdminNotFoundPage'
import { MessageDetailPage } from './messages/pages/MessageDetailPage'
import { MessagesPage } from './messages/pages/MessagesPage'

export function AdminRoutes() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<AdminLoginPage />} />
        <Route element={<RequireAdminAuth />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="messages/:id" element={<MessageDetailPage />} />
          <Route path="*" element={<AdminNotFoundPage />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
  )
}
