export type ProjectCategoryId = 'applications' | 'websites' | 'tools'

export interface ProjectCategory {
  id: ProjectCategoryId
  label: string
  shortLabel: string
}

export interface ProjectAccent {
  background: string
  foreground: string
}

export type ProjectAccentId = 'terracotta' | 'navy' | 'forest' | 'gold' | 'coral'

export interface Project {
  slug: string
  sourceSlug?: string
  language?: 'en' | 'fa'
  translationAvailable?: boolean
  title: string
  description: string
  category: ProjectCategoryId
  featured: boolean
  features: string[]
  technologies: string[]
  link: string
  linkKind: 'live' | 'source'
  image: string
  imageAlt: string
  imageWidth: number
  imageHeight: number
  accent: ProjectAccentId
}

export interface Service {
  id: string
  number: string
  title: string
  summary: string
  deliverables: string[]
  relatedProjectSlugs: string[]
}

export interface ProcessStep {
  number: string
  title: string
  description: string
}

export interface Skill {
  name: string
  logo: string
}

export interface SkillGroup {
  id: string
  title: string
  description: string
  skills: Skill[]
}

export interface Experience {
  id?: number
  positionTitle: string
  organization: string
  employmentType: string | null
  location: string | null
  description: string | null
  startDate: string
  endDate: string | null
  isCurrent: boolean
  technologies: string[]
  displayOrder?: number
}

export interface Principle {
  number: string
  title: string
  description: string
}
