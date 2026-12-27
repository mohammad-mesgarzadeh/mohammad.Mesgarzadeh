import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/app/App'
import i18n, { applyDocumentLocale } from '@/i18n'
import { formatDate, formatNumber, formatReadingTime } from '@/i18n/format'
import { setCsrfToken } from '@/features/admin/api/client'

function visit(path: string) {
  window.history.replaceState({}, '', path)
}

beforeEach(() => {
  window.localStorage.clear()
  setCsrfToken('')
  applyDocumentLocale('en')
  void i18n.changeLanguage('en')
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  applyDocumentLocale('en')
  void i18n.changeLanguage('en')
  vi.restoreAllMocks()
})

describe('bilingual architecture', () => {
  it('defaults first-time visitors to English even when the browser prefers Persian', async () => {
    Object.defineProperty(window.navigator, 'language', {
      configurable: true,
      value: 'fa-IR',
    })
    window.localStorage.setItem('mm-locale', 'fa')
    visit('/')
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.getAllByRole('link', { name: 'About' }).length).toBeGreaterThan(0)
    expect(window.location.pathname).toBe('/')
  })

  it('renders the Persian route with RTL direction and Persian navigation', async () => {
    visit('/fa/projects')
    render(<App />)

    expect(await screen.findByRole('heading', { name: /نمونه‌کارهای منتخب/ })).toBeInTheDocument()
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('fa')
      expect(document.documentElement.dir).toBe('rtl')
    })
    expect(screen.getAllByRole('link', { name: 'درباره' }).length).toBeGreaterThan(0)
  })

  it('switches languages without losing the logical route and persists the explicit choice', async () => {
    visit('/about')
    render(<App />)
    const user = userEvent.setup()

    const persianButton = await screen.findByRole('button', { name: /Switch language to Persian/ })
    await user.click(persianButton)

    await waitFor(() => {
      expect(window.location.pathname).toBe('/fa/about')
      expect(document.documentElement.lang).toBe('fa')
      expect(document.documentElement.dir).toBe('rtl')
    })
    expect(window.localStorage.getItem('mm-locale')).toBe('fa')

    const englishButton = screen.getByRole('button', { name: /تغییر زبان به انگلیسی/ })
    await user.click(englishButton)
    await waitFor(() => {
      expect(window.location.pathname).toBe('/about')
      expect(document.documentElement.lang).toBe('en')
    })
    expect(window.localStorage.getItem('mm-locale')).toBe('en')
  })

  it('keeps light mode as the first-visit default and language/theme preferences independent', async () => {
    visit('/')
    const first = render(<App />)
    await waitFor(() => expect(document.documentElement.classList.contains('dark')).toBe(false))
    expect(document.documentElement.dataset.theme).toBe('light')
    first.unmount()

    window.localStorage.setItem('mm-theme', 'dark')
    visit('/fa/about')
    render(<App />)
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true)
      expect(document.documentElement.lang).toBe('fa')
      expect(document.documentElement.dir).toBe('rtl')
    })
  })

  it('formats numbers, dates and reading time for Persian and English', () => {
    expect(formatNumber(1234, 'fa')).toMatch(/[۰-۹]/)
    expect(formatNumber(1234, 'en')).toBe('1,234')
    const persianDate = formatDate(new Date('2024-03-20T00:00:00Z'), 'fa')
    expect(persianDate).toMatch(/[۰-۹]/)
    expect(persianDate).toContain('۱۴۰۳')
    expect(formatReadingTime(5, 'fa')).toContain('دقیقه')
    expect(formatReadingTime(5, 'en')).toBe('5 min read')
  })

  it('walks back to a safe localized list when a translated slug does not exist', async () => {
    visit('/fa/projects/does-not-exist')
    render(<App />)
    expect(await screen.findByRole('heading', { name: /این صفحه/ })).toBeInTheDocument()
  })
})
