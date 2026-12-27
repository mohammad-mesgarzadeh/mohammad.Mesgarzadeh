import { useState } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/app/App'
import { ThemeProvider } from '@/app/providers'
import { LocaleProvider } from '@/i18n/LocaleProvider'
import i18n, { applyDocumentLocale } from '@/i18n'
import { AdminLayout } from '@/features/admin/layout/AdminLayout'
import { AdminAuthContext } from '@/features/admin/auth/AdminAuthContext'
import { setCsrfToken } from '@/features/admin/api/client'

function visit(path: string) {
  window.history.replaceState({}, '', path)
}

function jsonResponse(data: unknown): Response {
  return new Response(JSON.stringify({ success: true, data, meta: { requestId: 'req-test' } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

const englishProject = {
  slug: 'vesta-online-fashion-store',
  sourceSlug: 'vesta-online-fashion-store',
  title: 'VESTA — Online Fashion Store',
  description: 'English API description',
  category: 'applications',
  featured: true,
  features: ['English feature'],
  technologies: ['React'],
  link: 'https://example.test/vesta',
  linkKind: 'live' as const,
  image: 'portfolio/vesta.webp',
  imageAlt: 'VESTA',
  imageWidth: 1200,
  imageHeight: 800,
  accent: 'terracotta' as const,
  language: 'en' as const,
  translationAvailable: true,
}

const persianProject = {
  ...englishProject,
  slug: 'vesta-online-fashion-store',
  sourceSlug: 'vesta-online-fashion-store',
  title: 'VESTA — فروشگاه آنلاین مد',
  description: 'توضیح فارسی',
  features: ['ویژگی فارسی'],
  language: 'fa' as const,
}

beforeEach(() => {
  window.localStorage.clear()
  setCsrfToken('')
  applyDocumentLocale('en')
  void i18n.changeLanguage('en')
  vi.stubEnv('VITE_BLOG_MODE', 'static')
  vi.stubEnv('VITE_API_BASE_URL', '')
  vi.stubEnv('VITE_CONTACT_MODE', '')
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  applyDocumentLocale('en')
  void i18n.changeLanguage('en')
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('reactive public language switching', () => {
  it('switches projects English → Persian → English without reloading and without stale content', async () => {
    visit('/projects')
    render(<App />)
    const user = userEvent.setup()

    expect(await screen.findByText('VESTA — Online Fashion Store')).toBeInTheDocument()
    expect(screen.getByText('Filter by type')).toBeInTheDocument()
    expect(screen.getByText('Showing 8 of 8 projects')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')

    await user.click(screen.getByRole('button', { name: /Switch language to Persian/ }))
    await waitFor(() => {
      expect(window.location.pathname).toBe('/fa/projects')
      expect(document.documentElement.lang).toBe('fa')
      expect(document.documentElement.dir).toBe('rtl')
    })
    expect(await screen.findByText('VESTA — فروشگاه آنلاین مد')).toBeInTheDocument()
    expect(screen.getByText('فیلتر بر اساس نوع')).toBeInTheDocument()
    expect(screen.getByText('نمایش ۸ از ۸ پروژه')).toBeInTheDocument()
    expect(screen.queryByText('Filter by type')).not.toBeInTheDocument()
    expect(screen.queryByText('VESTA — Online Fashion Store')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /تغییر زبان به انگلیسی/ }))
    await waitFor(() => {
      expect(window.location.pathname).toBe('/projects')
      expect(document.documentElement.lang).toBe('en')
      expect(document.documentElement.dir).toBe('ltr')
    })
    expect(await screen.findByText('VESTA — Online Fashion Store')).toBeInTheDocument()
    expect(screen.getByText('Filter by type')).toBeInTheDocument()
    expect(screen.queryByText('VESTA — فروشگاه آنلاین مد')).not.toBeInTheDocument()
  })

  it('updates the whole homepage and persists the explicit locale across a remount', async () => {
    visit('/')
    const first = render(<App />)
    const user = userEvent.setup()

    expect(await screen.findByText(/Interfaces built with/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Switch language to Persian/ }))
    await waitFor(() => {
      expect(window.location.pathname).toBe('/fa')
      expect(document.documentElement.lang).toBe('fa')
    })
    expect(await screen.findByText(/رابط‌هایی که/)).toBeInTheDocument()
    expect(screen.getAllByText(/ساخته می‌شوند/).length).toBeGreaterThan(0)
    expect(screen.getAllByText('کاوش').length).toBeGreaterThan(0)
    expect(window.localStorage.getItem('mm-locale')).toBe('fa')

    first.unmount()
    window.history.replaceState({}, '', '/fa')
    render(<App />)
    expect(await screen.findByText(/رابط‌هایی که/)).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('fa')
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('keeps switching repeatedly between English and Persian without leftover labels', async () => {
    visit('/projects')
    render(<App />)
    const user = userEvent.setup()

    await screen.findByText('Filter by type')
    for (let index = 0; index < 2; index += 1) {
      await user.click(screen.getByRole('button', { name: /Switch language to Persian/ }))
      expect(await screen.findByText('فیلتر بر اساس نوع')).toBeInTheDocument()
      expect(await screen.findByText('VESTA — فروشگاه آنلاین مد')).toBeInTheDocument()
      expect(screen.queryByText('Filter by type')).not.toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /تغییر زبان به انگلیسی/ }))
      expect(await screen.findByText('Filter by type')).toBeInTheDocument()
      expect(await screen.findByText('VESTA — Online Fashion Store')).toBeInTheDocument()
      expect(screen.queryByText('فیلتر بر اساس نوع')).not.toBeInTheDocument()
    }
  })
})

describe('language switching in dynamic API mode', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setCsrfToken('')
    applyDocumentLocale('en')
    void i18n.changeLanguage('en')
    vi.stubEnv('VITE_BLOG_MODE', 'api')
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8080')
    vi.stubEnv('VITE_CONTACT_MODE', 'api')
  })

  it('ignores a late English response after switching to Persian', async () => {
    const enProjects = deferred<Response>()
    const faProjects = deferred<Response>()
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      const headers = (init?.headers ?? {}) as Record<string, string>
      const locale = headers['X-Locale'] ?? 'en'
      if (url.includes('/api/projects')) {
        return locale === 'fa' ? faProjects.promise : enProjects.promise
      }
      if (url.includes('/api/services')) {
        return jsonResponse({
          locale,
          services: [
            {
              id: 'website-development',
              number: '01',
              title: locale === 'fa' ? 'توسعه وب‌سایت' : 'Website Development',
              summary: 'summary',
              deliverables: [],
              relatedProjectSlugs: [],
            },
          ],
        })
      }
      if (url.includes('/api/skills')) return jsonResponse({ locale, groups: [], skills: [] })
      if (url.includes('/api/skill-categories')) return jsonResponse({ locale, categories: [] })
      if (url.includes('/api/experiences')) return jsonResponse({ locale, experiences: [] })
      if (url.includes('/api/profile/public')) {
        return jsonResponse({
          locale,
          profile: {
            fullName: 'Test Person',
            professionalTitle: 'Developer',
            shortBio: 'bio',
            biography: null,
            location: 'Iran',
            avatarUrl: null,
            publicEmail: null,
            resumeUrl: null,
          },
        })
      }
      if (url.includes('/api/settings/public')) {
        return jsonResponse({
          locale,
          identity: {
            websiteName: 'Test Site',
            websiteDescription: 'desc',
            logoUrl: null,
            faviconUrl: null,
            footerDescription: null,
            footerLinks: [],
            copyrightText: null,
            publicContactEmail: null,
          },
          seo: {
            defaultTitle: 'Test Site',
            defaultDescription: 'desc',
            ogImageUrl: null,
            ogSiteName: 'Test Site',
            twitterCard: 'summary_large_image',
            canonicalOrigin: 'https://example.test',
            indexable: true,
          },
          socialLinks: [],
        })
      }
      return jsonResponse({
        locale,
        posts: [],
        pagination: {
          page: 1,
          perPage: 9,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    visit('/projects')
    render(<App />)
    const user = userEvent.setup()

    await waitFor(() => {
      const projectCall = fetchMock.mock.calls.find(([input]) =>
        String(input).includes('/api/projects'),
      )
      expect(projectCall).toBeDefined()
    })

    await user.click(screen.getByRole('button', { name: /Switch language to Persian/ }))
    await waitFor(() => expect(window.location.pathname).toBe('/fa/projects'))
    await waitFor(() => {
      const persianCall = fetchMock.mock.calls.find(
        ([input, init]) =>
          String(input).includes('/api/projects') &&
          (init as RequestInit | undefined)?.headers &&
          ((init as RequestInit).headers as Record<string, string>)['X-Locale'] === 'fa',
      )
      expect(persianCall).toBeDefined()
    })

    faProjects.resolve(
      jsonResponse({
        locale: 'fa',
        projects: [persianProject],
        categories: [{ id: 'applications', label: 'اپلیکیشن‌های وب', shortLabel: 'اپلیکیشن‌ها' }],
      }),
    )
    expect(await screen.findByText('VESTA — فروشگاه آنلاین مد')).toBeInTheDocument()

    enProjects.resolve(
      jsonResponse({
        locale: 'en',
        projects: [englishProject],
        categories: [{ id: 'applications', label: 'Web applications', shortLabel: 'Applications' }],
      }),
    )
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.getByText('VESTA — فروشگاه آنلاین مد')).toBeInTheDocument()
    expect(screen.queryByText('VESTA — Online Fashion Store')).not.toBeInTheDocument()
  })
})

describe('admin language switching', () => {
  function AdminProbe() {
    const [value, setValue] = useState('')
    return (
      <input
        aria-label="Draft field"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    )
  }

  it('updates admin chrome immediately and preserves unsaved form state', async () => {
    const authValue = {
      status: 'authenticated' as const,
      admin: {
        id: 1,
        name: 'Test Admin',
        email: 'admin@example.test',
        role: 'admin',
        lastLoginAt: null,
        createdAt: '2026-01-01T00:00:00Z',
      },
      error: null,
      sessionExpired: false,
      login: vi.fn(async () => undefined),
      logout: vi.fn(async () => undefined),
      retryBootstrap: vi.fn(async () => undefined),
      clearSessionExpired: vi.fn(),
    }
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <LocaleProvider>
            <AdminAuthContext.Provider value={authValue}>
              <Routes>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route path="dashboard" element={<AdminProbe />} />
                </Route>
              </Routes>
            </AdminAuthContext.Provider>
          </LocaleProvider>
        </MemoryRouter>
      </ThemeProvider>,
    )
    const user = userEvent.setup()
    const input = screen.getByLabelText('Draft field') as HTMLInputElement
    await user.type(input, 'unsaved draft')
    expect(screen.getAllByText('Overview').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: /Switch language to Persian/ }))
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('fa')
      expect(document.documentElement.dir).toBe('rtl')
    })
    expect(screen.getAllByText('نمای کلی').length).toBeGreaterThan(0)
    expect(screen.getAllByText('مقاله‌ها').length).toBeGreaterThan(0)
    expect((screen.getByLabelText('Draft field') as HTMLInputElement).value).toBe('unsaved draft')
    expect(window.localStorage.getItem('mm-admin-locale')).toBe('fa')

    await user.click(screen.getByRole('button', { name: /تغییر زبان به انگلیسی/ }))
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en')
      expect(document.documentElement.dir).toBe('ltr')
    })
    expect(screen.getAllByText('Overview').length).toBeGreaterThan(0)
    expect((screen.getByLabelText('Draft field') as HTMLInputElement).value).toBe('unsaved draft')
  })
})
