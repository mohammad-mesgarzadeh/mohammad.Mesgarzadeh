import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminProfilePage } from '@/features/admin/site/pages/AdminProfilePage'
import { AdminSettingsPage } from '@/features/admin/site/pages/AdminSettingsPage'
import { AdminSeoPage } from '@/features/admin/site/pages/AdminSeoPage'
import { AdminAccountPage } from '@/features/admin/site/pages/AdminAccountPage'
import type {
  AdminProfile,
  AdminSeo,
  AdminSettingsResponse,
  AccountResponse,
} from '@/features/admin/site/types'

const mocks = vi.hoisted(() => ({
  getAdminProfile: vi.fn(),
  updateAdminProfile: vi.fn(),
  getAdminSettings: vi.fn(),
  updateAdminSettings: vi.fn(),
  getAdminSeo: vi.fn(),
  updateAdminSeo: vi.fn(),
  getAccount: vi.fn(),
  changePassword: vi.fn(),
  revokeOtherSessions: vi.fn(),
}))

vi.mock('@/features/admin/site/services/siteService', () => ({ ...mocks }))
vi.mock('@/features/admin/auth/hooks/useAdminAuth', () => ({
  useAdminAuth: () => ({
    admin: { id: 1, name: 'Admin', email: 'admin@example.test', role: 'admin' },
    logout: vi.fn(),
  }),
}))
vi.mock('@/features/admin/media/components/MediaPicker', () => ({
  MediaPicker: ({
    open,
    onSelect,
  }: {
    open: boolean
    onSelect: (media: {
      id: number
      variants: { large: { url: string }; medium: { url: string }; thumb: { url: string } }
      altText: string | null
    }) => void
  }) =>
    open ? (
      <button
        type="button"
        onClick={() =>
          onSelect({
            id: 42,
            variants: {
              large: { url: '/media/' + 'a'.repeat(32) + '/large' },
              medium: { url: '/media/' + 'a'.repeat(32) + '/medium' },
              thumb: { url: '/media/' + 'a'.repeat(32) + '/thumb' },
            },
            altText: 'Avatar alt',
          })
        }
      >
        Pick test image
      </button>
    ) : null,
}))

const profile: AdminProfile = {
  fullName: 'Mohammad Mesgarzadeh',
  professionalTitle: 'Frontend Developer',
  shortBio: 'Short bio text',
  biography: 'Detailed bio',
  location: 'Iran',
  avatarUrl: '/profile/workspace.jfif',
  avatarMediaId: null,
  publicEmail: 'm_mesgarzade@yahoo.com',
  resumeUrl: 'https://example.test/resume.pdf',
  socialLinks: [
    { platform: 'github', label: 'GitHub', url: 'https://github.com/mohammad-mesgarzadeh' },
  ],
  updatedAt: '2026-03-01 10:00:00',
}
const settings: AdminSettingsResponse = {
  identity: {
    websiteName: 'MM Portfolio',
    websiteDescription: 'Portfolio description',
    logoMediaId: null,
    logoUrl: null,
    faviconMediaId: null,
    faviconUrl: '/favicon.svg',
    footerDescription: 'Footer description',
    footerLinks: [{ label: 'Projects', url: '/projects' }],
    copyrightText: '© MM',
    publicContactEmail: 'hello@example.test',
  },
  socialLinks: [
    { platform: 'github', label: 'GitHub', url: 'https://github.com/mohammad-mesgarzadeh' },
  ],
}
const seo: AdminSeo = {
  defaultTitle: 'Portfolio — Custom Title',
  defaultDescription: 'Custom description',
  ogImageMediaId: null,
  ogImageUrl: '/og-cover.png',
  ogSiteName: 'MM Studio',
  twitterCard: 'summary_large_image',
  canonicalOrigin: 'https://portfolio.example.test',
  indexable: true,
}
const account: AccountResponse = {
  admin: {
    id: 1,
    name: 'Admin',
    email: 'admin@example.test',
    role: 'admin',
    lastLoginAt: null,
    createdAt: '2026-01-01',
  },
  session: {
    startedAt: '2026-03-01T10:00:00Z',
    lastActivityAt: '2026-03-01T10:05:00Z',
    idleTimeoutSeconds: 1800,
    absoluteLifetimeSeconds: 28800,
  },
}

function resetMocks() {
  for (const mock of Object.values(mocks)) mock.mockReset()
}

describe('admin site settings pages', () => {
  beforeEach(() => {
    resetMocks()
    mocks.getAdminProfile.mockResolvedValue(profile)
    mocks.getAdminSettings.mockResolvedValue(settings)
    mocks.getAdminSeo.mockResolvedValue(seo)
    mocks.getAccount.mockResolvedValue(account)
  })

  it('edits the profile, selects an avatar, and shows a live preview', async () => {
    mocks.updateAdminProfile.mockResolvedValue({
      ...profile,
      fullName: 'Updated Name',
      shortBio: 'Updated bio',
      avatarMediaId: 42,
      avatarUrl: '/media/' + 'a'.repeat(32) + '/large',
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AdminProfilePage />
      </MemoryRouter>,
    )

    const name = await screen.findByLabelText('Full name')
    expect(name).toHaveValue('Mohammad Mesgarzadeh')
    expect(screen.getAllByText('Mohammad Mesgarzadeh').length).toBeGreaterThanOrEqual(1)
    await user.clear(name)
    await user.type(name, 'Updated Name')
    const bio = screen.getByLabelText('Short biography')
    await user.clear(bio)
    await user.type(bio, 'Updated bio')
    await user.click(screen.getByRole('button', { name: 'Choose from Media Library' }))
    await user.click(await screen.findByRole('button', { name: 'Pick test image' }))
    expect(screen.getByAltText('Profile preview')).toHaveAttribute(
      'src',
      '/media/' + 'a'.repeat(32) + '/large',
    )
    await user.click(screen.getByRole('button', { name: 'Save profile' }))
    await waitFor(() =>
      expect(mocks.updateAdminProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Updated Name',
          shortBio: 'Updated bio',
          avatarMediaId: 42,
          removeAvatar: false,
        }),
      ),
    )
    expect(await screen.findByText('Profile saved.')).toBeInTheDocument()
  })

  it('updates website identity, footer, and public contact settings', async () => {
    mocks.updateAdminSettings.mockResolvedValue({
      ...settings,
      identity: {
        ...settings.identity,
        websiteName: 'Updated Website',
        publicContactEmail: 'new@example.test',
      },
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AdminSettingsPage />
      </MemoryRouter>,
    )
    const siteName = await screen.findByLabelText('Website name')
    expect(siteName).toHaveValue('MM Portfolio')
    await user.clear(siteName)
    await user.type(siteName, 'Updated Website')
    const email = screen.getByLabelText('Public contact email')
    await user.clear(email)
    await user.type(email, 'new@example.test')
    await user.click(screen.getByRole('button', { name: 'Save website settings' }))
    await waitFor(() =>
      expect(mocks.updateAdminSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          websiteName: 'Updated Website',
          publicContactEmail: 'new@example.test',
          footerLinks: [{ label: 'Projects', url: '/projects' }],
        }),
      ),
    )
    expect(await screen.findByText('Website settings saved.')).toBeInTheDocument()
  })

  it('previews SEO metadata and requires explicit confirmation before noindex', async () => {
    mocks.updateAdminSeo.mockResolvedValue({
      ...seo,
      defaultTitle: 'New SEO Title',
      indexable: false,
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AdminSeoPage />
      </MemoryRouter>,
    )
    const titleInput = await screen.findByLabelText('Default page title')
    await user.clear(titleInput)
    await user.type(titleInput, 'New SEO Title')
    expect(screen.getByText('New SEO Title')).toBeInTheDocument()
    expect(screen.getByText(/Title: 13\/200 characters/)).toBeInTheDocument()

    await user.click(screen.getByLabelText('Allow search engines to index the public website'))
    const save = screen.getByRole('button', { name: 'Save SEO settings' })
    expect(save).toBeDisabled()
    expect(screen.getByText(/switch the whole public website to noindex/i)).toBeInTheDocument()
    await user.click(screen.getByLabelText(/I understand this asks search engines/i))
    expect(save).toBeEnabled()
    await user.click(save)
    await waitFor(() =>
      expect(mocks.updateAdminSeo).toHaveBeenCalledWith(
        expect.objectContaining({ defaultTitle: 'New SEO Title', indexable: false }),
      ),
    )
    expect(await screen.findByText('SEO settings saved.')).toBeInTheDocument()
  })

  it('validates password changes via API errors, toggles visibility, and revokes sessions', async () => {
    mocks.changePassword
      .mockRejectedValueOnce(
        new AdminApiError('validation_failed', 'Please correct the highlighted fields.', 422, {
          newPassword: 'New password must be at least 12 characters long.',
        }),
      )
      .mockResolvedValueOnce({
        message: 'Password updated. Other sessions have been signed out.',
        admin: account.admin,
      })
    mocks.revokeOtherSessions.mockResolvedValue({
      message: 'All other sessions have been signed out.',
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AdminAccountPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('admin@example.test')).toBeInTheDocument()
    const newInput = screen.getByLabelText('New password')
    expect(newInput).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: /show new password/i }))
    expect(newInput).toHaveAttribute('type', 'text')
    await user.type(screen.getByLabelText('Current password'), 'OldPassword123!')
    await user.type(newInput, 'short')
    await user.type(screen.getByLabelText('Confirm new password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(
      await screen.findByText('New password must be at least 12 characters long.'),
    ).toBeInTheDocument()

    await user.clear(newInput)
    await user.type(newInput, 'NewPassword456!')
    await user.clear(screen.getByLabelText('Confirm new password'))
    await user.type(screen.getByLabelText('Confirm new password'), 'NewPassword456!')
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText(/Password updated/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Revoke other sessions' }))
    await user.click(screen.getByRole('button', { name: 'Confirm revoke' }))
    await waitFor(() => expect(mocks.revokeOtherSessions).toHaveBeenCalled())
    expect(await screen.findByText('All other sessions have been signed out.')).toBeInTheDocument()
  })
})
