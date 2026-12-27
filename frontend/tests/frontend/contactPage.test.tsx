import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ContactPage } from '@/features/contact/ContactPage'

function mockResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response
}

const successfulResponse = () =>
  mockResponse(201, {
    success: true,
    data: {
      status: 'received',
      message: 'Thanks — your inquiry has been received.',
      inquiry: { id: 12, status: 'new' },
    },
    meta: { requestId: 'req-1' },
  })

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/your name/i), 'Ada Lovelace')
  await user.type(screen.getByLabelText(/^email/i), 'ada@example.com')
  await user.selectOptions(screen.getByLabelText(/service/i), 'website-development')
  await user.type(screen.getByLabelText(/budget/i), 'Flexible')
  await user.type(screen.getByLabelText(/subject/i), 'New portfolio website')
  await user.type(
    screen.getByLabelText(/project details/i),
    'I would like to discuss a new portfolio website project.',
  )
}

async function enableApiMode() {
  vi.stubEnv('VITE_CONTACT_MODE', 'api')
  vi.stubEnv('VITE_API_BASE_URL', 'http://api.test')
}

describe('ContactPage mailto mode', () => {
  it('remains the default and opens a prepared mailto draft honestly', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    let clickedHref = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clickedHref = this.href
    })

    render(<ContactPage />)
    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /open email draft/i }))

    expect(fetchMock).not.toHaveBeenCalled()
    expect(clickedHref).toMatch(/^mailto:m_mesgarzade@yahoo\.com\?subject=/)
    const decoded = decodeURIComponent(clickedHref)
    expect(decoded).toContain('Service: Website Development')
    expect(decoded).toContain('Budget: Flexible')
    expect(screen.getByRole('status')).toHaveTextContent(/your email app should open/i)
    expect(screen.getByRole('status')).not.toHaveTextContent(/stored|received/i)
  })

  it('shows existing validation errors and focuses the first invalid field', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<ContactPage />)

    await user.click(screen.getByRole('button', { name: /open email draft/i }))

    expect(screen.getByText('Please enter your name.')).toBeInTheDocument()
    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Please select a service.')).toBeInTheDocument()
    expect(screen.getByText('Please enter a subject.')).toBeInTheDocument()
    expect(screen.getByText(/at least 10 characters/i)).toBeInTheDocument()
    expect(document.getElementById('name')).toHaveFocus()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('')
  })
})

describe('ContactPage API mode', () => {
  it('submits the expected payload and only shows success after confirmation', async () => {
    await enableApiMode()
    const user = userEvent.setup()
    const fetchMock = vi.fn(async () => successfulResponse())
    vi.stubGlobal('fetch', fetchMock)
    render(<ContactPage />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /send inquiry/i }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://api.test/api/contact')
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      subject: 'New portfolio website',
      service: 'website-development',
      budget: 'Flexible',
      message: 'I would like to discuss a new portfolio website project.',
      website: '',
    })

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Thanks — your inquiry has been received.',
      ),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/your name/i)).toHaveValue('')
  })

  it('shows errors, preserves values, and never shows false success on failure', async () => {
    await enableApiMode()
    const user = userEvent.setup()
    const fetchMock = vi.fn(async () =>
      mockResponse(500, {
        success: false,
        error: { code: 'server_error', message: 'Service temporarily unavailable.' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    render(<ContactPage />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /send inquiry/i }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Service temporarily unavailable.'),
    )
    expect(screen.getByRole('status')).toHaveTextContent('')
    expect(screen.getByLabelText(/your name/i)).toHaveValue('Ada Lovelace')
    expect(screen.getByLabelText(/^email/i)).toHaveValue('ada@example.com')
    expect(screen.getByLabelText(/service/i)).toHaveValue('website-development')
    expect(screen.getByLabelText(/budget/i)).toHaveValue('Flexible')
    expect(screen.getByLabelText(/subject/i)).toHaveValue('New portfolio website')
    expect(screen.getByLabelText(/project details/i)).toHaveValue(
      'I would like to discuss a new portfolio website project.',
    )
    expect(screen.getByRole('button', { name: /send inquiry/i })).toBeEnabled()
  })

  it('validates before sending and preserves entered values', async () => {
    await enableApiMode()
    const user = userEvent.setup()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<ContactPage />)

    await user.type(screen.getByLabelText(/your name/i), 'Ada Lovelace')
    await user.type(screen.getByLabelText(/^email/i), 'not-an-email')
    await user.selectOptions(screen.getByLabelText(/service/i), 'website-development')
    await user.type(screen.getByLabelText(/subject/i), 'New portfolio website')
    await user.type(
      screen.getByLabelText(/project details/i),
      'A sufficiently long project message.',
    )
    await user.click(screen.getByRole('button', { name: /send inquiry/i }))

    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument()
    expect(document.getElementById('email')).toHaveFocus()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('')
    expect(screen.getByLabelText(/your name/i)).toHaveValue('Ada Lovelace')
    expect(screen.getByLabelText(/project details/i)).toHaveValue(
      'A sufficiently long project message.',
    )
  })

  it('maps server validation errors to fields and focuses the first error', async () => {
    await enableApiMode()
    const user = userEvent.setup()
    const fetchMock = vi.fn(async () =>
      mockResponse(422, {
        success: false,
        error: {
          code: 'validation_failed',
          message: 'Please correct the highlighted fields.',
          fields: {
            email: 'Please enter a valid email address.',
            subject: 'Subject must be between 3 and 200 characters.',
          },
        },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    render(<ContactPage />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /send inquiry/i }))

    await waitFor(() =>
      expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument(),
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Please correct the highlighted fields.')
    expect(document.getElementById('email')).toHaveFocus()
    expect(screen.getByLabelText(/your name/i)).toHaveValue('Ada Lovelace')
  })

  it('prevents duplicate submissions while a request is pending', async () => {
    await enableApiMode()
    const user = userEvent.setup()
    let resolveRequest!: (response: Response) => void
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveRequest = resolve
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
    render(<ContactPage />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /send inquiry/i }))

    const pendingButton = await screen.findByRole('button', { name: /sending inquiry/i })
    expect(pendingButton).toBeDisabled()

    const form = pendingButton.closest('form')
    expect(form).not.toBeNull()
    expect(form).toHaveAttribute('aria-busy', 'true')
    fireEvent.submit(form as HTMLFormElement)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    resolveRequest(successfulResponse())
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Thanks — your inquiry has been received.',
      ),
    )
    expect(screen.getByRole('button', { name: /send inquiry/i })).toBeEnabled()
  })
})
