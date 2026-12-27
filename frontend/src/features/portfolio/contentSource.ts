import staticContentRaw from '@/data/generated/portfolio.json'
import staticContentFaRaw from '@/data/generated/portfolio.fa.json'
import i18n from '@/i18n'
import { registerProjectSlugTranslations } from '@/i18n/slugTranslations'
import { getBlogApiBaseUrl, getBlogMode } from '@/features/blog/contentSource'
import type { Experience, Project, ProjectCategory, Service, SkillGroup } from '@/types/content'
import type { Locale } from '@/i18n/config'

export interface PortfolioSkillCategory {
  id: string
  title: string
  description: string
  skillCount: number
  displayOrder: number
}

export interface PortfolioSnapshot {
  projects: Project[]
  projectCategories: ProjectCategory[]
  services: Service[]
  skillGroups: SkillGroup[]
  skillCategories: PortfolioSkillCategory[]
  experiences: Experience[]
}

function currentLocale(): 'en' | 'fa' {
  return i18n.language === 'fa' ? 'fa' : 'en'
}

interface ApiProject {
  slug: string
  sourceSlug?: string
  language?: 'en' | 'fa'
  translationAvailable?: boolean
  title: string
  description: string
  category: string
  categoryLabel?: string
  featured: boolean
  features: string[]
  technologies: string[]
  link: string
  linkKind: 'live' | 'source'
  image: string
  imageAlt: string
  imageWidth: number | null
  imageHeight: number | null
  accent: string
}

interface ApiService {
  id: string
  number: string
  title: string
  summary: string
  deliverables: string[]
  relatedProjectSlugs: string[]
  icon?: string | null
}

interface ApiSkillGroup {
  id: string
  title: string
  description: string
  skills: { name: string; logo: string; icon?: string | null }[]
}

interface ApiExperience {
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

export function resolvePortfolioAssetUrl(url: string | null | undefined): string {
  if (!url) {
    return ''
  }
  const trimmed = url.trim()
  if (trimmed === '' || /^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed
  }
  if (getBlogMode() === 'api' && trimmed.startsWith('/media/')) {
    return `${getBlogApiBaseUrl()}${trimmed}`
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '')
  if (trimmed.startsWith('/')) {
    return `${base}${trimmed}`
  }
  return `${base}/${trimmed}`
}

function normalizeProject(raw: ApiProject): Project {
  const accent = ['terracotta', 'navy', 'forest', 'gold', 'coral'].includes(raw.accent)
    ? (raw.accent as Project['accent'])
    : 'terracotta'
  return {
    slug: raw.slug,
    sourceSlug: raw.sourceSlug,
    language: raw.language,
    translationAvailable: raw.translationAvailable,
    title: raw.title,
    description: raw.description,
    category: raw.category as Project['category'],
    featured: Boolean(raw.featured),
    features: raw.features ?? [],
    technologies: raw.technologies ?? [],
    link: raw.link,
    linkKind: raw.linkKind === 'source' ? 'source' : 'live',
    image: resolvePortfolioAssetUrl(raw.image),
    imageAlt: raw.imageAlt || raw.title,
    imageWidth: raw.imageWidth ?? 1200,
    imageHeight: raw.imageHeight ?? 800,
    accent,
  }
}

function normalizeService(raw: ApiService): Service {
  return {
    id: raw.id,
    number: raw.number,
    title: raw.title,
    summary: raw.summary,
    deliverables: raw.deliverables ?? [],
    relatedProjectSlugs: raw.relatedProjectSlugs ?? [],
  }
}

function normalizeSkillGroup(raw: ApiSkillGroup): SkillGroup {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    skills: (raw.skills ?? []).map((skill) => ({
      name: skill.name,
      logo: resolvePortfolioAssetUrl(skill.logo || skill.icon || ''),
    })),
  }
}

function normalizeExperience(raw: ApiExperience): Experience {
  return {
    positionTitle: raw.positionTitle,
    organization: raw.organization,
    employmentType: raw.employmentType,
    location: raw.location,
    description: raw.description,
    startDate: raw.startDate,
    endDate: raw.endDate,
    isCurrent: Boolean(raw.isCurrent),
    technologies: raw.technologies ?? [],
    displayOrder: raw.displayOrder,
  }
}

async function apiGet<T>(path: string, locale: Locale, signal?: AbortSignal): Promise<T> {
  const baseUrl = getBlogApiBaseUrl()
  let response: Response
  try {
    const localeSuffix = locale === 'fa' ? `${path.includes('?') ? '&' : '?'}locale=fa` : ''
    response = await fetch(`${baseUrl}${path}${localeSuffix}`, {
      headers: { Accept: 'application/json', 'X-Locale': locale },
      credentials: 'omit',
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new Error(i18n.t('errors:portfolioUnreachable', { lng: locale }))
  }
  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }
  if (!response.ok) {
    if (typeof payload === 'object' && payload !== null && 'error' in payload) {
      const error = (payload as { error?: { message?: string } }).error
      if (error?.message) {
        throw new Error(error.message)
      }
    }
    throw new Error(i18n.t('errors:portfolioUnexpected', { lng: locale }))
  }
  if (typeof payload !== 'object' || payload === null || !('data' in payload)) {
    throw new Error(i18n.t('errors:portfolioUnexpected', { lng: locale }))
  }
  return (payload as { data: T }).data
}

function buildStaticPortfolioSnapshot(locale: Locale = currentLocale()): PortfolioSnapshot {
  const staticContent = (locale === 'fa' ? staticContentFaRaw : staticContentRaw) as unknown as {
    projects?: ApiProject[]
    projectCategories?: { id: string; label: string; shortLabel: string }[]
    services?: ApiService[]
    skillGroups?: ApiSkillGroup[]
    skillCategories?: PortfolioSkillCategory[]
    experiences?: ApiExperience[]
  }
  const projects = (staticContent.projects ?? []).map(normalizeProject)
  registerProjectSlugTranslations(
    projects.map((project) => ({
      slug: project.slug,
      sourceSlug: project.sourceSlug,
      locale,
    })),
  )
  return {
    projects,
    projectCategories: (staticContent.projectCategories ?? []).map((category) => ({
      id: category.id as ProjectCategory['id'],
      label: category.label,
      shortLabel: category.shortLabel,
    })),
    services: (staticContent.services ?? []).map(normalizeService),
    skillGroups: (staticContent.skillGroups ?? []).map(normalizeSkillGroup),
    skillCategories: staticContent.skillCategories ?? [],
    experiences: (staticContent.experiences ?? []).map(normalizeExperience),
  }
}

/**
 * Synchronous initial state for static builds so prerendered content hydrates
 * without a loading skeleton flash. API mode resolves asynchronously.
 */
export function getInitialPortfolioSnapshot(
  locale: Locale = currentLocale(),
): PortfolioSnapshot | null {
  if (getBlogMode() === 'api') {
    return null
  }
  return buildStaticPortfolioSnapshot(locale)
}

export async function loadPortfolioSnapshot(
  locale: Locale = currentLocale(),
  signal?: AbortSignal,
): Promise<PortfolioSnapshot> {
  if (getBlogMode() === 'api') {
    const [projectsData, servicesData, skillsData, categoriesData, experiencesData] =
      await Promise.all([
        apiGet<{
          projects: ApiProject[]
          categories: { id: string; label: string; shortLabel: string }[]
        }>('/api/projects', locale, signal),
        apiGet<{ services: ApiService[] }>('/api/services', locale, signal),
        apiGet<{ groups: ApiSkillGroup[]; skills: unknown[] }>('/api/skills', locale, signal),
        apiGet<{ categories: PortfolioSkillCategory[] }>('/api/skill-categories', locale, signal),
        apiGet<{ experiences: ApiExperience[] }>('/api/experiences', locale, signal),
      ])
    const projects = projectsData.projects.map(normalizeProject)
    registerProjectSlugTranslations(
      projects.map((project) => ({
        slug: project.slug,
        sourceSlug: project.sourceSlug,
        locale,
      })),
    )
    return {
      projects,
      projectCategories: projectsData.categories.map((category) => ({
        id: category.id as ProjectCategory['id'],
        label: category.label,
        shortLabel: category.shortLabel,
      })),
      services: servicesData.services.map(normalizeService),
      skillGroups: skillsData.groups.map(normalizeSkillGroup),
      skillCategories: categoriesData.categories,
      experiences: experiencesData.experiences.map(normalizeExperience),
    }
  }

  return buildStaticPortfolioSnapshot(locale)
}
