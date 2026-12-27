import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BlogPage } from '@/features/blog/BlogPage'
import { BlogDetailPage } from '@/features/blog/BlogDetailPage'
import type { BlogPostDetail, BlogPostsPage } from '@/features/blog/types'

const mocks = vi.hoisted(() => ({
  getBlogPosts: vi.fn(),
  getBlogPost: vi.fn(),
  getBlogCategories: vi.fn(),
  getBlogTags: vi.fn(),
}))

vi.mock('@/features/blog/contentSource', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/blog/contentSource')>()
  return {
    ...actual,
    getBlogPosts: mocks.getBlogPosts,
    getBlogPost: mocks.getBlogPost,
    getBlogCategories: mocks.getBlogCategories,
    getBlogTags: mocks.getBlogTags,
  }
})

const summary = {
  slug: 'react-state',
  title: 'Thinking in React state',
  excerpt: 'How to model UI state cleanly.',
  coverImageUrl: null,
  category: { name: 'React', slug: 'react' },
  tags: [{ name: 'Hooks', slug: 'hooks' }],
  isFeatured: true,
  publishedAt: '2026-03-01 10:00:00',
  readingMinutes: 4,
}

const listPage: BlogPostsPage = {
  posts: [summary],
  pagination: {
    page: 1,
    perPage: 9,
    total: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
}

const detail: BlogPostDetail = {
  ...summary,
  content: {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Modeling state' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'State should be minimal.' }] },
      {
        type: 'codeBlock',
        attrs: { language: 'ts' },
        content: [{ type: 'text', text: 'const ready = true' }],
      },
    ],
  },
  metaTitle: 'React state guide',
  metaDescription: 'A practical guide to React state.',
  updatedAt: '2026-03-02 10:00:00',
}

function renderBlog() {
  return render(
    <MemoryRouter initialEntries={['/blog']}>
      <Routes>
        <Route path="/blog" element={<BlogPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function renderDetail(path = '/blog/react-state') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/blog/:slug" element={<BlogDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('public blog listing', () => {
  beforeEach(() => {
    mocks.getBlogPosts.mockReset()
    mocks.getBlogPost.mockReset()
    mocks.getBlogCategories.mockReset()
    mocks.getBlogTags.mockReset()
    mocks.getBlogCategories.mockResolvedValue([
      { name: 'React', slug: 'react', postCount: 1 },
      { name: 'CSS', slug: 'css', postCount: 0 },
    ])
    mocks.getBlogTags.mockResolvedValue([{ name: 'Hooks', slug: 'hooks', postCount: 1 }])
  })

  it('shows loading, then published article cards with metadata and filters', async () => {
    mocks.getBlogPosts.mockResolvedValue(listPage)
    renderBlog()

    expect(screen.getByText('Loading articles…')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: 'Thinking in React state' }),
    ).toBeInTheDocument()
    expect(screen.getByText('How to model UI state cleanly.')).toBeInTheDocument()
    expect(screen.getByText('4 min read')).toBeInTheDocument()
    expect(screen.getByText('Featured')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /thinking in react state/i })).toHaveAttribute(
      'href',
      '/blog/react-state',
    )
    await waitFor(() => expect(screen.getByRole('option', { name: 'React' })).toBeInTheDocument())
  })

  it('submits a search query and requests matching articles', async () => {
    mocks.getBlogPosts.mockResolvedValue(listPage)
    const user = userEvent.setup()
    renderBlog()

    await screen.findByRole('heading', { name: 'Thinking in React state' })
    await user.type(screen.getByLabelText('Search articles'), 'hooks')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() => {
      expect(mocks.getBlogPosts).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'hooks', page: 1 }),
      )
    })
    expect(screen.getByText('Clear filters')).toBeInTheDocument()
  })

  it('shows a useful empty state without published articles', async () => {
    mocks.getBlogPosts.mockResolvedValue({
      posts: [],
      pagination: {
        page: 1,
        perPage: 9,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    })
    renderBlog()

    expect(await screen.findByText('No published articles yet')).toBeInTheDocument()
    expect(screen.getByText('Writing will appear here once it is published.')).toBeInTheDocument()
  })

  it('shows error state and retries', async () => {
    mocks.getBlogPosts.mockRejectedValueOnce(new Error('Service unavailable'))
    mocks.getBlogPosts.mockResolvedValueOnce(listPage)
    renderBlog()

    expect(await screen.findByText('Articles unavailable')).toBeInTheDocument()
    expect(screen.getByText('Service unavailable')).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(
      await screen.findByRole('heading', { name: 'Thinking in React state' }),
    ).toBeInTheDocument()
  })
})

describe('public article detail', () => {
  beforeEach(() => {
    mocks.getBlogPost.mockReset()
  })

  it('renders article content, table of contents, sharing, related posts, and SEO', async () => {
    mocks.getBlogPost.mockResolvedValue({ post: detail, related: [summary] })
    renderDetail()

    expect(screen.getByText('Loading article…')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Thinking in React state' }),
    ).toBeInTheDocument()
    expect(screen.getByText('State should be minimal.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Modeling state' })).toHaveAttribute(
      'id',
      'article-heading-0',
    )
    const toc = screen.getByRole('navigation', { name: 'Table of contents' })
    expect(within(toc).getByRole('link', { name: 'Modeling state' })).toHaveAttribute(
      'href',
      '#article-heading-0',
    )
    expect(screen.getByRole('button', { name: /copy link/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Related articles' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /thinking in react state/i })).toBeInTheDocument()

    await waitFor(() => {
      expect(document.title).toContain('React state guide')
      expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
        'index, follow',
      )
      const jsonLd = document.getElementById('article-json-ld')
      expect(jsonLd?.textContent).toContain('"@type":"BlogPosting"')
    })
  })

  it('shows a noindex not-found state for missing or unpublished articles', async () => {
    mocks.getBlogPost.mockRejectedValue(new Error('The requested article was not found.'))
    renderDetail('/blog/missing')

    expect(await screen.findByText('Article not found')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'This article is unavailable.' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
        'noindex, follow',
      )
    })
  })
})
