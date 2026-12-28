import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ScrollToTop } from '@/app/ScrollToTop'

function Nav() {
  const navigate = useNavigate()
  return (
    <nav>
      <Link to="/projects">projects</Link>
      <Link to="/projects/taskflow">project detail</Link>
      <Link to="/fa/projects">persian projects</Link>
      <Link to="/projects?page=2">projects page 2</Link>
      <Link to="/projects?page=3">projects page 3</Link>
      <Link to="/projects/taskflow#technologies">technologies</Link>
      <button type="button" onClick={() => navigate('/blog')}>
        go blog
      </button>
    </nav>
  )
}

function renderRoutes(initialEntries: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ScrollToTop />
      <Nav />
      <Routes>
        <Route path="/projects" element={<h1>Projects</h1>} />
        <Route path="/fa/projects" element={<h1>پروژه‌ها</h1>} />
        <Route
          path="/projects/taskflow"
          element={
            <div>
              <h1>TaskFlow</h1>
              <section id="technologies">Technologies</section>
            </div>
          }
        />
        <Route path="/blog" element={<h1>Blog</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('scroll restoration on route changes', () => {
  let scrollToMock: ReturnType<typeof vi.fn>
  let scrollIntoViewMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    scrollToMock = vi.fn()
    scrollIntoViewMock = vi.fn()
    vi.stubGlobal('scrollTo', scrollToMock)
    Object.defineProperty(window.HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoViewMock,
    })
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('resets to the top when navigating from a list page to a project detail page', async () => {
    const user = userEvent.setup()
    renderRoutes(['/projects'])
    expect(scrollToMock).toHaveBeenCalledWith(0, 0)
    scrollToMock.mockClear()

    await user.click(screen.getByRole('link', { name: 'project detail' }))
    expect(await screen.findByRole('heading', { name: 'TaskFlow' })).toBeInTheDocument()
    expect(scrollToMock).toHaveBeenCalledWith(0, 0)
  })

  it('resets on programmatic navigation and between detail routes', async () => {
    const user = userEvent.setup()
    renderRoutes(['/projects/taskflow'])
    scrollToMock.mockClear()

    await user.click(screen.getByRole('button', { name: 'go blog' }))
    expect(await screen.findByRole('heading', { name: 'Blog' })).toBeInTheDocument()
    expect(scrollToMock).toHaveBeenCalledWith(0, 0)
  })

  it('preserves scroll position for a locale switch of the same logical page', async () => {
    const user = userEvent.setup()
    renderRoutes(['/projects'])
    scrollToMock.mockClear()

    await user.click(screen.getByRole('link', { name: 'persian projects' }))
    expect(await screen.findByRole('heading', { name: 'پروژه‌ها' })).toBeInTheDocument()
    expect(scrollToMock).not.toHaveBeenCalled()

    await user.click(screen.getByRole('link', { name: 'projects' }))
    expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument()
    expect(scrollToMock).not.toHaveBeenCalled()
  })

  it('does not reset when only query parameters change on the same route', async () => {
    const user = userEvent.setup()
    renderRoutes(['/projects?page=2'])
    scrollToMock.mockClear()

    await user.click(screen.getByRole('link', { name: 'projects page 3' }))
    expect(scrollToMock).not.toHaveBeenCalled()
  })

  it('scrolls to a hash target without resetting to the top', async () => {
    const user = userEvent.setup()
    renderRoutes(['/projects'])
    scrollToMock.mockClear()

    await user.click(screen.getByRole('link', { name: 'technologies' }))
    expect(await screen.findByRole('heading', { name: 'TaskFlow' })).toBeInTheDocument()
    await waitFor(() => expect(scrollIntoViewMock).toHaveBeenCalledWith({ block: 'start' }))
    expect(scrollToMock).not.toHaveBeenCalled()
  })

  it('waits for a lazy anchor target inserted after navigation', async () => {
    const user = userEvent.setup()
    function LazyHashPage() {
      return <h1>Lazy article</h1>
    }
    render(
      <MemoryRouter initialEntries={['/blog']}>
        <ScrollToTop />
        <Nav />
        <Routes>
          <Route path="/blog" element={<h1>Blog</h1>} />
          <Route path="/projects/taskflow" element={<LazyHashPage />} />
        </Routes>
      </MemoryRouter>,
    )
    // navigate with a hash to a target that does not exist yet
    await user.click(screen.getByRole('link', { name: 'technologies' }))
    expect(await screen.findByRole('heading', { name: 'Lazy article' })).toBeInTheDocument()
    // insert the target later, matching lazy route content mounting
    act(() => {
      const el = document.createElement('section')
      el.id = 'technologies'
      document.body.appendChild(el)
    })
    await waitFor(() => expect(scrollIntoViewMock).toHaveBeenCalled())
  })
})
