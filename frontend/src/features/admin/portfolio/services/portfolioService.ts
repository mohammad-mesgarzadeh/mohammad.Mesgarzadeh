import { adminApiRequest } from '@/features/admin/api/client'
import type { PaginationMeta } from '@/features/admin/api/types'
import type {
  AdminExperience,
  AdminExperiencePayload,
  AdminProject,
  AdminProjectCategory,
  AdminProjectPayload,
  AdminProjectsResponse,
  AdminService,
  AdminServicePayload,
  AdminSkill,
  AdminSkillCategory,
  AdminSkillPayload,
  ContentStatus,
} from '../types'

function qs(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export function listProjects(
  params: Record<string, string | number | undefined>,
): Promise<AdminProjectsResponse> {
  return adminApiRequest<AdminProjectsResponse>(`/api/admin/projects${qs(params)}`)
}

export function getProject(id: string | number): Promise<AdminProject> {
  return adminApiRequest<{ project: AdminProject }>(`/api/admin/projects/${id}`).then(
    (data) => data.project,
  )
}

export function createProject(payload: AdminProjectPayload): Promise<AdminProject> {
  return adminApiRequest<{ project: AdminProject }>('/api/admin/projects', {
    method: 'POST',
    body: payload,
    csrf: true,
  }).then((data) => data.project)
}

export function updateProject(
  id: string | number,
  payload: AdminProjectPayload,
): Promise<AdminProject> {
  return adminApiRequest<{ project: AdminProject }>(`/api/admin/projects/${id}`, {
    method: 'PUT',
    body: payload,
    csrf: true,
  }).then((data) => data.project)
}

export function updateProjectStatus(
  id: string | number,
  status: ContentStatus,
): Promise<AdminProject> {
  return adminApiRequest<{ project: AdminProject }>(`/api/admin/projects/${id}/status`, {
    method: 'PATCH',
    body: { status },
    csrf: true,
  }).then((data) => data.project)
}

export function listProjectCategories(): Promise<AdminProjectCategory[]> {
  return adminApiRequest<{ categories: AdminProjectCategory[] }>(
    '/api/admin/project-categories',
  ).then((data) => data.categories)
}

export function createProjectCategory(payload: {
  id: string
  label: string
  shortLabel: string
  displayOrder: number
}): Promise<AdminProjectCategory> {
  return adminApiRequest<{ category: AdminProjectCategory }>('/api/admin/project-categories', {
    method: 'POST',
    body: payload,
    csrf: true,
  }).then((data) => data.category)
}

export function updateProjectCategory(
  id: string,
  payload: { label: string; shortLabel: string; displayOrder: number },
): Promise<AdminProjectCategory> {
  return adminApiRequest<{ category: AdminProjectCategory }>(
    `/api/admin/project-categories/${encodeURIComponent(id)}`,
    { method: 'PUT', body: payload, csrf: true },
  ).then((data) => data.category)
}

export function deleteProjectCategory(id: string): Promise<void> {
  return adminApiRequest<{ deleted: boolean }>(
    `/api/admin/project-categories/${encodeURIComponent(id)}`,
    { method: 'DELETE', csrf: true },
  ).then(() => undefined)
}

export interface ServiceListResult {
  services: AdminService[]
  pagination: PaginationMeta
}

export function listServices(
  params: Record<string, string | number | boolean | undefined>,
): Promise<ServiceListResult> {
  return adminApiRequest<ServiceListResult>(`/api/admin/services${qs(params)}`)
}

export function getService(id: string): Promise<AdminService> {
  return adminApiRequest<{ service: AdminService }>(
    `/api/admin/services/${encodeURIComponent(id)}`,
  ).then((data) => data.service)
}

export function createService(
  payload: AdminServicePayload & { id: string },
): Promise<AdminService> {
  return adminApiRequest<{ service: AdminService }>('/api/admin/services', {
    method: 'POST',
    body: payload,
    csrf: true,
  }).then((data) => data.service)
}

export function updateService(id: string, payload: AdminServicePayload): Promise<AdminService> {
  return adminApiRequest<{ service: AdminService }>(
    `/api/admin/services/${encodeURIComponent(id)}`,
    { method: 'PUT', body: payload, csrf: true },
  ).then((data) => data.service)
}

export function updateServiceStatus(id: string, isActive: boolean): Promise<AdminService> {
  return adminApiRequest<{ service: AdminService }>(
    `/api/admin/services/${encodeURIComponent(id)}/status`,
    { method: 'PATCH', body: { isActive }, csrf: true },
  ).then((data) => data.service)
}

export interface SkillListResult {
  skills: AdminSkill[]
  categories: AdminSkillCategory[]
  pagination: PaginationMeta
}

export function listSkills(
  params: Record<string, string | number | boolean | undefined>,
): Promise<SkillListResult> {
  return adminApiRequest<SkillListResult>(`/api/admin/skills${qs(params)}`)
}

export function getSkill(id: string | number): Promise<AdminSkill> {
  return adminApiRequest<{ skill: AdminSkill }>(`/api/admin/skills/${id}`).then(
    (data) => data.skill,
  )
}

export function createSkill(payload: AdminSkillPayload): Promise<AdminSkill> {
  return adminApiRequest<{ skill: AdminSkill }>('/api/admin/skills', {
    method: 'POST',
    body: payload,
    csrf: true,
  }).then((data) => data.skill)
}

export function updateSkill(id: string | number, payload: AdminSkillPayload): Promise<AdminSkill> {
  return adminApiRequest<{ skill: AdminSkill }>(`/api/admin/skills/${id}`, {
    method: 'PUT',
    body: payload,
    csrf: true,
  }).then((data) => data.skill)
}

export function deleteSkill(id: string | number): Promise<void> {
  return adminApiRequest<{ deleted: boolean }>(`/api/admin/skills/${id}`, {
    method: 'DELETE',
    csrf: true,
  }).then(() => undefined)
}

export function listSkillCategories(): Promise<AdminSkillCategory[]> {
  return adminApiRequest<{ categories: AdminSkillCategory[] }>('/api/admin/skill-categories').then(
    (data) => data.categories,
  )
}

export function createSkillCategory(payload: {
  id: string
  title: string
  description: string
  displayOrder: number
}): Promise<AdminSkillCategory> {
  return adminApiRequest<{ category: AdminSkillCategory }>('/api/admin/skill-categories', {
    method: 'POST',
    body: payload,
    csrf: true,
  }).then((data) => data.category)
}

export function updateSkillCategory(
  id: string,
  payload: { title: string; description: string; displayOrder: number },
): Promise<AdminSkillCategory> {
  return adminApiRequest<{ category: AdminSkillCategory }>(
    `/api/admin/skill-categories/${encodeURIComponent(id)}`,
    { method: 'PUT', body: payload, csrf: true },
  ).then((data) => data.category)
}

export function deleteSkillCategory(id: string): Promise<void> {
  return adminApiRequest<{ deleted: boolean }>(
    `/api/admin/skill-categories/${encodeURIComponent(id)}`,
    { method: 'DELETE', csrf: true },
  ).then(() => undefined)
}

export interface ExperienceListResult {
  experiences: AdminExperience[]
  pagination: PaginationMeta
}

export function listExperiences(
  params: Record<string, string | number | undefined>,
): Promise<ExperienceListResult> {
  return adminApiRequest<ExperienceListResult>(`/api/admin/experiences${qs(params)}`)
}

export function getExperience(id: string | number): Promise<AdminExperience> {
  return adminApiRequest<{ experience: AdminExperience }>(`/api/admin/experiences/${id}`).then(
    (data) => data.experience,
  )
}

export function createExperience(payload: AdminExperiencePayload): Promise<AdminExperience> {
  return adminApiRequest<{ experience: AdminExperience }>('/api/admin/experiences', {
    method: 'POST',
    body: payload,
    csrf: true,
  }).then((data) => data.experience)
}

export function updateExperience(
  id: string | number,
  payload: AdminExperiencePayload,
): Promise<AdminExperience> {
  return adminApiRequest<{ experience: AdminExperience }>(`/api/admin/experiences/${id}`, {
    method: 'PUT',
    body: payload,
    csrf: true,
  }).then((data) => data.experience)
}

export function updateExperienceStatus(
  id: string | number,
  status: ContentStatus,
): Promise<AdminExperience> {
  return adminApiRequest<{ experience: AdminExperience }>(`/api/admin/experiences/${id}/status`, {
    method: 'PATCH',
    body: { status },
    csrf: true,
  }).then((data) => data.experience)
}

export function deleteExperience(id: string | number): Promise<void> {
  return adminApiRequest<{ deleted: boolean }>(`/api/admin/experiences/${id}`, {
    method: 'DELETE',
    csrf: true,
  }).then(() => undefined)
}
