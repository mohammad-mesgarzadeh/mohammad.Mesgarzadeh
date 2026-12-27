import { BrowserRouter, Outlet, Route, Routes } from 'react-router'
import { ThemeProvider } from '@/app/providers'
import { ScrollToTop } from '@/app/ScrollToTop'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { AdminRoutes } from '@/features/admin/AdminRoutes'
import { AboutPage } from '@/features/about/AboutPage'
import { BlogDetailPage } from '@/features/blog/BlogDetailPage'
import { BlogPage } from '@/features/blog/BlogPage'
import { ContactPage } from '@/features/contact/ContactPage'
import { HomePage } from '@/features/home/HomePage'
import { NotFoundPage } from '@/features/not-found/NotFoundPage'
import { PortfolioContentProvider } from '@/features/portfolio/PortfolioContentProvider'
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage'
import { ProjectsPage } from '@/features/projects/ProjectsPage'
import { ServicesPage } from '@/features/services/ServicesPage'

function getRouterBasename(): string | undefined {
  const base = import.meta.env.BASE_URL
  if (!base || base === '/') {
    return undefined
  }
  return base.replace(/\/+$/, '')
}

function SkipLink() {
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
      Skip to content
    </a>
  )
}

function PublicLayout() {
  return (
    <PortfolioContentProvider>
      <div id="top" className="flex min-h-screen flex-col bg-paper text-ink">
        <SkipLink />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          <Outlet />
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
        <ScrollToTop />
        <Routes>
          <Route path="/admin/*" element={<AdminRoutes />} />
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:slug" element={<ProjectDetailPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
