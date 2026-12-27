import { createContext, useContext } from 'react'

export type Theme = 'light' | 'dark'

export interface ThemeContextValue {
  theme: Theme
  toggleTheme: () => void
}

export const THEME_STORAGE_KEY = 'mm-theme'

export const THEME_COLORS: Record<Theme, string> = {
  light: '#f3eee3',
  dark: '#10120f',
}

export function normalizeTheme(value: string | null | undefined): Theme {
  return value === 'dark' ? 'dark' : 'light'
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return context
}
