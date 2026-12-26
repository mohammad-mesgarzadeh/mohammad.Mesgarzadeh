import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminApiError } from '@/features/admin/api/client'
import type { ContactMessageDetail, MessagesPage } from '@/features/admin/api/types'
import { MessageDetailPage } from '@/features/admin/messages/pages/MessageDetailPage'
import { MessagesPage as MessagesListPage } from '@/features/admin/messages/pages/MessagesPage'

const mocks = vi.hoisted(() => ({
  listMessages: vi.fn(),
  getMessage: vi.fn(),
  updateMessageStatus: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('@/features/admin/messages/services/messagesService', () => ({
  listMessages: mocks.listMessages,
  getMessage: mocks.getMessage,
  updateMessageStatus: mocks.updateMessageStatus,
}))

vi.mock('sonner', () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}))

const summary = {
  id: 9,
  name: 'Ada Lovelace',
  email: 'ada@example.test',
  subject: 'Website redesign inquiry',
  service: 'website-development',
  status: 'new' as const,
  createdAt: '2026-02-01 09:30:00',
}

function makePage(overrides: Partial<MessagesPage> = {}): MessagesPage {
  return {
    messages: [summary],
    pagination: {
      page: 1,
      perPage: 20,
      total: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
    ...overrides,
  }
}

const detail: ContactMessageDetail = {
  ...summary,
  budget: 'Around $2,000',
  message: 'Line one of the inquiry.\nLine two with more detail.',
  updatedAt: '2026-02-01 09:30:00',
}

function renderList(path = '/admin/messages') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/messages" element={<MessagesListPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function renderDetail(id = '9') {
  return render(
    <MemoryRouter initialEntries={[`/admin/messages/${id}`]}>
      <Routes>
        <Route path="/admin/messages/:id" element={<MessageDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Admin messages list', () => {
  beforeEach(() => {
    mocks.listMessages.mockReset()
    mocks.listMessages.mockResolvedValue(makePage())
  })

  it('renders inquiries with sender, subject, service, date, and status', async () => {
    renderList()

    const table = await screen.findByRole('table')
    expect(within(table).getByText('Website redesign inquiry')).toBeInTheDocument()
    expect(within(table).getByText('Ada Lovelace')).toBeInTheDocument()
    expect(within(table).getByText('ada@example.test')).toBeInTheDocument()
    expect(within(table).getByText('Website Development')).toBeInTheDocument()
    expect(within(table).getByText('New')).toBeInTheDocument()
    expect(screen.getByText('Showing 1–1 of 1')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument()
    expect(mocks.listMessages).toHaveBeenCalledWith({ page: 1, perPage: 20, status: '', q: '' })
  })

  it('submits a search query and requests a filtered list', async () => {
    const user = userEvent.setup()
    renderList()
    await screen.findByRole('table')

    await user.type(screen.getByLabelText('Search inquiries'), 'Ada')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() => {
      expect(mocks.listMessages).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'Ada', page: 1 }),
      )
    })
  })

  it('filters by status and resets to the first page', async () => {
    const user = userEvent.setup()
    renderList('/admin/messages?page=2')
    await screen.findByRole('table')

    await user.click(screen.getByRole('button', { name: 'Read' }))

    await waitFor(() => {
      expect(mocks.listMessages).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'read', page: 1 }),
      )
    })
  })

  it('navigates between pages and changes the page size', async () => {
    const user = userEvent.setup()
    mocks.listMessages.mockImplementation((params: { page?: number; perPage?: number }) => {
      if (params.page === 2) {
        return Promise.resolve(
          makePage({
            messages: [{ ...summary, id: 3, subject: 'Older inquiry' }],
            pagination: {
              page: 2,
              perPage: 20,
              total: 25,
              totalPages: 2,
              hasNextPage: false,
              hasPreviousPage: true,
            },
          }),
        )
      }
      return Promise.resolve(
        makePage({
          pagination: {
            page: 1,
            perPage: 20,
            total: 25,
            totalPages: 2,
            hasNextPage: true,
            hasPreviousPage: false,
          },
        }),
      )
    })
    renderList()
    await screen.findByRole('table')

    expect(screen.getByText('Showing 1–20 of 25')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /next/i }))
    await waitFor(() =>
      expect(screen.getAllByText('Older inquiry').length).toBeGreaterThanOrEqual(1),
    )
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()
    await waitFor(() => {
      expect(mocks.listMessages).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }))
    })

    await user.selectOptions(screen.getByLabelText(/rows per page/i), '10')
    await waitFor(() => {
      expect(mocks.listMessages).toHaveBeenLastCalledWith(
        expect.objectContaining({ perPage: 10, page: 1 }),
      )
    })
  })

  it('shows an empty state and filtered empty state', async () => {
    mocks.listMessages.mockResolvedValue(
      makePage({
        messages: [],
        pagination: {
          page: 1,
          perPage: 20,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
    )
    const { unmount } = renderList()
    expect(await screen.findByText('No inquiries yet')).toBeInTheDocument()
    unmount()

    renderList('/admin/messages?q=missing')
    expect(await screen.findByText('No inquiries match these filters')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument()
  })

  it('shows an error state with retry', async () => {
    const user = userEvent.setup()
    mocks.listMessages
      .mockRejectedValueOnce(new Error('Failed to load messages safely.'))
      .mockResolvedValueOnce(makePage())
    renderList()

    expect(
      await screen.findByRole('heading', { name: 'Inquiries unavailable' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Failed to load messages safely.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /try again/i }))
    const table = await screen.findByRole('table')
    expect(within(table).getByText('Website redesign inquiry')).toBeInTheDocument()
  })
})

describe('Admin message detail', () => {
  beforeEach(() => {
    mocks.getMessage.mockReset()
    mocks.updateMessageStatus.mockReset()
    mocks.toastSuccess.mockReset()
    mocks.toastError.mockReset()
    mocks.getMessage.mockResolvedValue(detail)
  })

  it('renders the full inquiry safely as text with sender metadata and reply link', async () => {
    renderDetail()

    expect(
      await screen.findByRole('heading', { name: 'Website redesign inquiry' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.getByText('Website Development')).toBeInTheDocument()
    expect(screen.getByText('Around $2,000')).toBeInTheDocument()
    expect(
      screen.getByText((content) => content.includes('Line one of the inquiry.')),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ada@example.test' })).toHaveAttribute(
      'href',
      expect.stringContaining('mailto:'),
    )
    expect(screen.getByText('New')).toBeInTheDocument()
    expect(mocks.getMessage).toHaveBeenCalledWith('9')
  })

  it('marks a new inquiry as read', async () => {
    const user = userEvent.setup()
    mocks.updateMessageStatus.mockResolvedValue({ ...detail, status: 'read' })
    renderDetail()
    await screen.findByRole('heading', { name: 'Website redesign inquiry' })

    await user.click(screen.getByRole('button', { name: 'Mark as read' }))

    await waitFor(() => expect(mocks.updateMessageStatus).toHaveBeenCalledWith(9, 'read'))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Mark as read' })).not.toBeInTheDocument(),
    )
    expect(mocks.toastSuccess).toHaveBeenCalledWith('Inquiry marked as read.')
  })

  it('archives an inquiry only after confirmation', async () => {
    const user = userEvent.setup()
    mocks.updateMessageStatus.mockResolvedValue({ ...detail, status: 'archived' })
    renderDetail()
    await screen.findByRole('heading', { name: 'Website redesign inquiry' })

    await user.click(screen.getByRole('button', { name: 'Archive' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByText('Archive this inquiry?')).toBeInTheDocument()
    expect(mocks.updateMessageStatus).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Archive inquiry' }))

    await waitFor(() => expect(mocks.updateMessageStatus).toHaveBeenCalledWith(9, 'archived'))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Archive' })).not.toBeInTheDocument(),
    )
    expect(screen.getByText('Archived')).toBeInTheDocument()
    expect(mocks.toastSuccess).toHaveBeenCalledWith('Inquiry archived.')
  })

  it('shows a not-found state for missing inquiries', async () => {
    mocks.getMessage.mockRejectedValue(
      new AdminApiError('not_found', 'The requested message was not found.', 404),
    )
    renderDetail('999')
    expect(await screen.findByText('Inquiry not found')).toBeInTheDocument()
  })

  it('shows a generic error state for invalid IDs without fetching', async () => {
    renderDetail('not-a-number')
    expect(await screen.findByText('Inquiry not found')).toBeInTheDocument()
    expect(mocks.getMessage).not.toHaveBeenCalled()
  })

  it('shows an error state and retries a failed detail request', async () => {
    const user = userEvent.setup()
    mocks.getMessage
      .mockRejectedValueOnce(new Error('Temporary failure while loading.'))
      .mockResolvedValueOnce(detail)
    renderDetail()
    expect(await screen.findByRole('heading', { name: 'Inquiry unavailable' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(
      await screen.findByRole('heading', { name: 'Website redesign inquiry' }),
    ).toBeInTheDocument()
  })
})
