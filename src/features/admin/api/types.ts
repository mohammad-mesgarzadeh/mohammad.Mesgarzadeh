export interface AdminUser {
  id: number
  name: string
  email: string
  role: string
  lastLoginAt: string | null
  createdAt: string
}

export interface LoginResponse {
  admin: AdminUser
  csrfToken: string
}

export interface CsrfResponse {
  csrfToken: string
}

export type MessageStatus = 'new' | 'read' | 'archived'

export interface MessageSummary {
  id: number
  name: string
  email: string
  subject: string
  service: string
  status: MessageStatus
  createdAt: string
}

export interface ContactMessageDetail extends MessageSummary {
  budget: string | null
  message: string
  updatedAt: string
}

export interface PaginationMeta {
  page: number
  perPage: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface MessagesPage {
  messages: MessageSummary[]
  pagination: PaginationMeta
}

export interface MessagesQuery {
  page?: number
  perPage?: number
  status?: MessageStatus | ''
  q?: string
}

export interface DashboardCounts {
  total: number
  new: number
  read: number
  archived: number
}

export interface StatusDistributionEntry {
  status: MessageStatus
  count: number
  percentage: number
}

export interface DashboardData {
  counts: DashboardCounts
  statusDistribution: StatusDistributionEntry[]
  recentMessages: MessageSummary[]
  latestInquiryAt: string | null
  posts?: DashboardPostsMetrics
}

export interface DashboardPostsMetrics {
  counts: {
    total: number
    draft: number
    published: number
    archived: number
  }
  latestPublishedAt: string | null
  recentUpdates: {
    id: number
    title: string
    slug: string
    status: 'draft' | 'published' | 'archived'
    updatedAt: string
  }[]
}
