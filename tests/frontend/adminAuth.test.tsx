import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/providers'
import { AdminRoutes } from '@/features/admin/AdminRoutes'
import {
  AdminApiError,
  ADMIN_UNAUTHORIZED_EVENT,
  clearCsrfToken,
} from '@/features/admin/api/client'

const mocks = vi.hoisted(() => ({
  me: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  getDashboard: vi.fn(),
  listMessages: vi.fn(),
  getMessage: vi.fn(),
  updateMessageStatus: vi.fn(),
}))

vi.mock('@/features/admin/auth/services/authService', () => ({
  authService: {
    me: mocks.me,
    login: mocks.login,
    logout: mocks.logout,
    fetchCsrf: vi.fn(),
  },
}))

vi.mock('@/features/admin/dashboard/services/dashboardService', () => ({
  getDashboard: mocks.getDashboard,
}))

vi.mock('@/features/admin/messages/services/messagesService', () => ({
  listMessages: mocks.listMessages,
  getMessage: mocks.getMessage,
  updateMessageStatus: mocks.updateMessageStatus,
}))

const admin = {
  id: 1,
  name: 'Site Admin',
  email: 'admin@example.test',
  role: 'admin',
  lastLoginAt: null,
  createdAt: '2026-01-01 00:00:00',
}

const emptyDashboard = {
  counts: { total: 0, new: 0, read: 0, archived: 0 },
  statusDistribution: [
    { status: 'new' as const, count: 0, percentage: 0 },
    { status: 'read' as const, count: 0, percentage: 0 },
    { status: 'archived' as const, count: 0, percentage: 0 },
  ],
  recentMessages: [],
  latestInquiryAt: null,
}

function renderAdmin(path: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/*" element={<AdminRoutes />} />
          <Route path="*" element={<div>Public site</div>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Admin authentication routing', () => {
  beforeEach(() => {
    clearCsrfToken()
    vi.stubEnv('VITE_CONTACT_MODE', 'api')
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.test')
    mocks.me.mockReset()
    mocks.login.mockReset()
    mocks.logout.mockReset()
    mocks.getDashboard.mockReset()
    mocks.listMessages.mockReset()
    mocks.me.mockRejectedValue(
      new AdminApiError('unauthenticated', 'Authentication is required.', 401),
    )
    mocks.getDashboard.mockResolvedValue(emptyDashboard)
    mocks.login.mockResolvedValue({ admin, csrfToken: 'csrf-token' })
    mocks.logout.mockResolvedValue(undefined)
  })

  it('redirects unauthenticated users from protected pages to the login screen', async () => {
    renderAdmin('/admin/dashboard')

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Overview' })).not.toBeInTheDocument()
  })

  it('redirects /admin to the login screen when unauthenticated', async () => {
    renderAdmin('/admin')

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('redirects /admin to the dashboard when authenticated', async () => {
    mocks.me.mockResolvedValue(admin)
    renderAdmin('/admin')

    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument()
    expect(mocks.getDashboard).toHaveBeenCalled()
  })

  it('redirects authenticated users away from the login page', async () => {
    mocks.me.mockResolvedValue(admin)
    renderAdmin('/admin/login')

    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument()
  })

  it('signs in with the entered credentials and opens the dashboard', async () => {
    const user = userEvent.setup()
    renderAdmin('/admin/login')

    await screen.findByRole('heading', { name: 'Sign in' })
    await user.type(screen.getByLabelText(/email address/i), 'admin@example.test')
    await user.type(screen.getByLabelText(/^password$/i), 'CorrectHorseBatteryStaple!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(mocks.login).toHaveBeenCalledWith('admin@example.test', 'CorrectHorseBatteryStaple!')
    })
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument()
  })

  it('shows the generic invalid-credentials error from the API', async () => {
    const user = userEvent.setup()
    mocks.login.mockRejectedValue(
      new AdminApiError('invalid_credentials', 'The email address or password is incorrect.', 401),
    )
    renderAdmin('/admin/login')

    await screen.findByRole('heading', { name: 'Sign in' })
    await user.type(screen.getByLabelText(/email address/i), 'admin@example.test')
    await user.type(screen.getByLabelText(/^password$/i), 'wrong-password')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The email address or password is incorrect.',
    )
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('shows how long to wait after too many sign-in attempts', async () => {
    const user = userEvent.setup()
    mocks.login.mockRejectedValue(
      new AdminApiError('rate_limited', 'Too many requests. Please try again later.', 429, {}, 120),
    )
    renderAdmin('/admin/login')

    await screen.findByRole('heading', { name: 'Sign in' })
    await user.type(screen.getByLabelText(/email address/i), 'admin@example.test')
    await user.type(screen.getByLabelText(/^password$/i), 'wrong-password')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many sign-in attempts. Please try again in 120 seconds.',
    )
  })

  it('returns to login with an expiry notice after an unauthorized event', async () => {
    mocks.me.mockResolvedValue(admin)
    renderAdmin('/admin/dashboard')
    await screen.findByRole('heading', { name: 'Overview' })

    act(() => {
      window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT))
    })

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByText(/your session has expired/i)).toBeInTheDocument()
  })

  it('logs out and returns to the login screen', async () => {
    const user = userEvent.setup()
    mocks.me.mockResolvedValue(admin)
    renderAdmin('/admin/dashboard')
    await screen.findByRole('heading', { name: 'Overview' })

    const logoutButtons = screen.getAllByRole('button', { name: 'Logout' })
    await user.click(logoutButtons[0] as HTMLElement)

    await waitFor(() => expect(mocks.logout).toHaveBeenCalled())
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('explains that administration is unavailable in static mode', async () => {
    vi.stubEnv('VITE_CONTACT_MODE', 'mailto')
    vi.stubEnv('VITE_API_BASE_URL', '')
    renderAdmin('/admin/login')

    expect(
      await screen.findByText(/administration is unavailable in this static deployment/i),
    ).toBeInTheDocument()
    expect(mocks.me).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /sign in/i })).not.toBeInTheDocument()
  })

  it('also blocks protected admin pages in static mode', async () => {
    vi.stubEnv('VITE_CONTACT_MODE', 'mailto')
    vi.stubEnv('VITE_API_BASE_URL', '')
    renderAdmin('/admin/dashboard')

    expect(
      await screen.findByText(/administration is unavailable in this static deployment/i),
    ).toBeInTheDocument()
    expect(mocks.getDashboard).not.toHaveBeenCalled()
  })
})
