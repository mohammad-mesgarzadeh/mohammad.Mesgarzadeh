import type { ReactNode } from 'react'
import { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import './adminI18n'
import { AdminAuthProvider } from './auth/AdminAuthProvider'
import { RequireAdminAuth } from './auth/components/RequireAdminAuth'
import { AdminLoginSkeleton, AdminPageSkeleton } from '@/components/layout/LoadingSkeletons'
import { RouteErrorBoundary } from '@/components/layout/RouteErrorBoundary'
import { lazyWithRetry } from '@/lib/lazyWithRetry'
import { adminPageLoaders } from '@/lib/routeModules'

const AdminLoginPage = lazyWithRetry(adminPageLoaders.login, 'admin-login')
const AdminCategoriesPage = lazyWithRetry(adminPageLoaders.categories, 'admin-categories')
const AdminPostFormPage = lazyWithRetry(adminPageLoaders.postForm, 'admin-post-form')
const AdminPostPreviewPage = lazyWithRetry(adminPageLoaders.postPreview, 'admin-post-preview')
const MediaDetailPage = lazyWithRetry(adminPageLoaders.mediaDetail, 'admin-media-detail')
const MediaLibraryPage = lazyWithRetry(adminPageLoaders.media, 'admin-media')
const AdminExperienceFormPage = lazyWithRetry(
  adminPageLoaders.experienceForm,
  'admin-experience-form',
)
const AdminExperiencePage = lazyWithRetry(adminPageLoaders.experience, 'admin-experience')
const AdminProjectFormPage = lazyWithRetry(adminPageLoaders.projectForm, 'admin-project-form')
const AdminProjectsPage = lazyWithRetry(adminPageLoaders.projects, 'admin-projects')
const AdminServiceFormPage = lazyWithRetry(adminPageLoaders.serviceForm, 'admin-service-form')
const AdminServicesPage = lazyWithRetry(adminPageLoaders.services, 'admin-services')
const AdminSkillCategoriesPage = lazyWithRetry(
  adminPageLoaders.skillCategories,
  'admin-skill-categories',
)
const AdminSkillFormPage = lazyWithRetry(adminPageLoaders.skillForm, 'admin-skill-form')
const AdminSkillsPage = lazyWithRetry(adminPageLoaders.skills, 'admin-skills')
const AdminAccountPage = lazyWithRetry(adminPageLoaders.account, 'admin-account')
const AdminProfilePage = lazyWithRetry(adminPageLoaders.profile, 'admin-profile')
const AdminSeoPage = lazyWithRetry(adminPageLoaders.seo, 'admin-seo')
const AdminSettingsPage = lazyWithRetry(adminPageLoaders.settings, 'admin-settings')
const AdminPostsPage = lazyWithRetry(adminPageLoaders.posts, 'admin-posts')
const AdminTagsPage = lazyWithRetry(adminPageLoaders.tags, 'admin-tags')
const DashboardPage = lazyWithRetry(adminPageLoaders.dashboard, 'admin-dashboard')
const AdminNotFoundPage = lazyWithRetry(adminPageLoaders.notFound, 'admin-not-found')
const MessageDetailPage = lazyWithRetry(adminPageLoaders.messageDetail, 'admin-message-detail')
const MessagesPage = lazyWithRetry(adminPageLoaders.messages, 'admin-messages')

function LazyRoute({
  children,
  variant = 'page',
}: {
  children: ReactNode
  variant?: 'page' | 'login'
}) {
  return (
    <RouteErrorBoundary scope="admin">
      <Suspense fallback={variant === 'login' ? <AdminLoginSkeleton /> : <AdminPageSkeleton />}>
        {children}
      </Suspense>
    </RouteErrorBoundary>
  )
}

export function AdminRoutes() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route
          path="login"
          element={
            <LazyRoute variant="login">
              <AdminLoginPage />
            </LazyRoute>
          }
        />
        <Route element={<RequireAdminAuth />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <LazyRoute>
                <DashboardPage />
              </LazyRoute>
            }
          />
          <Route
            path="messages"
            element={
              <LazyRoute>
                <MessagesPage />
              </LazyRoute>
            }
          />
          <Route
            path="messages/:id"
            element={
              <LazyRoute>
                <MessageDetailPage />
              </LazyRoute>
            }
          />
          <Route
            path="posts"
            element={
              <LazyRoute>
                <AdminPostsPage />
              </LazyRoute>
            }
          />
          <Route
            path="posts/create"
            element={
              <LazyRoute>
                <AdminPostFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="posts/:id/edit"
            element={
              <LazyRoute>
                <AdminPostFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="posts/:id/preview"
            element={
              <LazyRoute>
                <AdminPostPreviewPage />
              </LazyRoute>
            }
          />
          <Route
            path="categories"
            element={
              <LazyRoute>
                <AdminCategoriesPage />
              </LazyRoute>
            }
          />
          <Route
            path="tags"
            element={
              <LazyRoute>
                <AdminTagsPage />
              </LazyRoute>
            }
          />
          <Route
            path="media"
            element={
              <LazyRoute>
                <MediaLibraryPage />
              </LazyRoute>
            }
          />
          <Route
            path="media/:id"
            element={
              <LazyRoute>
                <MediaDetailPage />
              </LazyRoute>
            }
          />
          <Route
            path="projects"
            element={
              <LazyRoute>
                <AdminProjectsPage />
              </LazyRoute>
            }
          />
          <Route
            path="projects/create"
            element={
              <LazyRoute>
                <AdminProjectFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="projects/:id/edit"
            element={
              <LazyRoute>
                <AdminProjectFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="services"
            element={
              <LazyRoute>
                <AdminServicesPage />
              </LazyRoute>
            }
          />
          <Route
            path="services/create"
            element={
              <LazyRoute>
                <AdminServiceFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="services/:id/edit"
            element={
              <LazyRoute>
                <AdminServiceFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="skills"
            element={
              <LazyRoute>
                <AdminSkillsPage />
              </LazyRoute>
            }
          />
          <Route
            path="skills/create"
            element={
              <LazyRoute>
                <AdminSkillFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="skills/:id/edit"
            element={
              <LazyRoute>
                <AdminSkillFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="skill-categories"
            element={
              <LazyRoute>
                <AdminSkillCategoriesPage />
              </LazyRoute>
            }
          />
          <Route
            path="experience"
            element={
              <LazyRoute>
                <AdminExperiencePage />
              </LazyRoute>
            }
          />
          <Route
            path="experience/create"
            element={
              <LazyRoute>
                <AdminExperienceFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="experience/:id/edit"
            element={
              <LazyRoute>
                <AdminExperienceFormPage />
              </LazyRoute>
            }
          />
          <Route
            path="profile"
            element={
              <LazyRoute>
                <AdminProfilePage />
              </LazyRoute>
            }
          />
          <Route
            path="settings"
            element={
              <LazyRoute>
                <AdminSettingsPage />
              </LazyRoute>
            }
          />
          <Route
            path="settings/seo"
            element={
              <LazyRoute>
                <AdminSeoPage />
              </LazyRoute>
            }
          />
          <Route
            path="account"
            element={
              <LazyRoute>
                <AdminAccountPage />
              </LazyRoute>
            }
          />
          <Route
            path="*"
            element={
              <LazyRoute>
                <AdminNotFoundPage />
              </LazyRoute>
            }
          />
        </Route>
      </Routes>
    </AdminAuthProvider>
  )
}
