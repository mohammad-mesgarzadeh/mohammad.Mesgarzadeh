import { lazy, Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ThemeProvider } from '@/app/providers'
import { ScrollToTop } from '@/app/ScrollToTop'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { LocaleProvider } from '@/i18n/LocaleProvider'
const AdminRoutes = lazy(() =>
  import('@/features/admin/AdminRoutes').then((module) => ({ default: module.AdminRoutes })),
)
const AboutPage = lazy(() =>
  import('@/features/about/AboutPage').then((module) => ({ default: module.AboutPage })),
)
const BlogDetailPage = lazy(() =>
  import('@/features/blog/BlogDetailPage').then((module) => ({ default: module.BlogDetailPage })),
)
const BlogPage = lazy(() =>
  import('@/features/blog/BlogPage').then((module) => ({ default: module.BlogPage })),
)
const ContactPage = lazy(() =>
  import('@/features/contact/ContactPage').then((module) => ({ default: module.ContactPage })),
)
const NotFoundPage = lazy(() =>
  import('@/features/not-found/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
)
const ProjectDetailPage = lazy(() =>
  import('@/features/projects/ProjectDetailPage').then((module) => ({
    default: module.ProjectDetailPage,
  })),
)
const ProjectsPage = lazy(() =>
  import('@/features/projects/ProjectsPage').then((module) => ({ default: module.ProjectsPage })),
)
const ServicesPage = lazy(() =>
  import('@/features/services/ServicesPage').then((module) => ({ default: module.ServicesPage })),
)
import { HomePage } from '@/features/home/HomePage'
import { PortfolioContentProvider } from '@/features/portfolio/PortfolioContentProvider'

function getRouterBasename(): string | undefined {
  const base = import.meta.env.BASE_URL
  if (!base || base === '/') {
    return undefined
  }
  return base.replace(/\/+$/, '')
}

function SkipLink() {
  const { t } = useTranslation('common')
  return (
    <a
      href="#main"
      className="skip-link"
      onClick={(event) => {
        event.preventDefault()
        const main = document.getElementById('main')
        main?.focus()
        main?.scrollIntoView()
      }}
    >
      {t('skipToContent')}
    </a>
  )
}

function PublicLayout() {
  const { t } = useTranslation('common')
  const location = useLocation()
  const hasMountedRef = useRef(false)

  useEffect(() => {
    hasMountedRef.current = true
  }, [])

  return (
    <PortfolioContentProvider>
      <div id="top" className="flex min-h-screen flex-col bg-paper text-ink">
        <SkipLink />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="min-h-screen flex-1 focus:outline-none">
          <Suspense
            fallback={
              <div role="status" className="px-6 py-20 text-center text-sm text-muted">
                {t('loadingPage')}
              </div>
            }
          >
            <div key={location.pathname} className={hasMountedRef.current ? 'page-enter' : ''}>
              <Outlet />
            </div>
          </Suspense>
        </main>
        <SiteFooter />
      </div>
    </PortfolioContentProvider>
  )
}

export default function App() {
  const { t } = useTranslation('common')
  return (
    <ThemeProvider>
      <BrowserRouter basename={getRouterBasename()}>
        <LocaleProvider>
          <ScrollToTop />
          <Routes>
            <Route
              path="/admin/*"
              element={
                <Suspense
                  fallback={
                    <div
                      role="status"
                      className="grid min-h-screen place-items-center bg-paper text-sm text-muted"
                    >
                      {t('loadingAdmin')}
                    </div>
                  }
                >
                  <AdminRoutes />
                </Suspense>
              }
            />
            <Route path="/fa" element={<PublicLayout />}>
              <Route index element={<HomePage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="services" element={<ServicesPage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="projects/:slug" element={<ProjectDetailPage />} />
              <Route path="blog" element={<BlogPage />} />
              <Route path="blog/:slug" element={<BlogDetailPage />} />
              <Route path="contact" element={<ContactPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:slug" element={<ProjectDetailPage />} />
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/fa/*" element={<NotFoundPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </LocaleProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}
