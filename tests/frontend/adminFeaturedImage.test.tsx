import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminPostFormPage } from '@/features/admin/blog/pages/AdminPostFormPage'

const mocks = vi.hoisted(() => ({
  listAdminPosts: vi.fn(),
  getAdminPost: vi.fn(),
  createAdminPost: vi.fn(),
  updateAdminPost: vi.fn(),
  updateAdminPostStatus: vi.fn(),
  listAdminCategories: vi.fn(),
  listAdminTags: vi.fn(),
}))

vi.mock('@/features/admin/blog/services/postsService', () => ({
  listAdminPosts: mocks.listAdminPosts,
  getAdminPost: mocks.getAdminPost,
  createAdminPost: mocks.createAdminPost,
  updateAdminPost: mocks.updateAdminPost,
  updateAdminPostStatus: mocks.updateAdminPostStatus,
}))

vi.mock('@/features/admin/blog/services/taxonomyService', () => ({
  listAdminCategories: mocks.listAdminCategories,
  listAdminTags: mocks.listAdminTags,
  createAdminCategory: vi.fn(),
  updateAdminCategory: vi.fn(),
  deleteAdminCategory: vi.fn(),
  createAdminTag: vi.fn(),
  updateAdminTag: vi.fn(),
  deleteAdminTag: vi.fn(),
}))

vi.mock('@/features/admin/blog/components/ArticleEditor', () => ({
  ArticleEditor: ({ onChange }: { onChange: (content: unknown) => void }) => (
    <button
      type="button"
      onClick={() =>
        onChange({
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Body' }] }],
        })
      }
    >
      Insert sample content
    </button>
  ),
}))

const token = 'c'.repeat(32)
const selectedMedia = {
  id: 9,
  publicToken: token,
  originalFilename: 'cover-photo.jpg',
  altText: 'Cover image alt',
  caption: null,
  width: 1200,
  height: 800,
  variants: {
    thumb: { url: '/media/' + token + '/thumb' },
    medium: { url: '/media/' + token + '/medium' },
    large: { url: '/media/' + token + '/large' },
  },
}

vi.mock('@/features/admin/media/components/MediaPicker', () => ({
  MediaPicker: ({
    open,
    onSelect,
  }: {
    open: boolean
    onSelect: (media: typeof selectedMedia) => void
  }) =>
    open ? (
      <button type="button" onClick={() => onSelect(selectedMedia)}>
        Pick cover image
      </button>
    ) : null,
}))

describe('featured image workflow', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) {
      mock.mockReset()
    }
    mocks.listAdminCategories.mockResolvedValue([])
    mocks.listAdminTags.mockResolvedValue([])
    mocks.createAdminPost.mockResolvedValue({
      id: 15,
      title: 'Article with cover',
      slug: 'article-with-cover',
      coverImageUrl: '/media/' + token + '/large',
      status: 'draft',
      content: { type: 'doc', content: [] },
      category: null,
      tags: [],
      excerpt: null,
      isFeatured: false,
      metaTitle: null,
      metaDescription: null,
      publishedAt: null,
      createdAt: '',
      updatedAt: '',
      readingMinutes: 1,
    })
    mocks.getAdminPost.mockResolvedValue({
      id: 15,
      title: 'Article with cover',
      slug: 'article-with-cover',
      coverImageUrl: '/media/' + token + '/large',
      status: 'draft',
      content: { type: 'doc', content: [] },
      category: null,
      tags: [],
      excerpt: null,
      isFeatured: false,
      metaTitle: null,
      metaDescription: null,
      publishedAt: null,
      createdAt: '',
      updatedAt: '',
      readingMinutes: 1,
    })
  })

  it('selects, previews, and saves a Media Library cover image', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin/posts/create']}>
        <Routes>
          <Route path="/admin/posts/create" element={<AdminPostFormPage />} />
          <Route path="/admin/posts/:id/edit" element={<AdminPostFormPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(await screen.findByLabelText('Title'), 'Article with cover')
    await user.click(screen.getByRole('button', { name: 'Choose from Media Library' }))
    await user.click(await screen.findByRole('button', { name: 'Pick cover image' }))

    expect(screen.getByLabelText('Or use an external cover image URL')).toHaveValue(
      '/media/' + token + '/large',
    )
    expect(screen.getByAltText('Selected cover preview')).toHaveAttribute(
      'src',
      '/media/' + token + '/large',
    )

    await user.click(screen.getByRole('button', { name: 'Insert sample content' }))
    await user.click(screen.getByRole('button', { name: 'Save draft' }))

    await waitFor(() =>
      expect(mocks.createAdminPost).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Article with cover',
          coverImageUrl: '/media/' + token + '/large',
        }),
      ),
    )
  })
})
