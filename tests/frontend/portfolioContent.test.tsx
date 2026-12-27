import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { PortfolioContentProvider } from '@/features/portfolio/PortfolioContentProvider'
import { ProjectsPage } from '@/features/projects/ProjectsPage'
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage'
import { ExperienceSection } from '@/features/about/ExperienceSection'
import type { PortfolioSnapshot } from '@/features/portfolio/contentSource'

const mocks = vi.hoisted(() => ({ load: vi.fn() }))
vi.mock('@/features/portfolio/contentSource', () => ({
  loadPortfolioSnapshot: mocks.load,
  resolvePortfolioAssetUrl: (url: string) => url,
}))

const snapshot: PortfolioSnapshot = {
  projectCategories: [
    { id: 'applications' as never, label: 'Web applications', shortLabel: 'Applications' },
    { id: 'tools' as never, label: 'Tools', shortLabel: 'Tools' },
  ],
  projects: [
    {
      slug: 'taskflow',
      title: 'TaskFlow',
      description: 'Project management platform',
      category: 'applications' as never,
      featured: true,
      features: ['Issue tracking', 'Kanban boards'],
      technologies: ['React', 'TypeScript'],
      link: 'https://github.com/example/taskflow',
      linkKind: 'source',
      image: '/portfolio/taskflow.webp',
      imageAlt: 'TaskFlow screenshot',
      imageWidth: 1200,
      imageHeight: 800,
      accent: 'forest',
    },
    {
      slug: 'weather-app',
      title: 'Weather App',
      description: 'Weather lookup tool',
      category: 'tools' as never,
      featured: false,
      features: ['Live API'],
      technologies: ['JavaScript'],
      link: 'https://example.test/weather',
      linkKind: 'live',
      image: '/portfolio/weather.webp',
      imageAlt: 'Weather screenshot',
      imageWidth: 1200,
      imageHeight: 800,
      accent: 'navy',
    },
  ],
  services: [
    {
      id: 'website-development',
      number: '01',
      title: 'Website Development',
      summary: 'Responsive websites',
      deliverables: ['Layouts'],
      relatedProjectSlugs: ['taskflow'],
    },
  ],
  skillGroups: [
    {
      id: 'frameworks',
      title: 'Frameworks',
      description: 'Tools',
      skills: [{ name: 'React', logo: '/skills/react-original.svg' }],
    },
  ],
  skillCategories: [],
  experiences: [],
}

function renderWithProvider(ui: ReactNode, path = '/projects') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PortfolioContentProvider>
        <Routes>
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:slug" element={<ProjectDetailPage />} />
          <Route path="/about" element={<ExperienceSection />} />
          <Route path="*" element={ui} />
        </Routes>
      </PortfolioContentProvider>
    </MemoryRouter>,
  )
}

describe('public portfolio content', () => {
  beforeEach(() => {
    mocks.load.mockReset()
    mocks.load.mockResolvedValue(snapshot)
  })

  it('loads projects from the content source and filters by category', async () => {
    const user = userEvent.setup()
    renderWithProvider(<div />)
    expect(await screen.findByText('TaskFlow')).toBeInTheDocument()
    expect(screen.getByText('Weather App')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Tools/ }))
    expect(screen.getByText('Weather App')).toBeInTheDocument()
    expect(screen.queryByText('TaskFlow')).not.toBeInTheDocument()
  })

  it('shows project detail and not-found behavior for unknown slugs', async () => {
    const { unmount } = renderWithProvider(<div />, '/projects/taskflow')
    expect(await screen.findByRole('heading', { name: 'TaskFlow' })).toBeInTheDocument()
    expect(screen.getByText('Issue tracking')).toBeInTheDocument()
    unmount()
    renderWithProvider(<div />, '/projects/does-not-exist')
    await waitFor(() => expect(mocks.load).toHaveBeenCalledTimes(2))
    expect(await screen.findByText(/page not found|not found|404/i)).toBeInTheDocument()
  })

  it('shows an honest empty experience state when no entries exist', async () => {
    renderWithProvider(<div />, '/about')
    expect(await screen.findByText('No experience entries published yet.')).toBeInTheDocument()
    expect(screen.getByText(/No placeholder jobs or fabricated dates/i)).toBeInTheDocument()
  })
})
