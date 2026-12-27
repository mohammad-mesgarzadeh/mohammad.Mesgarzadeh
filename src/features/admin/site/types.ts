import type { AdminUser } from '@/features/admin/api/types'

export interface AdminSocialLink {
  platform: string
  label: string
  url: string
}

export interface AdminProfile {
  fullName: string
  professionalTitle: string
  shortBio: string
  biography: string | null
  location: string | null
  avatarUrl: string | null
  avatarMediaId: number | null
  publicEmail: string | null
  resumeUrl: string | null
  socialLinks: AdminSocialLink[]
  updatedAt?: string | null
}

export interface AdminProfilePayload {
  fullName: string
  professionalTitle: string
  shortBio: string
  biography: string | null
  location: string | null
  publicEmail: string | null
  resumeUrl: string | null
  avatarMediaId?: number | null
  removeAvatar?: boolean
  socialLinks: AdminSocialLink[]
}

export interface AdminIdentity {
  websiteName: string
  websiteDescription: string
  logoMediaId: number | null
  logoUrl: string | null
  faviconMediaId: number | null
  faviconUrl: string | null
  footerDescription: string | null
  footerLinks: { label: string; url: string }[]
  copyrightText: string | null
  publicContactEmail: string | null
}

export interface AdminSettingsResponse {
  identity: AdminIdentity
  socialLinks: AdminSocialLink[]
}

export interface AdminIdentityPayload {
  websiteName: string
  websiteDescription: string
  logoMediaId: number | null
  faviconMediaId: number | null
  footerDescription: string | null
  footerLinks: { label: string; url: string }[]
  copyrightText: string | null
  publicContactEmail: string | null
  socialLinks?: AdminSocialLink[]
}

export interface AdminSeo {
  defaultTitle: string
  defaultDescription: string
  ogImageMediaId: number | null
  ogImageUrl: string | null
  ogSiteName: string | null
  twitterCard: 'summary' | 'summary_large_image'
  canonicalOrigin: string
  indexable: boolean
}

export interface AccountSession {
  startedAt: string | null
  lastActivityAt: string | null
  idleTimeoutSeconds: number
  absoluteLifetimeSeconds: number
}

export interface AccountResponse {
  admin: AdminUser
  session: AccountSession
}
