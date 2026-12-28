import type { ComponentType } from 'react'

type ChunkLoader = () => Promise<{ default: ComponentType<Record<string, never>> }>

export const publicRouteLoaders = {
  admin: () =>
    import('@/features/admin/AdminRoutes').then((module) => ({ default: module.AdminRoutes })),
  about: () =>
    import('@/features/about/AboutPage').then((module) => ({ default: module.AboutPage })),
  services: () =>
    import('@/features/services/ServicesPage').then((module) => ({ default: module.ServicesPage })),
  projects: () =>
    import('@/features/projects/ProjectsPage').then((module) => ({ default: module.ProjectsPage })),
  projectDetail: () =>
    import('@/features/projects/ProjectDetailPage').then((module) => ({
      default: module.ProjectDetailPage,
    })),
  blog: () => import('@/features/blog/BlogPage').then((module) => ({ default: module.BlogPage })),
  blogDetail: () =>
    import('@/features/blog/BlogDetailPage').then((module) => ({ default: module.BlogDetailPage })),
  contact: () =>
    import('@/features/contact/ContactPage').then((module) => ({ default: module.ContactPage })),
  notFound: () =>
    import('@/features/not-found/NotFoundPage').then((module) => ({
      default: module.NotFoundPage,
    })),
} satisfies Record<string, ChunkLoader>

export const adminPageLoaders = {
  login: () =>
    import('@/features/admin/auth/pages/AdminLoginPage').then((module) => ({
      default: module.AdminLoginPage,
    })),
  dashboard: () =>
    import('@/features/admin/dashboard/pages/DashboardPage').then((module) => ({
      default: module.DashboardPage,
    })),
  messages: () =>
    import('@/features/admin/messages/pages/MessagesPage').then((module) => ({
      default: module.MessagesPage,
    })),
  messageDetail: () =>
    import('@/features/admin/messages/pages/MessageDetailPage').then((module) => ({
      default: module.MessageDetailPage,
    })),
  posts: () =>
    import('@/features/admin/blog/pages/AdminPostsPage').then((module) => ({
      default: module.AdminPostsPage,
    })),
  postForm: () =>
    import('@/features/admin/blog/pages/AdminPostFormPage').then((module) => ({
      default: module.AdminPostFormPage,
    })),
  postPreview: () =>
    import('@/features/admin/blog/pages/AdminPostPreviewPage').then((module) => ({
      default: module.AdminPostPreviewPage,
    })),
  categories: () =>
    import('@/features/admin/blog/pages/AdminCategoriesPage').then((module) => ({
      default: module.AdminCategoriesPage,
    })),
  tags: () =>
    import('@/features/admin/blog/pages/AdminTagsPage').then((module) => ({
      default: module.AdminTagsPage,
    })),
  media: () =>
    import('@/features/admin/media/pages/MediaLibraryPage').then((module) => ({
      default: module.MediaLibraryPage,
    })),
  mediaDetail: () =>
    import('@/features/admin/media/pages/MediaDetailPage').then((module) => ({
      default: module.MediaDetailPage,
    })),
  projects: () =>
    import('@/features/admin/portfolio/pages/AdminProjectsPage').then((module) => ({
      default: module.AdminProjectsPage,
    })),
  projectForm: () =>
    import('@/features/admin/portfolio/pages/AdminProjectFormPage').then((module) => ({
      default: module.AdminProjectFormPage,
    })),
  services: () =>
    import('@/features/admin/portfolio/pages/AdminServicesPage').then((module) => ({
      default: module.AdminServicesPage,
    })),
  serviceForm: () =>
    import('@/features/admin/portfolio/pages/AdminServiceFormPage').then((module) => ({
      default: module.AdminServiceFormPage,
    })),
  skills: () =>
    import('@/features/admin/portfolio/pages/AdminSkillsPage').then((module) => ({
      default: module.AdminSkillsPage,
    })),
  skillForm: () =>
    import('@/features/admin/portfolio/pages/AdminSkillFormPage').then((module) => ({
      default: module.AdminSkillFormPage,
    })),
  skillCategories: () =>
    import('@/features/admin/portfolio/pages/AdminSkillCategoriesPage').then((module) => ({
      default: module.AdminSkillCategoriesPage,
    })),
  experience: () =>
    import('@/features/admin/portfolio/pages/AdminExperiencePage').then((module) => ({
      default: module.AdminExperiencePage,
    })),
  experienceForm: () =>
    import('@/features/admin/portfolio/pages/AdminExperienceFormPage').then((module) => ({
      default: module.AdminExperienceFormPage,
    })),
  profile: () =>
    import('@/features/admin/site/pages/AdminProfilePage').then((module) => ({
      default: module.AdminProfilePage,
    })),
  settings: () =>
    import('@/features/admin/site/pages/AdminSettingsPage').then((module) => ({
      default: module.AdminSettingsPage,
    })),
  seo: () =>
    import('@/features/admin/site/pages/AdminSeoPage').then((module) => ({
      default: module.AdminSeoPage,
    })),
  account: () =>
    import('@/features/admin/site/pages/AdminAccountPage').then((module) => ({
      default: module.AdminAccountPage,
    })),
  notFound: () =>
    import('@/features/admin/layout/AdminNotFoundPage').then((module) => ({
      default: module.AdminNotFoundPage,
    })),
} satisfies Record<string, ChunkLoader>

type PublicRouteKey = keyof typeof publicRouteLoaders
type AdminRouteKey = keyof typeof adminPageLoaders

const publicPathMap: Record<string, PublicRouteKey> = {
  '/about': 'about',
  '/services': 'services',
  '/projects': 'projects',
  '/blog': 'blog',
  '/contact': 'contact',
}

function normalizeLocalePath(pathname: string): string {
  const withoutLocale = pathname.replace(/^\/fa(?=\/|$)/, '') || '/'
  return withoutLocale.length > 1 ? withoutLocale.replace(/\/+$/, '') : withoutLocale
}

export function prefetchPublicRoute(pathname: string): void {
  const path = normalizeLocalePath(pathname)
  let key: PublicRouteKey | undefined = publicPathMap[path]
  if (!key) {
    if (/^\/projects\/[^/]+$/.test(path)) key = 'projectDetail'
    else if (/^\/blog\/[^/]+$/.test(path)) key = 'blogDetail'
  }
  if (key) {
    void publicRouteLoaders[key]().catch(() => {})
  }
}

function resolveAdminKey(pathname: string): AdminRouteKey {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/admin/login') return 'login'
  if (path === '/admin' || path === '/admin/dashboard') return 'dashboard'
  if (/^\/admin\/messages\/[^/]+$/.test(path)) return 'messageDetail'
  if (path === '/admin/messages') return 'messages'
  if (path === '/admin/posts/create' || /^\/admin\/posts\/[^/]+\/edit$/.test(path))
    return 'postForm'
  if (/^\/admin\/posts\/[^/]+\/preview$/.test(path)) return 'postPreview'
  if (path === '/admin/posts') return 'posts'
  if (path === '/admin/categories') return 'categories'
  if (path === '/admin/tags') return 'tags'
  if (/^\/admin\/media\/[^/]+$/.test(path)) return 'mediaDetail'
  if (path === '/admin/media') return 'media'
  if (path === '/admin/projects/create' || /^\/admin\/projects\/[^/]+\/edit$/.test(path))
    return 'projectForm'
  if (path === '/admin/projects') return 'projects'
  if (path === '/admin/services/create' || /^\/admin\/services\/[^/]+\/edit$/.test(path))
    return 'serviceForm'
  if (path === '/admin/services') return 'services'
  if (path === '/admin/skills/create' || /^\/admin\/skills\/[^/]+\/edit$/.test(path))
    return 'skillForm'
  if (path === '/admin/skills') return 'skills'
  if (path === '/admin/skill-categories') return 'skillCategories'
  if (path === '/admin/experience/create' || /^\/admin\/experience\/[^/]+\/edit$/.test(path))
    return 'experienceForm'
  if (path === '/admin/experience') return 'experience'
  if (path === '/admin/profile') return 'profile'
  if (path === '/admin/settings/seo') return 'seo'
  if (path === '/admin/settings') return 'settings'
  if (path === '/admin/account') return 'account'
  return 'notFound'
}

export function prefetchAdminRoute(pathname: string): void {
  const key = resolveAdminKey(pathname)
  void adminPageLoaders[key]().catch(() => {})
}
