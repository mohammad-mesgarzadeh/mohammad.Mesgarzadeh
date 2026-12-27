import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/providers'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { normalizeTheme, THEME_COLORS, THEME_STORAGE_KEY } from '@/lib/theme'

const indexHtml = readFileSync(resolve(__dirname, '../../index.html'), 'utf8')
const bootstrapMatch = indexHtml.match(/<script>([\s\S]*?)<\/script>/)
if (!bootstrapMatch) {
  throw new Error('Expected inline theme bootstrap script in index.html')
}
const bootstrapScript = bootstrapMatch[1] as string

function createMemoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    clear() {
      values.clear()
    },
    getItem(key) {
      return values.has(key) ? (values.get(key) as string) : null
    },
    key(index) {
      return Array.from(values.keys())[index] ?? null
    },
    removeItem(key) {
      values.delete(key)
    },
    setItem(key, value) {
      values.set(String(key), String(value))
    },
  }
}

let storage = createMemoryStorage()

function installStorage(): void {
  storage = createMemoryStorage()
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: storage,
  })
  vi.stubGlobal('localStorage', storage)
}

function runBootstrap(): void {
  new Function(bootstrapScript)()
}

function mockSystemDark(): ReturnType<typeof vi.fn> {
  const matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('dark'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
  vi.stubGlobal('matchMedia', matchMedia)
  Object.defineProperty(window, 'matchMedia', { writable: true, value: matchMedia })
  return matchMedia
}

function getThemeColorMeta(): HTMLMetaElement {
  const existing = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (existing) {
    return existing
  }
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = THEME_COLORS.light
  document.head.appendChild(meta)
  return meta
}

function expectTheme(theme: 'light' | 'dark'): void {
  const root = document.documentElement
  expect(root.classList.contains('dark')).toBe(theme === 'dark')
  expect(root.dataset.theme).toBe(theme)
  expect(root.style.colorScheme).toBe(theme)
  expect(getThemeColorMeta().content).toBe(THEME_COLORS[theme])
}

function renderToggle() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  )
}

describe('theme preference resolution', () => {
  beforeEach(() => {
    installStorage()
    const root = document.documentElement
    root.className = ''
    root.removeAttribute('data-theme')
    root.style.colorScheme = ''
    getThemeColorMeta().content = THEME_COLORS.light
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: storage,
    })
    const matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
    Object.defineProperty(window, 'matchMedia', { writable: true, value: matchMedia })
  })

  it('only treats an explicit dark preference as dark', () => {
    expect(normalizeTheme('dark')).toBe('dark')
    expect(normalizeTheme('light')).toBe('light')
    expect(normalizeTheme('system')).toBe('light')
    expect(normalizeTheme('')).toBe('light')
    expect(normalizeTheme(null)).toBe('light')
    expect(normalizeTheme(undefined)).toBe('light')
  })

  it('initializes first-time visitors to light in the prepaint bootstrap, ignoring OS dark mode', () => {
    const matchMedia = mockSystemDark()
    runBootstrap()

    expect(matchMedia).not.toHaveBeenCalled()
    expectTheme('light')
  })

  it('applies explicit saved preferences before paint and normalizes invalid stored values to light', () => {
    mockSystemDark()
    storage.setItem(THEME_STORAGE_KEY, 'dark')
    runBootstrap()
    expectTheme('dark')

    document.documentElement.className = ''
    storage.setItem(THEME_STORAGE_KEY, 'light')
    runBootstrap()
    expectTheme('light')

    document.documentElement.className = 'dark'
    storage.setItem(THEME_STORAGE_KEY, 'system')
    runBootstrap()
    expectTheme('light')
  })

  it('ignores OS dark mode for first-time visitors and allows toggling to dark', async () => {
    const matchMedia = mockSystemDark()
    const user = userEvent.setup()
    renderToggle()

    expect(matchMedia).not.toHaveBeenCalled()
    expectTheme('light')
    const button = screen.getByRole('button', { name: 'Switch to dark theme' })

    await user.click(button)

    expectTheme('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBe(button)
  })

  it('persists explicit preferences across remounts and ignores OS dark mode', () => {
    const matchMedia = mockSystemDark()
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    const first = renderToggle()
    expectTheme('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument()
    first.unmount()

    // Simulate a fresh page where the bootstrap has not yet applied a class.
    document.documentElement.className = ''
    document.documentElement.removeAttribute('data-theme')
    renderToggle()
    expectTheme('dark')
    expect(matchMedia).not.toHaveBeenCalled()
  })

  it('resolves invalid legacy preferences to light even when dark classes are present', () => {
    mockSystemDark()
    window.localStorage.setItem(THEME_STORAGE_KEY, 'system')
    document.documentElement.classList.add('dark')
    renderToggle()
    expectTheme('light')
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument()
  })

  it('keeps explicit light preference when the OS prefers dark', async () => {
    mockSystemDark()
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light')
    renderToggle()
    expectTheme('light')
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expectTheme('dark')
    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expectTheme('light')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })
})
