import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminPostsPage } from '@/features/admin/blog/pages/AdminPostsPage'
import { AdminPostFormPage } from '@/features/admin/blog/pages/AdminPostFormPage'
import { TaxonomyManager } from '@/features/admin/blog/components/TaxonomyManager'
import type {
  AdminCategory,
  AdminPost,
  AdminPostSummary,
  AdminPostsPage as AdminPostsResult,
} from '@/features/admin/blog/types'

const mocks = vi.hoisted(() => ({
  listAdminPosts: vi.fn(),
  getAdminPost: vi.fn(),
  createAdminPost: vi.fn(),
  updateAdminPost: vi.fn(),
  updateAdminPostStatus: vi.fn(),
  listAdminCategories: vi.fn(),
  listAdminTags: vi.fn(),
  createAdminCategory: vi.fn(),
  updateAdminCategory: vi.fn(),
  deleteAdminCategory: vi.fn(),
  createAdminTag: vi.fn(),
  updateAdminTag: vi.fn(),
  deleteAdminTag: vi.fn(),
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
  createAdminCategory: mocks.createAdminCategory,
  updateAdminCategory: mocks.updateAdminCategory,
  deleteAdminCategory: mocks.deleteAdminCategory,
  createAdminTag: mocks.createAdminTag,
  updateAdminTag: mocks.updateAdminTag,
  deleteAdminTag: mocks.deleteAdminTag,
}))

vi.mock('@/features/admin/blog/components/ArticleEditor', () => ({
  ArticleEditor: ({
    onChange,
    error,
  }: {
    onChange: (content: unknown) => void
    error?: string | null
  }) => (
    <div>
      <button
        type="button"
        onClick={() =>
          onChange({
            type: 'doc',
            content: [
              { type: 'paragraph', content: [{ type: 'text', text: 'Sample article body' }] },
            ],
          })
        }
      >
        Insert sample content
      </button>
      {error ? <p role="alert">{error}</p> : null}
    </div>
  ),
}))

const summary: AdminPostSummary = {
  id: 7,
  title: 'Draft article',
  slug: 'draft-article',
  excerpt: null,
  coverImageUrl: null,
  status: 'draft',
  isFeatured: false,
  category: { id: 1, name: 'React', slug: 'react' },
  tags: [],
  metaTitle: null,
  metaDescription: null,
  publishedAt: null,
  createdAt: '2026-03-01 10:00:00',
  updatedAt: '2026-03-02 10:00:00',
  readingMinutes: 1,
}

const adminPost: AdminPost = {
  ...summary,
  content: {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Sample article body' }] }],
  },
}

const postsPage: AdminPostsResult = {
  posts: [summary],
  pagination: {
    page: 1,
    perPage: 20,
    total: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
}

const categories: AdminCategory[] = [
  {
    id: 1,
    name: 'React',
    slug: 'react',
    description: 'React articles',
    postCount: 1,
    createdAt: '2026-03-01 10:00:00',
    updatedAt: '2026-03-01 10:00:00',
  },
]

function resetMocks() {
  for (const mock of Object.values(mocks)) {
    mock.mockReset()
  }
  mocks.listAdminCategories.mockResolvedValue(categories)
  mocks.listAdminTags.mockResolvedValue([
    { id: 2, name: 'Hooks', slug: 'hooks', postCount: 1, createdAt: '', updatedAt: '' },
  ])
}

describe('admin article listing', () => {
  beforeEach(() => {
    resetMocks()
  })

  it('lists articles and publishes a draft from the row action', async () => {
    mocks.listAdminPosts.mockResolvedValue(postsPage)
    mocks.updateAdminPostStatus.mockResolvedValue({ ...adminPost, status: 'published' })
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <AdminPostsPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Loading articles…')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Draft article' })).toBeInTheDocument()
    const row = screen.getByRole('link', { name: 'Draft article' }).closest('tr') as HTMLElement
    expect(within(row).getByText('Draft')).toBeInTheDocument()
    expect(within(row).getByText('React')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      '/admin/posts/7/edit',
    )
    expect(within(row).getByRole('link', { name: 'Preview' })).toHaveAttribute(
      'href',
      '/admin/posts/7/preview',
    )

    await user.click(within(row).getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(mocks.updateAdminPostStatus).toHaveBeenCalledWith(7, 'published'))
    await waitFor(() => expect(mocks.listAdminPosts).toHaveBeenCalledTimes(2))
  })

  it('searches articles and shows an empty state', async () => {
    mocks.listAdminPosts.mockResolvedValueOnce(postsPage).mockResolvedValueOnce({
      posts: [],
      pagination: {
        page: 1,
        perPage: 20,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AdminPostsPage />
      </MemoryRouter>,
    )

    await screen.findByRole('link', { name: 'Draft article' })
    await user.type(screen.getByLabelText('Search'), 'missing')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    await waitFor(() =>
      expect(mocks.listAdminPosts).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'missing', page: 1 }),
      ),
    )
    expect(await screen.findByText('No articles match these filters')).toBeInTheDocument()
  })
})

describe('admin article form', () => {
  beforeEach(() => {
    resetMocks()
  })

  it('creates a draft with generated slug and editor content', async () => {
    mocks.createAdminPost.mockResolvedValue(adminPost)
    mocks.getAdminPost.mockResolvedValue(adminPost)
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/admin/posts/create']}>
        <Routes>
          <Route path="/admin/posts/create" element={<AdminPostFormPage />} />
          <Route path="/admin/posts/:id/edit" element={<AdminPostFormPage />} />
        </Routes>
      </MemoryRouter>,
    )

    const titleInput = await screen.findByLabelText('Title')
    await user.type(titleInput, 'Hello React World')
    expect(screen.getByLabelText('Slug')).toHaveValue('hello-react-world')

    await user.click(screen.getByRole('button', { name: 'Save draft' }))
    // Content is empty, so validation blocks saving and reports the editor error.
    expect(screen.getByText('Article content cannot be empty.')).toBeInTheDocument()
    expect(mocks.createAdminPost).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Insert sample content' }))
    await user.selectOptions(screen.getByLabelText('Category'), '1')
    await user.click(screen.getByLabelText('Hooks'))
    await user.click(screen.getByRole('button', { name: 'Save draft' }))

    await waitFor(() =>
      expect(mocks.createAdminPost).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Hello React World',
          slug: 'hello-react-world',
          categoryId: 1,
          tagIds: [2],
          status: 'draft',
          isFeatured: false,
        }),
      ),
    )
  })

  it('shows server field errors and publishes an existing article', async () => {
    mocks.getAdminPost.mockResolvedValue(adminPost)
    mocks.updateAdminPost.mockRejectedValue(
      new AdminApiError('validation_error', 'Validation failed', 422, {
        slug: 'This slug is already in use.',
      }),
    )
    mocks.updateAdminPostStatus.mockResolvedValue({ ...adminPost, status: 'published' })
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/admin/posts/7/edit']}>
        <Routes>
          <Route path="/admin/posts/:id/edit" element={<AdminPostFormPage />} />
        </Routes>
      </MemoryRouter>,
    )

    const titleInput = await screen.findByLabelText('Title')
    expect(titleInput).toHaveValue('Draft article')
    await user.clear(titleInput)
    await user.type(titleInput, 'Draft article updated')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('This slug is already in use.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
    await waitFor(() => expect(screen.getByLabelText('Title')).toHaveValue('Draft article'))
    await user.click(screen.getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(mocks.updateAdminPostStatus).toHaveBeenCalledWith(7, 'published'))
    expect(await screen.findByText('Article published.')).toBeInTheDocument()
  })
})

describe('admin taxonomy manager', () => {
  beforeEach(() => {
    resetMocks()
  })

  it('creates a category, reports duplicate slug errors, and blocks deleting one in use', async () => {
    const category = categories[0]
    mocks.listAdminCategories.mockResolvedValue(categories)
    mocks.createAdminCategory
      .mockRejectedValueOnce(
        new AdminApiError('validation_error', 'Validation failed', 422, {
          slug: 'This slug is already in use.',
        }),
      )
      .mockResolvedValueOnce({ ...category, id: 2, name: 'CSS', slug: 'css', postCount: 0 })
    mocks.deleteAdminCategory.mockRejectedValue(
      new AdminApiError('category_in_use', 'This category is still assigned to articles.', 409),
    )
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <TaxonomyManager kind="categories" />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('cell', { name: /React/ })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Name'), 'CSS')
    expect(screen.getByLabelText('Slug')).toHaveValue('css')
    await user.click(screen.getByRole('button', { name: 'Create category' }))
    expect(await screen.findByText('This slug is already in use.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Create category' }))
    expect(await screen.findByText('Category created.')).toBeInTheDocument()

    const row = screen.getByRole('cell', { name: /React/ }).closest('tr') as HTMLElement
    await user.click(within(row).getByRole('button', { name: 'Delete' }))
    await user.click(within(row).getByRole('button', { name: 'Confirm delete' }))
    expect(
      await screen.findByText('This category is still assigned to articles.'),
    ).toBeInTheDocument()
    expect(mocks.deleteAdminCategory).toHaveBeenCalledWith(1)
  })

  it('creates and deletes a tag without a description field', async () => {
    mocks.listAdminTags.mockResolvedValue([
      { id: 2, name: 'Hooks', slug: 'hooks', postCount: 1, createdAt: '', updatedAt: '' },
    ])
    mocks.createAdminTag.mockResolvedValue({
      id: 3,
      name: 'TypeScript',
      slug: 'typescript',
      postCount: 0,
      createdAt: '',
      updatedAt: '',
    })
    mocks.deleteAdminTag.mockResolvedValue(undefined)
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <TaxonomyManager kind="tags" />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('cell', { name: 'hooks' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Description')).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Name'), 'TypeScript')
    await user.click(screen.getByRole('button', { name: 'Create tag' }))
    await waitFor(() =>
      expect(mocks.createAdminTag).toHaveBeenCalledWith({ name: 'TypeScript', slug: 'typescript' }),
    )

    const row = screen.getByRole('cell', { name: 'hooks' }).closest('tr') as HTMLElement
    await user.click(within(row).getByRole('button', { name: 'Delete' }))
    await user.click(within(row).getByRole('button', { name: 'Confirm delete' }))
    await waitFor(() => expect(mocks.deleteAdminTag).toHaveBeenCalledWith(2))
  })
})
