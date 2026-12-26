import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '@/features/admin/dashboard/pages/DashboardPage'
import type { DashboardData } from '@/features/admin/api/types'

const mocks = vi.hoisted(() => ({ getDashboard: vi.fn() }))

vi.mock('@/features/admin/dashboard/services/dashboardService', () => ({
  getDashboard: mocks.getDashboard,
}))

const dashboardData: DashboardData = {
  counts: { total: 12, new: 4, read: 5, archived: 3 },
  statusDistribution: [
    { status: 'new', count: 4, percentage: 33.3 },
    { status: 'read', count: 5, percentage: 41.7 },
    { status: 'archived', count: 3, percentage: 25 },
  ],
  recentMessages: [
    {
      id: 9,
      name: 'Ada Lovelace',
      email: 'ada@example.test',
      subject: 'Website redesign inquiry',
      service: 'website-development',
      status: 'new',
      createdAt: '2026-02-01 09:30:00',
    },
    {
      id: 8,
      name: 'Grace Hopper',
      email: 'grace@example.test',
      subject: 'Dashboard build',
      service: 'web-applications-dashboards',
      status: 'read',
      createdAt: '2026-01-31 12:00:00',
    },
  ],
  latestInquiryAt: '2026-02-01 09:30:00',
}

const emptyDashboard: DashboardData = {
  counts: { total: 0, new: 0, read: 0, archived: 0 },
  statusDistribution: [
    { status: 'new', count: 0, percentage: 0 },
    { status: 'read', count: 0, percentage: 0 },
    { status: 'archived', count: 0, percentage: 0 },
  ],
  recentMessages: [],
  latestInquiryAt: null,
}

function renderDashboard() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
}

describe('Admin dashboard page', () => {
  beforeEach(() => {
    mocks.getDashboard.mockReset()
  })

  it('shows a loading state, then real counts and recent messages', async () => {
    let resolveDashboard: (value: DashboardData) => void = () => undefined
    mocks.getDashboard.mockReturnValue(
      new Promise<DashboardData>((resolve) => {
        resolveDashboard = resolve
      }),
    )
    renderDashboard()

    expect(screen.getByText('Loading dashboard statistics…')).toBeInTheDocument()
    await act(async () => resolveDashboard(dashboardData))
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument()

    const totalCard = screen.getByText('Total inquiries').closest('article') as HTMLElement
    const newCard = screen.getByText('Waiting for review').closest('article') as HTMLElement
    const readCard = screen.getByText('Opened and in progress').closest('article') as HTMLElement
    const archivedCard = screen
      .getByText('Filed away, still retained')
      .closest('article') as HTMLElement
    expect(within(totalCard).getByText('12')).toBeInTheDocument()
    expect(within(newCard).getByText('4')).toBeInTheDocument()
    expect(within(readCard).getByText('5')).toBeInTheDocument()
    expect(within(archivedCard).getByText('3')).toBeInTheDocument()

    expect(screen.getByText('Website redesign inquiry')).toBeInTheDocument()
    expect(screen.getByText('Dashboard build')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /website redesign inquiry/i })).toHaveAttribute(
      'href',
      '/admin/messages/9',
    )
    expect(screen.getByText('4 · 33.3%')).toBeInTheDocument()
  })

  it('shows useful empty states without fabricated numbers', async () => {
    mocks.getDashboard.mockResolvedValue(emptyDashboard)
    renderDashboard()

    expect(await screen.findByText(/no inquiries yet. the status breakdown/i)).toBeInTheDocument()
    expect(screen.getAllByText('No inquiries yet').length).toBeGreaterThanOrEqual(1)
    const totalCard = screen.getByText('Total inquiries').closest('article') as HTMLElement
    expect(within(totalCard).getByText('0')).toBeInTheDocument()
    expect(
      screen.getByText(
        'When a visitor sends a message through the contact form, it will appear here.',
      ),
    ).toBeInTheDocument()
  })

  it('shows an error state and recovers when retried', async () => {
    const user = userEvent.setup()
    mocks.getDashboard
      .mockRejectedValueOnce(new Error('We could not reach the administration service.'))
      .mockResolvedValueOnce(dashboardData)
    renderDashboard()

    expect(
      await screen.findByRole('heading', { name: 'Dashboard unavailable' }),
    ).toBeInTheDocument()
    expect(screen.getByText('We could not reach the administration service.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /try again/i }))
    await waitFor(() => expect(mocks.getDashboard).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('Website redesign inquiry')).toBeInTheDocument()
  })
})
