import { Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ThemeProvider } from '@/app/providers'
import { ScrollToTop } from '@/app/ScrollToTop'
import { ScrollProgress } from '@/components/motion/ScrollProgress'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { AdminShellSkeleton, PageSkeleton } from '@/components/layout/LoadingSkeletons'
import { RouteErrorBoundary } from '@/components/layout/RouteErrorBoundary'
import { LocaleProvider } from '@/i18n/LocaleProvider'
import { lazyWithRetry } from '@/lib/lazyWithRetry'
import { publicRouteLoaders } from '@/lib/routeModules'
import { HomePage } from '@/features/home/HomePage'
import { PortfolioContentProvider } from '@/features/portfolio/PortfolioContentProvider'

const AdminRoutes = lazyWithRetry(publicRouteLoaders.admin, 'admin-routes')
const AboutPage = lazyWithRetry(publicRouteLoaders.about, 'about')
const BlogDetailPage = lazyWithRetry(publicRouteLoaders.blogDetail, 'blog-detail')
const BlogPage = lazyWithRetry(publicRouteLoaders.blog, 'blog')
const ContactPage = lazyWithRetry(publicRouteLoaders.contact, 'contact')
const NotFoundPage = lazyWithRetry(publicRouteLoaders.notFound, 'not-found')
const ProjectDetailPage = lazyWithRetry(publicRouteLoaders.projectDetail, 'project-detail')
const ProjectsPage = lazyWithRetry(publicRouteLoaders.projects, 'projects')
const ServicesPage = lazyWithRetry(publicRouteLoaders.services, 'services')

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
  const location = useLocation()
  const hasMountedRef = useRef(false)

  useEffect(() => {
    hasMountedRef.current = true
  }, [])

  return (
    <PortfolioContentProvider>
      <div id="top" className="flex min-h-screen flex-col bg-paper text-ink">
        <ScrollProgress />
        <SkipLink />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="min-h-screen flex-1 focus:outline-none">
          <div key={location.pathname} className={hasMountedRef.current ? 'page-enter' : ''}>
            <RouteErrorBoundary scope="public">
              <Suspense fallback={<PageSkeleton />}>
                <Outlet />
              </Suspense>
            </RouteErrorBoundary>
          </div>
        </main>
        <SiteFooter />
      </div>
    </PortfolioContentProvider>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter basename={getRouterBasename()}>
        <LocaleProvider>
          <ScrollToTop />
          <Routes>
            <Route
              path="/admin/*"
              element={
                <RouteErrorBoundary scope="admin">
                  <Suspense fallback={<AdminShellSkeleton />}>
                    <AdminRoutes />
                  </Suspense>
                </RouteErrorBoundary>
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
