import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '@/features/admin/dashboard/pages/DashboardPage'
import type { DashboardData } from '@/features/admin/api/types'

const mocks = vi.hoisted(() => ({ getDashboard: vi.fn() }))
vi.mock('@/features/admin/dashboard/services/dashboardService', () => ({
  getDashboard: mocks.getDashboard,
}))

const data: DashboardData = {
  counts: { total: 0, new: 0, read: 0, archived: 0 },
  statusDistribution: [
    { status: 'new', count: 0, percentage: 0 },
    { status: 'read', count: 0, percentage: 0 },
    { status: 'archived', count: 0, percentage: 0 },
  ],
  recentMessages: [],
  latestInquiryAt: null,
  content: {
    projects: { total: 8, published: 8, draft: 0, archived: 0 },
    services: { total: 3, active: 3, inactive: 0 },
    skills: { total: 12, active: 12 },
    experiences: { total: 1, published: 1, draft: 0, archived: 0 },
    latestUpdates: [
      {
        type: 'project',
        id: 4,
        title: 'TaskFlow',
        status: 'published',
        updatedAt: '2026-03-02 10:00:00',
      },
      {
        type: 'service',
        id: 'website-development',
        title: 'Website Development',
        status: 'active',
        updatedAt: '2026-03-01 10:00:00',
      },
    ],
  },
}

describe('dashboard portfolio metrics', () => {
  beforeEach(() => {
    mocks.getDashboard.mockReset()
    mocks.getDashboard.mockResolvedValue(data)
  })

  it('shows real portfolio counts and latest content update links', async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('heading', { name: 'Portfolio content' })).toBeInTheDocument()
    expect(screen.getByText('8 published · 0 drafts')).toBeInTheDocument()
    expect(screen.getByText('3 total services')).toBeInTheDocument()
    expect(screen.getByText('12 active')).toBeInTheDocument()
    expect(screen.getByText('1 published entries')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /TaskFlow/ })).toHaveAttribute(
      'href',
      '/admin/projects/4/edit',
    )
    expect(screen.getByRole('link', { name: /Website Development/ })).toHaveAttribute(
      'href',
      '/admin/services/website-development/edit',
    )
  })
})
