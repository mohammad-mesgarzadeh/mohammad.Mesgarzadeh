import type { PaginationMeta } from '@/features/admin/api/types'
import type { BlogContent, PostStatus } from '@/features/blog/types'

export interface AdminCategoryRef {
  id: number
  name: string
  slug: string
}

export interface AdminTagRef {
  id: number
  name: string
  slug: string
}

export interface AdminPostSummary {
  id: number
  title: string
  slug: string
  excerpt: string | null
  coverImageUrl: string | null
  status: PostStatus
  isFeatured: boolean
  category: AdminCategoryRef | null
  tags: AdminTagRef[]
  metaTitle: string | null
  metaDescription: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  readingMinutes: number
}

export interface AdminPost extends AdminPostSummary {
  content: BlogContent
}

export interface AdminPostsPage {
  posts: AdminPostSummary[]
  pagination: PaginationMeta
}

export interface AdminPostsQuery {
  page?: number
  perPage?: number
  q?: string
  status?: PostStatus | ''
  categoryId?: number | ''
  tagId?: number | ''
  sort?: string
}

export interface AdminCategory {
  id: number
  name: string
  slug: string
  description: string | null
  postCount: number
  createdAt: string
  updatedAt: string
}

export interface AdminTag {
  id: number
  name: string
  slug: string
  postCount: number
  createdAt: string
  updatedAt: string
}

export interface AdminPostPayload {
  title: string
  slug: string
  excerpt: string | null
  content: BlogContent
  coverImageUrl: string | null
  categoryId: number | null
  tagIds: number[]
  isFeatured: boolean
  metaTitle: string | null
  metaDescription: string | null
  status?: PostStatus
}
