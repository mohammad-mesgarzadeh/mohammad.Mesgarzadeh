import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import i18n, { applyDocumentLocale } from '@/i18n'
import { localeFromPathname } from '@/i18n/config'
import './styles/index.css'

const basePath = import.meta.env.BASE_URL || '/'
const pathname = window.location.pathname
const relativePath =
  basePath !== '/' && pathname.startsWith(basePath)
    ? `/${pathname.slice(basePath.length)}`
    : pathname
const initialLocale = localeFromPathname(relativePath)
applyDocumentLocale(initialLocale)
if (i18n.language !== initialLocale) {
  void i18n.changeLanguage(initialLocale)
}

const container = document.getElementById('root')

if (!container) {
  throw new Error('Root element #root was not found')
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
