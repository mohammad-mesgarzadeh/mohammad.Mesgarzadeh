import type { PaginationMeta } from '@/features/admin/api/types'
import type { Experience, Service } from '@/types/content'

export type ContentStatus = 'draft' | 'published' | 'archived'

export interface AdminProject {
  id: number
  slug: string
  title: string
  description: string
  longDescription: string | null
  category: string
  categoryLabel: string
  categoryShortLabel: string
  featured: boolean
  features: string[]
  technologies: string[]
  link: string
  linkKind: 'live' | 'source'
  githubUrl: string | null
  liveUrl: string | null
  image: string
  imageAlt: string
  imageWidth: number | null
  imageHeight: number | null
  accent: string
  status: ContentStatus
  displayOrder: number
  metaTitle: string | null
  metaDescription: string | null
  isImported: boolean
  createdAt: string
  updatedAt: string
}

export interface AdminProjectPayload {
  title: string
  slug: string
  shortDescription: string
  description: string | null
  categoryId: string
  features: string[]
  technologies: string[]
  githubUrl: string | null
  liveUrl: string | null
  coverImageUrl: string | null
  imageAlt: string | null
  imageWidth: number | null
  imageHeight: number | null
  accent: string
  featured: boolean
  displayOrder: number
  metaTitle: string | null
  metaDescription: string | null
  status?: ContentStatus
}

export interface AdminProjectCategory {
  id: string
  label: string
  shortLabel: string
  displayOrder: number
  projectCount?: number
}

export interface AdminProjectsResponse {
  projects: AdminProject[]
  categories: AdminProjectCategory[]
  pagination: PaginationMeta
}

export interface AdminService extends Omit<Service, 'number'> {
  number: string
  detailedDescription: string | null
  icon: string | null
  displayOrder: number
  isActive: boolean
  isImported: boolean
  contactMessageCount: number
  createdAt: string
  updatedAt: string
  warning?: string
}

export interface AdminServicePayload {
  id?: string
  number: string
  title: string
  summary: string
  detailedDescription: string | null
  icon: string | null
  deliverables: string[]
  relatedProjectSlugs: string[]
  displayOrder: number
  isActive: boolean
}

export interface AdminSkill {
  id: number
  name: string
  slug: string
  categoryId: string
  categoryTitle: string
  icon: string | null
  logo: string
  displayOrder: number
  featured: boolean
  isActive: boolean
  isImported: boolean
  createdAt: string
  updatedAt: string
}

export interface AdminSkillPayload {
  name: string
  slug: string
  categoryId: string
  icon: string | null
  displayOrder: number
  featured: boolean
  isActive: boolean
}

export interface AdminSkillCategory {
  id: string
  title: string
  description: string
  displayOrder: number
  skillCount: number
}

export interface AdminExperience extends Experience {
  id: number
  displayOrder: number
  status: ContentStatus
  createdAt: string
  updatedAt: string
}

export type AdminExperiencePayload = Omit<AdminExperience, 'id' | 'createdAt' | 'updatedAt'>
