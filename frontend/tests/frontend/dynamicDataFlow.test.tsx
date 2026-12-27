import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/app/App'
import i18n, { applyDocumentLocale } from '@/i18n'
import { setCsrfToken } from '@/features/admin/api/client'

function jsonResponse(data: unknown): Response {
  return new Response(JSON.stringify({ success: true, data, meta: { requestId: 'req-test' } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

const projectFixture = {
  slug: 'from-api-project',
  sourceSlug: 'from-api-project',
  title: 'Database Backed Project',
  description: 'Loaded from the PHP API.',
  category: 'applications',
  featured: true,
  features: ['Loaded from MySQL'],
  technologies: ['React'],
  link: 'https://example.test/project',
  linkKind: 'live' as const,
  image: 'portfolio/project.webp',
  imageAlt: 'Project image',
  imageWidth: 1200,
  imageHeight: 800,
  accent: 'terracotta' as const,
  language: 'en' as const,
  translationAvailable: true,
}

describe('dynamic API data flow', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState({}, '', '/projects')
    applyDocumentLocale('en')
    void i18n.changeLanguage('en')
    setCsrfToken('')
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8080')
    vi.stubEnv('VITE_BLOG_MODE', 'api')
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    window.localStorage.clear()
    applyDocumentLocale('en')
    void i18n.changeLanguage('en')
  })

  it('loads projects from the PHP API instead of static or hardcoded data', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void init
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/api/projects')) {
        return jsonResponse({
          locale: 'en',
          projects: [projectFixture],
          categories: [
            { id: 'applications', label: 'Web applications', shortLabel: 'Applications' },
          ],
        })
      }
      if (url.includes('/api/services')) {
        return jsonResponse({ locale: 'en', services: [] })
      }
      if (url.includes('/api/skills')) {
        return jsonResponse({ locale: 'en', groups: [], skills: [] })
      }
      if (url.includes('/api/skill-categories')) {
        return jsonResponse({ locale: 'en', categories: [] })
      }
      if (url.includes('/api/experiences')) {
        return jsonResponse({ locale: 'en', experiences: [] })
      }
      if (url.includes('/api/profile/public')) {
        return jsonResponse({
          locale: 'en',
          profile: {
            fullName: 'API Profile',
            professionalTitle: 'Frontend Developer',
            shortBio: 'API supplied short bio',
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
          locale: 'en',
          identity: {
            websiteName: 'API Site',
            websiteDescription: 'API supplied site description',
            logoUrl: null,
            faviconUrl: null,
            footerDescription: null,
            footerLinks: [],
            copyrightText: null,
            publicContactEmail: null,
          },
          seo: {
            defaultTitle: 'API Site',
            defaultDescription: 'API supplied description',
            ogImageUrl: null,
            ogSiteName: 'API Site',
            twitterCard: 'summary_large_image',
            canonicalOrigin: 'https://example.test',
            indexable: true,
          },
          socialLinks: [],
        })
      }
      return jsonResponse({})
    })
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Database Backed Project' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled()
    })
    const projectCall = fetchMock.mock.calls
      .map(([input, init]) => ({
        url: typeof input === 'string' ? input : input.toString(),
        init,
      }))
      .find((call) => call.url.endsWith('/api/projects'))
    expect(projectCall).toBeDefined()
    expect(projectCall?.url).toBe('http://localhost:8080/api/projects')
    expect((projectCall?.init as RequestInit | undefined)?.headers).toMatchObject({
      'X-Locale': 'en',
    })
  })

  it('surfaces API failures instead of showing a successful empty state', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )

    render(<App />)

    expect(await screen.findByText('Projects are unavailable')).toBeInTheDocument()
    expect(screen.queryByText(/No published projects/)).not.toBeInTheDocument()
  })
})
