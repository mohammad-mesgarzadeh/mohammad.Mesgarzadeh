import { Navigate, Route, Routes } from 'react-router'
import './adminI18n'
import { AdminAuthProvider } from './auth/AdminAuthProvider'
import { RequireAdminAuth } from './auth/components/RequireAdminAuth'
import { AdminLoginPage } from './auth/pages/AdminLoginPage'
import { AdminCategoriesPage } from './blog/pages/AdminCategoriesPage'
import { AdminPostFormPage } from './blog/pages/AdminPostFormPage'
import { AdminPostPreviewPage } from './blog/pages/AdminPostPreviewPage'
import { MediaDetailPage } from './media/pages/MediaDetailPage'
import { MediaLibraryPage } from './media/pages/MediaLibraryPage'
import { AdminExperienceFormPage } from './portfolio/pages/AdminExperienceFormPage'
import { AdminExperiencePage } from './portfolio/pages/AdminExperiencePage'
import { AdminProjectFormPage } from './portfolio/pages/AdminProjectFormPage'
import { AdminProjectsPage } from './portfolio/pages/AdminProjectsPage'
import { AdminServiceFormPage } from './portfolio/pages/AdminServiceFormPage'
import { AdminServicesPage } from './portfolio/pages/AdminServicesPage'
import { AdminSkillCategoriesPage } from './portfolio/pages/AdminSkillCategoriesPage'
import { AdminSkillFormPage } from './portfolio/pages/AdminSkillFormPage'
import { AdminSkillsPage } from './portfolio/pages/AdminSkillsPage'
import { AdminAccountPage } from './site/pages/AdminAccountPage'
import { AdminProfilePage } from './site/pages/AdminProfilePage'
import { AdminSeoPage } from './site/pages/AdminSeoPage'
import { AdminSettingsPage } from './site/pages/AdminSettingsPage'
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
          <Route path="projects" element={<AdminProjectsPage />} />
          <Route path="projects/create" element={<AdminProjectFormPage />} />
          <Route path="projects/:id/edit" element={<AdminProjectFormPage />} />
          <Route path="services" element={<AdminServicesPage />} />
          <Route path="services/create" element={<AdminServiceFormPage />} />
          <Route path="services/:id/edit" element={<AdminServiceFormPage />} />
          <Route path="skills" element={<AdminSkillsPage />} />
          <Route path="skills/create" element={<AdminSkillFormPage />} />
          <Route path="skills/:id/edit" element={<AdminSkillFormPage />} />
          <Route path="skill-categories" element={<AdminSkillCategoriesPage />} />
          <Route path="experience" element={<AdminExperiencePage />} />
          <Route path="experience/create" element={<AdminExperienceFormPage />} />
          <Route path="experience/:id/edit" element={<AdminExperienceFormPage />} />
          <Route path="profile" element={<AdminProfilePage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="settings/seo" element={<AdminSeoPage />} />
          <Route path="account" element={<AdminAccountPage />} />
          <Route path="*" element={<AdminNotFoundPage />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
  )
}
