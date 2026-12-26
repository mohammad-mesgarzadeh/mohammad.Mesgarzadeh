import { Navigate, Route, Routes } from 'react-router'
import { AdminAuthProvider } from './auth/AdminAuthProvider'
import { RequireAdminAuth } from './auth/components/RequireAdminAuth'
import { AdminLoginPage } from './auth/pages/AdminLoginPage'
import { AdminCategoriesPage } from './blog/pages/AdminCategoriesPage'
import { AdminPostFormPage } from './blog/pages/AdminPostFormPage'
import { AdminPostPreviewPage } from './blog/pages/AdminPostPreviewPage'
import { MediaDetailPage } from './media/pages/MediaDetailPage'
import { MediaLibraryPage } from './media/pages/MediaLibraryPage'
import { AdminPostsPage } from './blog/pages/AdminPostsPage'
import { AdminTagsPage } from './blog/pages/AdminTagsPage'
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
          <Route path="posts" element={<AdminPostsPage />} />
          <Route path="posts/create" element={<AdminPostFormPage />} />
          <Route path="posts/:id/edit" element={<AdminPostFormPage />} />
          <Route path="posts/:id/preview" element={<AdminPostPreviewPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="tags" element={<AdminTagsPage />} />
          <Route path="media" element={<MediaLibraryPage />} />
          <Route path="media/:id" element={<MediaDetailPage />} />
          <Route path="*" element={<AdminNotFoundPage />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
  )
}
