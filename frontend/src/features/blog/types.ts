export type PostStatus = 'draft' | 'published' | 'archived'

export interface TiptapMark {
  type: string
  attrs?: Record<string, unknown>
}

export interface TiptapNode {
  type: string
  attrs?: Record<string, unknown>
  content?: TiptapNode[]
  marks?: TiptapMark[]
  text?: string
}

export interface BlogContent {
  type: 'doc'
  content?: TiptapNode[]
}

export interface BlogCategoryRef {
  name: string
  slug: string
}

export interface BlogTagRef {
  name: string
  slug: string
}

export interface BlogPostSummary {
  slug: string
  sourceSlug?: string
  title: string
  excerpt: string | null
  coverImageUrl: string | null
  category: BlogCategoryRef | null
  tags: BlogTagRef[]
  isFeatured: boolean
  publishedAt: string | null
  readingMinutes: number
}

export interface BlogPostDetail extends BlogPostSummary {
  content: BlogContent
  metaTitle: string | null
  metaDescription: string | null
  updatedAt: string
}

export interface BlogCategory {
  id?: number
  name: string
  slug: string
  description?: string | null
  postCount?: number
}

export interface BlogTag {
  id?: number
  name: string
  slug: string
  postCount?: number
}

export interface BlogPagination {
  page: number
  perPage: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface BlogPostsPage {
  posts: BlogPostSummary[]
  pagination: BlogPagination
}

export interface BlogPostResponse {
  post: BlogPostDetail
  related: BlogPostSummary[]
}

export interface BlogPostsQuery {
  locale?: 'en' | 'fa'
  page?: number
  perPage?: number
  search?: string
  category?: string
  tag?: string
  sort?: 'latest' | 'oldest' | 'updated'
}

export interface StaticBlogContent {
  schemaVersion: number
  generatedAt: string
  posts: BlogPostDetail[]
  categories: BlogCategoryRef[]
  tags: BlogTagRef[]
}
