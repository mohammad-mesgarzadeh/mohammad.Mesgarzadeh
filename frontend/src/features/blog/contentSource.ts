import staticContentRaw from '@/data/generated/blog.json'
import staticContentFaRaw from '@/data/generated/blog.fa.json'
import i18n from '@/i18n'
import type { Locale } from '@/i18n/config'
import { registerPostSlugTranslations } from '@/i18n/slugTranslations'
import type {
  BlogCategory,
  BlogContent,
  BlogPagination,
  BlogPostDetail,
  BlogPostResponse,
  BlogPostsPage,
  BlogPostsQuery,
  BlogPostSummary,
  BlogTag,
  StaticBlogContent,
  TiptapNode,
} from './types'

export interface BlogRuntimeEnv {
  VITE_BLOG_MODE?: string
  VITE_CONTACT_MODE?: string
  VITE_API_BASE_URL?: string
}

export type BlogMode = 'api' | 'static'

export function getBlogMode(env: BlogRuntimeEnv = import.meta.env): BlogMode {
  const explicit = env.VITE_BLOG_MODE?.trim().toLowerCase()
  if (explicit === 'api' || explicit === 'static') {
    return explicit
  }
  if (
    (env.VITE_API_BASE_URL?.trim() ?? '') !== '' ||
    (env.VITE_CONTACT_MODE?.trim().toLowerCase() ?? '') === 'api'
  ) {
    return 'api'
  }
  return 'static'
}

export function getBlogApiBaseUrl(env: BlogRuntimeEnv = import.meta.env): string {
  return (env.VITE_API_BASE_URL?.trim() ?? '').replace(/\/+$/, '')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function apiGet<T>(path: string, locale: Locale, signal?: AbortSignal): Promise<T> {
  const baseUrl = getBlogApiBaseUrl()
  let response: Response
  const localeSuffix = locale === 'fa' ? `${path.includes('?') ? '&' : '?'}locale=fa` : ''
  try {
    response = await fetch(`${baseUrl}${path}${localeSuffix}`, {
      headers: { Accept: 'application/json', 'X-Locale': locale },
      credentials: 'omit',
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new Error(i18n.t('errors:blogUnreachable', { lng: locale }))
  }

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    if (isRecord(payload) && isRecord(payload.error) && typeof payload.error.message === 'string') {
      const error = new Error(payload.error.message) as Error & { code?: string }
      if (typeof payload.error.code === 'string') {
        error.code = payload.error.code
      }
      throw error
    }
    throw new Error(i18n.t('errors:blogUnexpected', { lng: locale }))
  }
  if (!isRecord(payload) || payload.success !== true || !('data' in payload)) {
    throw new Error(i18n.t('errors:blogUnexpected', { lng: locale }))
  }
  return payload.data as T
}

function currentLocale(): 'en' | 'fa' {
  return i18n.language === 'fa' ? 'fa' : 'en'
}

function currentStaticContent(locale: Locale = currentLocale()): StaticBlogContent {
  const raw = (locale === 'fa'
    ? staticContentFaRaw
    : staticContentRaw) as unknown as Partial<StaticBlogContent>
  return {
    schemaVersion: typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1,
    generatedAt: typeof raw.generatedAt === 'string' ? raw.generatedAt : '',
    posts: Array.isArray(raw.posts) ? raw.posts : [],
    categories: Array.isArray(raw.categories) ? raw.categories : [],
    tags: Array.isArray(raw.tags) ? raw.tags : [],
  }
}

export function nodePlainText(node: TiptapNode | BlogContent | undefined): string {
  if (!node) {
    return ''
  }
  if ('text' in node && typeof node.text === 'string') {
    return node.text
  }
  const children = Array.isArray(node.content) ? node.content : []
  return children.map((child) => nodePlainText(child)).join(' ')
}

function normalize(value: string): string {
  return value.toLocaleLowerCase()
}

function toSummary(post: BlogPostDetail): BlogPostSummary {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    coverImageUrl: post.coverImageUrl,
    category: post.category,
    tags: post.tags ?? [],
    isFeatured: Boolean(post.isFeatured),
    publishedAt: post.publishedAt,
    readingMinutes: post.readingMinutes,
  }
}

function timestamp(value: string | null): number {
  if (!value) {
    return 0
  }
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`
  const parsed = Date.parse(normalized)
  return Number.isNaN(parsed) ? 0 : parsed
}

function paginate(posts: BlogPostSummary[], page: number, perPage: number): BlogPostsPage {
  const safePerPage = Math.min(50, Math.max(1, perPage))
  const total = posts.length
  const totalPages = Math.max(1, Math.ceil(total / safePerPage))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * safePerPage
  const pagination: BlogPagination = {
    page: safePage,
    perPage: safePerPage,
    total,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPreviousPage: safePage > 1,
  }
  return { posts: posts.slice(start, start + safePerPage), pagination }
}

function filterStaticPosts(content: StaticBlogContent, query: BlogPostsQuery): BlogPostDetail[] {
  const search = query.search?.trim().toLocaleLowerCase() ?? ''
  const category = query.category?.trim() ?? ''
  const tag = query.tag?.trim() ?? ''

  let posts = content.posts.filter((post) => {
    if (category !== '' && post.category?.slug !== category) {
      return false
    }
    if (tag !== '' && !(post.tags ?? []).some((entry) => entry.slug === tag)) {
      return false
    }
    if (search !== '') {
      const haystack = normalize(
        `${post.title} ${post.excerpt ?? ''} ${nodePlainText(post.content)}`,
      )
      if (!haystack.includes(search)) {
        return false
      }
    }
    return true
  })

  const sort = query.sort ?? 'latest'
  posts = [...posts].sort((a, b) => {
    if (sort === 'oldest') {
      return timestamp(a.publishedAt) - timestamp(b.publishedAt)
    }
    if (sort === 'updated') {
      return timestamp(b.updatedAt) - timestamp(a.updatedAt)
    }
    return timestamp(b.publishedAt) - timestamp(a.publishedAt)
  })
  return posts
}

function relatedStaticPosts(content: StaticBlogContent, post: BlogPostDetail): BlogPostSummary[] {
  const tagSlugs = new Set((post.tags ?? []).map((tag) => tag.slug))
  return content.posts
    .filter((candidate) => candidate.slug !== post.slug)
    .map((candidate) => {
      let score = 0
      if (post.category && candidate.category?.slug === post.category.slug) {
        score += 2
      }
      for (const tag of candidate.tags ?? []) {
        if (tagSlugs.has(tag.slug)) {
          score += 1
        }
      }
      return { candidate, score }
    })
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        timestamp(b.candidate.publishedAt) - timestamp(a.candidate.publishedAt),
    )
    .slice(0, 3)
    .map((entry) => toSummary(entry.candidate))
}

function staticCategories(content: StaticBlogContent): BlogCategory[] {
  const counts = new Map<string, number>()
  for (const post of content.posts) {
    if (post.category) {
      counts.set(post.category.slug, (counts.get(post.category.slug) ?? 0) + 1)
    }
  }
  return content.categories.map((category) => ({
    name: category.name,
    slug: category.slug,
    postCount: counts.get(category.slug) ?? 0,
  }))
}

function staticTags(content: StaticBlogContent): BlogTag[] {
  const counts = new Map<string, number>()
  for (const post of content.posts) {
    for (const tag of post.tags ?? []) {
      counts.set(tag.slug, (counts.get(tag.slug) ?? 0) + 1)
    }
  }
  return content.tags.map((tag) => ({
    name: tag.name,
    slug: tag.slug,
    postCount: counts.get(tag.slug) ?? 0,
  }))
}

function staticBlogPostsPage(
  query: BlogPostsQuery,
  locale: Locale = currentLocale(),
): BlogPostsPage {
  const content = currentStaticContent(locale)
  registerStaticSlugs(content, locale)
  const posts = filterStaticPosts(content, query).map(toSummary)
  return paginate(posts, query.page ?? 1, query.perPage ?? 9)
}

function registerStaticSlugs(content: StaticBlogContent, locale: Locale): void {
  registerPostSlugTranslations(
    content.posts.map((post) => ({
      slug: post.slug,
      sourceSlug: post.sourceSlug,
      locale,
    })),
  )
}

function staticBlogPostResponse(
  slug: string,
  locale: Locale = currentLocale(),
): BlogPostResponse | null {
  const content = currentStaticContent(locale)
  registerStaticSlugs(content, locale)
  const post = content.posts.find((entry) => entry.slug === slug || entry.sourceSlug === slug)
  if (!post) {
    return null
  }
  return { post, related: relatedStaticPosts(content, post) }
}

export async function getBlogPosts(
  query: BlogPostsQuery = {},
  localeArg?: Locale,
  signal?: AbortSignal,
): Promise<BlogPostsPage> {
  const locale: Locale = localeArg ?? query.locale ?? currentLocale()
  if (getBlogMode() === 'api') {
    const params = new URLSearchParams()
    if (query.page !== undefined) {
      params.set('page', String(query.page))
    }
    if (query.perPage !== undefined) {
      params.set('perPage', String(query.perPage))
    }
    if (query.search?.trim()) {
      params.set('q', query.search.trim())
    }
    if (query.category?.trim()) {
      params.set('category', query.category.trim())
    }
    if (query.tag?.trim()) {
      params.set('tag', query.tag.trim())
    }
    if (query.sort) {
      params.set('sort', query.sort)
    }
    const suffix = params.toString()
    return apiGet<BlogPostsPage>(`/api/posts${suffix ? `?${suffix}` : ''}`, locale, signal)
  }

  return staticBlogPostsPage(query, locale)
}

export async function getBlogPost(
  slug: string,
  locale: Locale = currentLocale(),
  signal?: AbortSignal,
): Promise<BlogPostResponse> {
  if (getBlogMode() === 'api') {
    return apiGet<BlogPostResponse>(`/api/posts/${encodeURIComponent(slug)}`, locale, signal)
  }

  const response = staticBlogPostResponse(slug, locale)
  if (!response) {
    const error = new Error(i18n.t('errors:articleNotFound', { lng: locale })) as Error & {
      code?: string
    }
    error.code = 'not_found'
    throw error
  }
  return response
}

export async function getBlogCategories(
  locale: Locale = currentLocale(),
  signal?: AbortSignal,
): Promise<BlogCategory[]> {
  if (getBlogMode() === 'api') {
    const data = await apiGet<{ categories: BlogCategory[] }>('/api/categories', locale, signal)
    return data.categories
  }
  return staticCategories(currentStaticContent(locale))
}

export async function getBlogTags(
  locale: Locale = currentLocale(),
  signal?: AbortSignal,
): Promise<BlogTag[]> {
  if (getBlogMode() === 'api') {
    const data = await apiGet<{ tags: BlogTag[] }>('/api/tags', locale, signal)
    return data.tags
  }
  return staticTags(currentStaticContent(locale))
}

// Synchronous helpers for static mode. The loader argument is compared against
// the module's internal loader so mocked loaders (tests, overrides) keep using
// the asynchronous loading/skeleton path. API mode always loads asynchronously.
export function getInitialBlogPosts(
  query: BlogPostsQuery = {},
  loader: typeof getBlogPosts = getBlogPosts,
  locale: Locale = currentLocale(),
): BlogPostsPage | null {
  if (getBlogMode() === 'api' || loader !== getBlogPosts) {
    return null
  }
  return staticBlogPostsPage(query, locale)
}

export function getInitialBlogPost(
  slug: string,
  loader: typeof getBlogPost = getBlogPost,
  locale: Locale = currentLocale(),
): BlogPostResponse | null {
  if (getBlogMode() === 'api' || loader !== getBlogPost) {
    return null
  }
  return staticBlogPostResponse(slug, locale)
}

export function getInitialBlogCategories(
  loader: typeof getBlogCategories = getBlogCategories,
  locale: Locale = currentLocale(),
): BlogCategory[] | null {
  if (getBlogMode() === 'api' || loader !== getBlogCategories) {
    return null
  }
  return staticCategories(currentStaticContent(locale))
}

export function getInitialBlogTags(
  loader: typeof getBlogTags = getBlogTags,
  locale: Locale = currentLocale(),
): BlogTag[] | null {
  if (getBlogMode() === 'api' || loader !== getBlogTags) {
    return null
  }
  return staticTags(currentStaticContent(locale))
}

export function estimateReadingMinutes(content: BlogContent | undefined): number {
  const words = nodePlainText(content).trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 200))
}

export function resolveAssetUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null
  }
  const trimmed = url.trim()
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed
  }
  if (getBlogMode() === 'api' && trimmed.startsWith('/media/')) {
    return `${getBlogApiBaseUrl()}${trimmed}`
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '')
  if (trimmed.startsWith('/')) {
    return `${base}${trimmed}`
  }
  if (trimmed.startsWith('media/')) {
    return `${base}/${trimmed}`
  }
  return trimmed
}
