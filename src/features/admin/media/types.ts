import type { PaginationMeta } from '@/features/admin/api/types'
import type { PostStatus } from '@/features/blog/types'

export interface MediaVariant {
  url: string
  width: number
  height: number
  bytes: number
}

export interface MediaUsage {
  articleId: number
  title: string
  slug: string
  status: PostStatus
  locations: string[]
  target?: 'post' | 'project' | 'skill'
}

export interface MediaItem {
  id: number
  publicToken: string
  originalFilename: string
  mimeType: string
  fileExtension: string
  fileSize: number
  width: number
  height: number
  altText: string | null
  caption: string | null
  checksum: string
  variants: {
    thumb: MediaVariant
    medium: MediaVariant
    large: MediaVariant
  }
  publicUrl: string
  createdAt: string
  updatedAt: string
  usage?: MediaUsage[]
}

export interface MediaPage {
  media: MediaItem[]
  pagination: PaginationMeta
}

export interface MediaQuery {
  page?: number
  perPage?: number
  search?: string
  mimeType?: string
  sort?: string
}

export interface MediaMetadataPayload {
  altText?: string | null
  caption?: string | null
}
