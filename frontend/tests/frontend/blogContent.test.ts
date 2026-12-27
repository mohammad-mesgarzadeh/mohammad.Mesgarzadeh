import { beforeEach, describe, expect, it, vi } from 'vitest'

const fixture = vi.hoisted(() => ({
  schemaVersion: 1,
  generatedAt: '2026-03-01T10:00:00+00:00',
  categories: [
    { name: 'React', slug: 'react' },
    { name: 'CSS', slug: 'css' },
  ],
  tags: [
    { name: 'Hooks', slug: 'hooks' },
    { name: 'Design', slug: 'design' },
  ],
  posts: [
    {
      slug: 'react-hooks',
      title: 'React Hooks in practice',
      excerpt: 'A practical guide',
      coverImageUrl: null,
      category: { name: 'React', slug: 'react' },
      tags: [{ name: 'Hooks', slug: 'hooks' }],
      isFeatured: true,
      publishedAt: '2026-03-01 10:00:00',
      readingMinutes: 4,
      content: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hooks content' }] }],
      },
      metaTitle: null,
      metaDescription: null,
      updatedAt: '2026-03-02 10:00:00',
    },
    {
      slug: 'css-layout',
      title: 'Modern CSS layout',
      excerpt: 'Grid and flexbox',
      coverImageUrl: null,
      category: { name: 'CSS', slug: 'css' },
      tags: [{ name: 'Design', slug: 'design' }],
      isFeatured: false,
      publishedAt: '2026-02-01 10:00:00',
      readingMinutes: 3,
      content: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Layout content' }] }],
      },
      metaTitle: null,
      metaDescription: null,
      updatedAt: '2026-02-05 10:00:00',
    },
    {
      slug: 'react-a11y',
      title: 'Accessible React components',
      excerpt: 'Accessibility notes',
      coverImageUrl: null,
      category: { name: 'React', slug: 'react' },
      tags: [{ name: 'Design', slug: 'design' }],
      isFeatured: false,
      publishedAt: '2026-01-15 10:00:00',
      readingMinutes: 5,
      content: {
        type: 'doc',
        content: [
          { type: 'paragraph', content: [{ type: 'text', text: 'Accessibility content' }] },
        ],
      },
      metaTitle: null,
      metaDescription: null,
      updatedAt: '2026-01-20 10:00:00',
    },
  ],
}))

vi.mock('@/data/generated/blog.json', () => ({ default: fixture }))

import {
  estimateReadingMinutes,
  getBlogCategories,
  getBlogMode,
  getBlogPost,
  getBlogPosts,
  getBlogTags,
  getBlogApiBaseUrl,
} from '@/features/blog/contentSource'

function useStaticEnv() {
  vi.stubEnv('VITE_BLOG_MODE', '')
  vi.stubEnv('VITE_CONTACT_MODE', '')
  vi.stubEnv('VITE_API_BASE_URL', '')
}

function useApiEnv(baseUrl = 'http://localhost:8080') {
  vi.stubEnv('VITE_BLOG_MODE', '')
  vi.stubEnv('VITE_CONTACT_MODE', 'api')
  vi.stubEnv('VITE_API_BASE_URL', baseUrl)
}

describe('blog content source', () => {
  beforeEach(() => {
    useStaticEnv()
    vi.restoreAllMocks()
  })

  it('resolves runtime mode and api base url', () => {
    expect(getBlogMode({})).toBe('static')
    expect(getBlogMode({ VITE_CONTACT_MODE: 'api' })).toBe('api')
    expect(getBlogMode({ VITE_API_BASE_URL: 'http://localhost:8080' })).toBe('api')
    expect(getBlogMode({ VITE_BLOG_MODE: 'static', VITE_CONTACT_MODE: 'api' })).toBe('static')
    expect(getBlogApiBaseUrl({ VITE_API_BASE_URL: 'http://localhost:8080///' })).toBe(
      'http://localhost:8080',
    )
  })

  it('filters, sorts, and paginates static posts', async () => {
    const page = await getBlogPosts({ page: 1, perPage: 2 })
    expect(page.posts.map((post) => post.slug)).toEqual(['react-hooks', 'css-layout'])
    expect(page.pagination).toEqual({
      page: 1,
      perPage: 2,
      total: 3,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false,
    })

    const second = await getBlogPosts({ page: 2, perPage: 2 })
    expect(second.posts.map((post) => post.slug)).toEqual(['react-a11y'])

    const oldest = await getBlogPosts({ sort: 'oldest' })
    expect(oldest.posts[0]?.slug).toBe('react-a11y')

    const category = await getBlogPosts({ category: 'react' })
    expect(category.posts.map((post) => post.slug)).toEqual(['react-hooks', 'react-a11y'])

    const tag = await getBlogPosts({ tag: 'design' })
    expect(tag.posts.map((post) => post.slug)).toEqual(['css-layout', 'react-a11y'])

    const search = await getBlogPosts({ search: 'hooks' })
    expect(search.posts.map((post) => post.slug)).toEqual(['react-hooks'])
  })

  it('loads static detail, related posts, categories, and tags', async () => {
    const detail = await getBlogPost('react-hooks')
    expect(detail.post.title).toBe('React Hooks in practice')
    expect(detail.related.map((post) => post.slug)).toEqual(['react-a11y'])

    await expect(getBlogPost('missing')).rejects.toThrow('The requested article was not found.')

    const categories = await getBlogCategories()
    expect(categories).toEqual([
      { name: 'React', slug: 'react', postCount: 2 },
      { name: 'CSS', slug: 'css', postCount: 1 },
    ])
    const tags = await getBlogTags()
    expect(tags).toEqual([
      { name: 'Hooks', slug: 'hooks', postCount: 1 },
      { name: 'Design', slug: 'design', postCount: 2 },
    ])
  })

  it('estimates reading time from content text', () => {
    expect(estimateReadingMinutes(fixture.posts[0]?.content as never)).toBe(1)
    const long = {
      type: 'doc' as const,
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: Array.from({ length: 450 }, () => 'word').join(' ') }],
        },
      ],
    }
    expect(estimateReadingMinutes(long)).toBe(3)
  })

  it('uses the PHP API when dynamic mode is configured', async () => {
    useApiEnv()
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            posts: [],
            pagination: {
              page: 2,
              perPage: 5,
              total: 0,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: true,
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    await getBlogPosts({
      page: 2,
      perPage: 5,
      search: 'react',
      category: 'web',
      tag: 'hooks',
      sort: 'oldest',
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(
      'http://localhost:8080/api/posts?page=2&perPage=5&q=react&category=web&tag=hooks&sort=oldest',
    )
    expect(init.credentials).toBe('omit')
  })

  it('encodes slugs and surfaces API errors', async () => {
    useApiEnv()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { post: fixture.posts[0], related: [] } }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: { code: 'not_found', message: 'Article missing' },
          }),
          { status: 404 },
        ),
      )
    vi.stubGlobal('fetch', fetchMock)

    await getBlogPost('hello world')
    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://localhost:8080/api/posts/hello%20world')

    await expect(getBlogPost('missing')).rejects.toThrow('Article missing')
  })

  it('reports network failures clearly', async () => {
    useApiEnv()
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed to fetch')))
    await expect(getBlogPosts()).rejects.toThrow('We could not reach the blog service')
  })
})
