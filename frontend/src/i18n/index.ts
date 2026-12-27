import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import enCommon from './locales/en/common'
import faCommon from './locales/fa/common'
import enNavigation from './locales/en/navigation'
import faNavigation from './locales/fa/navigation'
import enHome from './locales/en/home'
import faHome from './locales/fa/home'
import enAbout from './locales/en/about'
import faAbout from './locales/fa/about'
import enProjects from './locales/en/projects'
import faProjects from './locales/fa/projects'
import enServices from './locales/en/services'
import faServices from './locales/fa/services'
import enExperience from './locales/en/experience'
import faExperience from './locales/fa/experience'
import enBlog from './locales/en/blog'
import faBlog from './locales/fa/blog'
import enContact from './locales/en/contact'
import faContact from './locales/fa/contact'
import enNotFound from './locales/en/notFound'
import faNotFound from './locales/fa/notFound'
import enValidation from './locales/en/validation'
import faValidation from './locales/fa/validation'
import enErrors from './locales/en/errors'
import faErrors from './locales/fa/errors'
import enAdmin from './locales/en/admin'
import faAdmin from './locales/fa/admin'
import { DEFAULT_LOCALE, FALLBACK_LOCALE, LOCALE_META, type Locale } from './config'

export const publicNamespaces = [
  'common',
  'navigation',
  'home',
  'about',
  'projects',
  'services',
  'experience',
  'blog',
  'contact',
  'notFound',
  'validation',
  'errors',
  'admin',
] as const

export const defaultNamespace = 'common'

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      en: {
        common: enCommon,
        navigation: enNavigation,
        home: enHome,
        about: enAbout,
        projects: enProjects,
        services: enServices,
        experience: enExperience,
        blog: enBlog,
        contact: enContact,
        notFound: enNotFound,
        validation: enValidation,
        errors: enErrors,
        admin: enAdmin,
      },
      fa: {
        common: faCommon,
        navigation: faNavigation,
        home: faHome,
        about: faAbout,
        projects: faProjects,
        services: faServices,
        experience: faExperience,
        blog: faBlog,
        contact: faContact,
        notFound: faNotFound,
        validation: faValidation,
        errors: faErrors,
        admin: faAdmin,
      },
    },
    lng: DEFAULT_LOCALE,
    fallbackLng: FALLBACK_LOCALE,
    supportedLngs: ['en', 'fa'],
    defaultNS: defaultNamespace,
    ns: [...publicNamespaces],
    interpolation: { escapeValue: false },
    returnNull: false,
    react: { useSuspense: false },
  })
}

export function applyDocumentLocale(locale: Locale): void {
  if (typeof document === 'undefined') {
    return
  }
  const meta = LOCALE_META[locale]
  const root = document.documentElement
  root.lang = meta.htmlLang
  root.dir = meta.dir
  root.dataset.locale = locale
}

export function changeAppLanguage(locale: Locale): Promise<unknown> {
  applyDocumentLocale(locale)
  return i18n.changeLanguage(locale)
}

export default i18n
