import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminApiError } from '@/features/admin/api/client'
import { AdminProjectsPage } from '@/features/admin/portfolio/pages/AdminProjectsPage'
import { AdminProjectFormPage } from '@/features/admin/portfolio/pages/AdminProjectFormPage'
import { AdminServicesPage } from '@/features/admin/portfolio/pages/AdminServicesPage'
import { AdminServiceFormPage } from '@/features/admin/portfolio/pages/AdminServiceFormPage'
import { AdminSkillsPage } from '@/features/admin/portfolio/pages/AdminSkillsPage'
import { AdminSkillCategoriesPage } from '@/features/admin/portfolio/pages/AdminSkillCategoriesPage'
import { AdminExperiencePage } from '@/features/admin/portfolio/pages/AdminExperiencePage'
import { AdminExperienceFormPage } from '@/features/admin/portfolio/pages/AdminExperienceFormPage'
import type {
  AdminExperience,
  AdminProject,
  AdminService,
  AdminSkill,
  AdminSkillCategory,
} from '@/features/admin/portfolio/types'

const mocks = vi.hoisted(() => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
  updateProjectStatus: vi.fn(),
  listProjectCategories: vi.fn(),
  createProjectCategory: vi.fn(),
  updateProjectCategory: vi.fn(),
  deleteProjectCategory: vi.fn(),
  listServices: vi.fn(),
  getService: vi.fn(),
  createService: vi.fn(),
  updateService: vi.fn(),
  updateServiceStatus: vi.fn(),
  listSkills: vi.fn(),
  getSkill: vi.fn(),
  createSkill: vi.fn(),
  updateSkill: vi.fn(),
  deleteSkill: vi.fn(),
  listSkillCategories: vi.fn(),
  createSkillCategory: vi.fn(),
  updateSkillCategory: vi.fn(),
  deleteSkillCategory: vi.fn(),
  listExperiences: vi.fn(),
  getExperience: vi.fn(),
  createExperience: vi.fn(),
  updateExperience: vi.fn(),
  updateExperienceStatus: vi.fn(),
  deleteExperience: vi.fn(),
}))

vi.mock('@/features/admin/portfolio/services/portfolioService', () => ({ ...mocks }))
vi.mock('@/features/admin/media/components/MediaPicker', () => ({
  MediaPicker: ({
    open,
    onSelect,
  }: {
    open: boolean
    onSelect: (media: {
      variants: { large: { url: string } }
      altText: string | null
      width: number
      height: number
    }) => void
  }) =>
    open ? (
      <button
        type="button"
        onClick={() =>
          onSelect({
            variants: { large: { url: '/media/' + 'a'.repeat(32) + '/large' } },
            altText: 'Picked cover alt',
            width: 1200,
            height: 800,
          })
        }
      >
        Pick project cover
      </button>
    ) : null,
}))

const project: AdminProject = {
  id: 1,
  slug: 'taskflow',
  title: 'TaskFlow',
  description: 'Project management platform',
  longDescription: null,
  category: 'applications',
  categoryLabel: 'Web applications',
  categoryShortLabel: 'Applications',
  featured: true,
  features: ['Issue tracking'],
  technologies: ['React'],
  link: 'https://github.com/example/taskflow',
  linkKind: 'source',
  githubUrl: 'https://github.com/example/taskflow',
  liveUrl: null,
  image: 'portfolio/taskflow.webp',
  imageAlt: 'TaskFlow cover',
  imageWidth: 1200,
  imageHeight: 800,
  accent: 'forest',
  status: 'draft',
  displayOrder: 10,
  metaTitle: null,
  metaDescription: null,
  isImported: true,
  createdAt: '2026-03-01 10:00:00',
  updatedAt: '2026-03-02 10:00:00',
}
const categories = [
  { id: 'applications', label: 'Web applications', shortLabel: 'Applications', displayOrder: 10 },
  { id: 'tools', label: 'Tools', shortLabel: 'Tools', displayOrder: 20 },
]
const service: AdminService = {
  id: 'website-development',
  number: '01',
  title: 'Website Development',
  summary: 'Responsive websites',
  detailedDescription: null,
  icon: 'globe',
  deliverables: ['Layouts'],
  relatedProjectSlugs: ['taskflow'],
  displayOrder: 10,
  isActive: true,
  isImported: true,
  contactMessageCount: 2,
  createdAt: '2026-03-01 10:00:00',
  updatedAt: '2026-03-02 10:00:00',
}
const skill: AdminSkill = {
  id: 5,
  name: 'React',
  slug: 'react',
  categoryId: 'frameworks-styling',
  categoryTitle: 'Frameworks & Styling',
  icon: 'skills/react-original.svg',
  logo: 'skills/react-original.svg',
  displayOrder: 10,
  featured: true,
  isActive: true,
  isImported: true,
  createdAt: '2026-03-01 10:00:00',
  updatedAt: '2026-03-02 10:00:00',
}
const skillCategory: AdminSkillCategory = {
  id: 'frameworks-styling',
  title: 'Frameworks & Styling',
  description: 'Tools',
  displayOrder: 10,
  skillCount: 1,
}
const experience: AdminExperience = {
  id: 3,
  positionTitle: 'Frontend Developer',
  organization: 'Example Studio',
  employmentType: 'Full-time',
  location: 'Remote',
  description: 'Built interfaces.',
  startDate: '2024-01-01',
  endDate: null,
  isCurrent: true,
  technologies: ['React'],
  displayOrder: 10,
  status: 'draft',
  createdAt: '2026-03-01 10:00:00',
  updatedAt: '2026-03-02 10:00:00',
}

function resetMocks() {
  for (const mock of Object.values(mocks)) mock.mockReset()
}

describe('admin portfolio modules', () => {
  beforeEach(() => {
    resetMocks()
    mocks.listProjectCategories.mockResolvedValue(categories)
    mocks.listSkillCategories.mockResolvedValue([skillCategory])
  })

  it('lists projects and publishes a draft project', async () => {
    mocks.listProjects.mockResolvedValue({
      projects: [project],
      categories,
      pagination: {
        page: 1,
        perPage: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    })
    mocks.updateProjectStatus.mockResolvedValue({ ...project, status: 'published' })
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <Routes>
          <Route path="/admin/projects" element={<AdminProjectsPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('link', { name: 'TaskFlow' })).toBeInTheDocument()
    expect(screen.getByText('/taskflow')).toBeInTheDocument()
    expect(screen.getAllByText('Web applications').length).toBeGreaterThanOrEqual(1)
    await user.click(screen.getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(mocks.updateProjectStatus).toHaveBeenCalledWith(1, 'published'))
  })

  it('creates a project with Media Library cover selection', async () => {
    mocks.listProjectCategories.mockResolvedValue(categories)
    mocks.createProject.mockResolvedValue({
      ...project,
      id: 9,
      title: 'New Project',
      slug: 'new-project',
    })
    mocks.getProject.mockResolvedValue({
      ...project,
      id: 9,
      title: 'New Project',
      slug: 'new-project',
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin/projects/create']}>
        <Routes>
          <Route path="/admin/projects/create" element={<AdminProjectFormPage />} />
          <Route path="/admin/projects/:id/edit" element={<AdminProjectFormPage />} />
        </Routes>
      </MemoryRouter>,
    )
    await user.type(await screen.findByLabelText('Title'), 'New Project')
    expect(screen.getByLabelText('Slug')).toHaveValue('new-project')
    await user.selectOptions(screen.getByLabelText('Category'), 'applications')
    await user.type(screen.getByLabelText('Short description'), 'Fresh project summary')
    await user.type(screen.getByLabelText('GitHub URL'), 'https://github.com/example/new-project')
    await user.click(screen.getByRole('button', { name: 'Choose from Media Library' }))
    await user.click(await screen.findByRole('button', { name: 'Pick project cover' }))
    expect(screen.getByAltText('Project cover preview')).toHaveAttribute(
      'src',
      '/media/' + 'a'.repeat(32) + '/large',
    )
    await user.click(screen.getByRole('button', { name: 'Save draft' }))
    await waitFor(() =>
      expect(mocks.createProject).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'New Project',
          slug: 'new-project',
          categoryId: 'applications',
          coverImageUrl: '/media/' + 'a'.repeat(32) + '/large',
          imageAlt: 'Picked cover alt',
          status: 'draft',
        }),
      ),
    )
  })

  it('warns about contact references when deactivating a service and keeps the stable id locked in edit', async () => {
    mocks.listServices.mockResolvedValue({
      services: [service],
      pagination: {
        page: 1,
        perPage: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    })
    mocks.updateServiceStatus.mockResolvedValue({
      ...service,
      isActive: false,
      warning:
        'This service is referenced by 2 contact message(s); historical inquiries remain intact.',
    })
    mocks.getService.mockResolvedValue(service)
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/services']}>
        <Routes>
          <Route path="/admin/services" element={<AdminServicesPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('website-development')).toBeInTheDocument()
    expect(screen.getAllByText(/Referenced by historical inquiries/i).length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Deactivate' }))
    await waitFor(() =>
      expect(mocks.updateServiceStatus).toHaveBeenCalledWith('website-development', false),
    )
    expect(await screen.findByText(/historical inquiries remain intact/i)).toBeInTheDocument()
    unmount()

    render(
      <MemoryRouter initialEntries={['/admin/services/website-development/edit']}>
        <Routes>
          <Route path="/admin/services/:id/edit" element={<AdminServiceFormPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByLabelText('Service ID')).toBeDisabled()
    expect(screen.getByText(/referenced by 2 contact messages/i)).toBeInTheDocument()
  })

  it('renders skills, deletes a skill after confirmation, and blocks deleting an in-use category', async () => {
    mocks.listSkills.mockResolvedValue({
      skills: [skill],
      categories: [skillCategory],
      pagination: {
        page: 1,
        perPage: 50,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    })
    mocks.deleteSkill.mockResolvedValue(undefined)
    mocks.deleteSkillCategory.mockRejectedValue(
      new AdminApiError(
        'skill_category_in_use',
        'This category still contains skills. Reassign or delete those skills first.',
        409,
      ),
    )
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/skills']}>
        <Routes>
          <Route path="/admin/skills" element={<AdminSkillsPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('React')).toBeInTheDocument()
    expect(screen.getAllByText('Frameworks & Styling').length).toBeGreaterThanOrEqual(1)
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }))
    await waitFor(() => expect(mocks.deleteSkill).toHaveBeenCalledWith(5))
    unmount()

    render(
      <MemoryRouter initialEntries={['/admin/skill-categories']}>
        <Routes>
          <Route path="/admin/skill-categories" element={<AdminSkillCategoriesPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('frameworks-styling')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }))
    expect(await screen.findByText(/still contains skills/i)).toBeInTheDocument()
  })

  it('validates experience dates via the API and toggles the current-position end date', async () => {
    mocks.listExperiences.mockResolvedValue({
      experiences: [experience],
      pagination: {
        page: 1,
        perPage: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    })
    mocks.createExperience.mockRejectedValue(
      new AdminApiError('validation_failed', 'Please correct the highlighted fields.', 422, {
        endDate: 'End date cannot be before the start date.',
      }),
    )
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/experience']}>
        <Routes>
          <Route path="/admin/experience" element={<AdminExperiencePage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Frontend Developer')).toBeInTheDocument()
    unmount()

    render(
      <MemoryRouter initialEntries={['/admin/experience/create']}>
        <Routes>
          <Route path="/admin/experience/create" element={<AdminExperienceFormPage />} />
        </Routes>
      </MemoryRouter>,
    )
    await user.type(await screen.findByLabelText('Position title'), 'Developer')
    await user.type(screen.getByLabelText('Organization'), 'Example')
    await user.type(screen.getByLabelText('Start date'), '2024-01-01')
    await user.type(screen.getByLabelText('End date'), '2023-01-01')
    await user.click(screen.getByRole('button', { name: 'Save draft' }))
    expect(await screen.findByText('End date cannot be before the start date.')).toBeInTheDocument()
    await user.click(screen.getByLabelText('Current position'))
    expect(screen.getByLabelText('End date')).toBeDisabled()
  })
})
