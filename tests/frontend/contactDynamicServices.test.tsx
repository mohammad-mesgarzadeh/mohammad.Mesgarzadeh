import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PortfolioContentProvider } from '@/features/portfolio/PortfolioContentProvider'
import { ContactPage } from '@/features/contact/ContactPage'

const mocks = vi.hoisted(() => ({ loadPortfolio: vi.fn() }))

vi.mock('@/features/portfolio/contentSource', () => ({
  loadPortfolioSnapshot: mocks.loadPortfolio,
  resolvePortfolioAssetUrl: (url: string) => url,
}))

vi.mock('@/features/portfolio/siteContentSource', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/portfolio/siteContentSource')>()
  return { ...actual, loadSiteSnapshot: vi.fn().mockResolvedValue(actual.defaultSiteSnapshot()) }
})

function snapshot(
  services: {
    id: string
    number: string
    title: string
    summary: string
    deliverables: string[]
    relatedProjectSlugs: string[]
  }[],
) {
  return {
    projects: [],
    projectCategories: [],
    services,
    skillGroups: [],
    skillCategories: [],
    experiences: [],
  }
}

function renderContact() {
  return render(
    <MemoryRouter>
      <PortfolioContentProvider>
        <ContactPage />
      </PortfolioContentProvider>
    </MemoryRouter>,
  )
}

describe('dynamic contact service integration', () => {
  beforeEach(() => {
    mocks.loadPortfolio.mockReset()
    vi.stubEnv('VITE_CONTACT_MODE', '')
  })

  it('populates service options from active CMS services and uses them in mailto mode', async () => {
    mocks.loadPortfolio.mockResolvedValue(
      snapshot([
        {
          id: 'website-development',
          number: '01',
          title: 'Website Development',
          summary: 'Websites',
          deliverables: [],
          relatedProjectSlugs: [],
        },
        {
          id: 'content-strategy',
          number: '04',
          title: 'Content Strategy',
          summary: 'Content',
          deliverables: [],
          relatedProjectSlugs: [],
        },
      ]),
    )
    const user = userEvent.setup()
    let clickedHref = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clickedHref = this.href
    })
    renderContact()

    const select = await screen.findByLabelText(/service/i)
    expect(screen.getByRole('option', { name: 'Content Strategy' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Website Development' })).toBeInTheDocument()

    await user.type(screen.getByLabelText(/your name/i), 'Ada Lovelace')
    await user.type(screen.getByLabelText(/^email/i), 'ada@example.com')
    await user.selectOptions(select, 'content-strategy')
    await user.type(screen.getByLabelText(/subject/i), 'Content planning')
    await user.type(
      screen.getByLabelText(/project details/i),
      'I would like to discuss a content project.',
    )
    await user.click(screen.getByRole('button', { name: /open email draft/i }))
    expect(decodeURIComponent(clickedHref)).toContain('Service: Content Strategy')
  })

  it('submits the dynamically selected service in API contact mode', async () => {
    vi.stubEnv('VITE_CONTACT_MODE', 'api')
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.test')
    mocks.loadPortfolio.mockResolvedValue(
      snapshot([
        {
          id: 'website-development',
          number: '01',
          title: 'Website Development',
          summary: 'Websites',
          deliverables: [],
          relatedProjectSlugs: [],
        },
        {
          id: 'content-strategy',
          number: '04',
          title: 'Content Strategy',
          summary: 'Content',
          deliverables: [],
          relatedProjectSlugs: [],
        },
      ]),
    )
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        data: {
          status: 'received',
          message: 'Thanks — received.',
          inquiry: { id: 1, status: 'new' },
        },
      }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderContact()

    await screen.findByRole('option', { name: 'Content Strategy' })
    await user.type(screen.getByLabelText(/your name/i), 'Ada Lovelace')
    await user.type(screen.getByLabelText(/^email/i), 'ada@example.com')
    await user.selectOptions(screen.getByLabelText(/service/i), 'content-strategy')
    await user.type(screen.getByLabelText(/subject/i), 'Content planning')
    await user.type(
      screen.getByLabelText(/project details/i),
      'I would like to discuss a content project.',
    )
    await user.click(screen.getByRole('button', { name: /send inquiry/i }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    const body = JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string) as {
      service: string
    }
    expect(body.service).toBe('content-strategy')
  })

  it('shows a clear unavailable state when no active services exist', async () => {
    mocks.loadPortfolio.mockResolvedValue(snapshot([]))
    renderContact()
    expect(await screen.findByText('No active services are available.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /send inquiry/i })).not.toBeInTheDocument()
  })

  it('shows a retryable error state when the service list cannot be loaded', async () => {
    mocks.loadPortfolio
      .mockRejectedValueOnce(new Error('Service unavailable'))
      .mockResolvedValueOnce(
        snapshot([
          {
            id: 'website-development',
            number: '01',
            title: 'Website Development',
            summary: 'Websites',
            deliverables: [],
            relatedProjectSlugs: [],
          },
        ]),
      )
    const user = userEvent.setup()
    renderContact()
    expect(await screen.findByText('We could not load the service list.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('option', { name: 'Website Development' })).toBeInTheDocument()
  })
})
