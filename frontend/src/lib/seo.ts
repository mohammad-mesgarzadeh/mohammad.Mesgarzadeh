import { useEffect } from 'react'
import { siteConfig } from '@/data/site'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { LOCALE_META, type Locale } from '@/i18n/config'
import { useLocale } from '@/i18n/LocaleProvider'

export interface PageMeta {
  title?: string
  description: string
  path: string
  type?: 'website' | 'article'
  noindex?: boolean
  locale?: Locale
  hasTranslation?: boolean
  alternatePath?: string
}

export function absoluteUrl(path: string, origin: string = siteConfig.url): string {
  const base = origin.replace(/\/+$/, '')
  const cleanPath = path.replace(/^\/+|\/+$/g, '')
  return cleanPath ? `${base}/${cleanPath}` : `${base}/`
}

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

function upsertCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!element) {
    element = document.createElement('link')
    element.setAttribute('rel', 'canonical')
    document.head.appendChild(element)
  }
  element.setAttribute('href', href)
}

function upsertAlternates(alternates: Record<string, string>) {
  document.head
    .querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')
    .forEach((element) => element.remove())
  for (const [hreflang, href] of Object.entries(alternates)) {
    const link = document.createElement('link')
    link.rel = 'alternate'
    link.hreflang = hreflang
    link.href = href
    document.head.appendChild(link)
  }
}

function localizedAlternatePath(path: string, target: Locale): string {
  const clean = path.replace(/^\/+|\/+$/g, '')
  const unprefixed = clean === 'fa' ? '' : clean.replace(/^fa\//, '')
  if (target === 'fa') {
    return unprefixed ? `/fa/${unprefixed}` : '/fa'
  }
  return unprefixed ? `/${unprefixed}` : '/'
}

export function usePageMeta({
  title,
  description,
  path,
  type = 'website',
  noindex = false,
  locale: explicitLocale,
  hasTranslation = true,
  alternatePath,
}: PageMeta) {
  const { identity, seo } = usePortfolioContent()
  const { locale: contextLocale } = useLocale()
  const locale = explicitLocale ?? contextLocale
  const siteName = identity.websiteName || siteConfig.name
  const defaultTitle = seo.defaultTitle || siteConfig.title
  const defaultDescription = seo.defaultDescription || siteConfig.description
  const origin = seo.canonicalOrigin || siteConfig.url
  const ogImage = seo.ogImageUrl || `${origin}/og-cover.png`
  const twitterCard = seo.twitterCard || 'summary_large_image'
  const indexable = seo.indexable !== false

  useEffect(() => {
    const fullTitle = title ? `${title} — ${siteName}` : defaultTitle
    const metaDescription = description || defaultDescription
    const currentPath = path || '/'
    const url = absoluteUrl(currentPath, origin)
    const image = /^https?:\/\//i.test(ogImage)
      ? ogImage
      : `${origin.replace(/\/+$/, '')}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`

    document.title = fullTitle
    upsertMeta('name', 'description', metaDescription)
    upsertMeta('name', 'robots', noindex || !indexable ? 'noindex, follow' : 'index, follow')
    upsertCanonical(url)

    const otherLocale: Locale = locale === 'en' ? 'fa' : 'en'
    const alternateForOther =
      alternatePath ?? (hasTranslation ? localizedAlternatePath(currentPath, otherLocale) : null)
    const enPath = locale === 'en' ? currentPath : alternateForOther
    const faPath = locale === 'fa' ? currentPath : alternateForOther
    const alternates: Record<string, string> = {}
    if (indexable && locale === 'en') {
      alternates.en = url
    }
    if (indexable && locale === 'fa') {
      alternates.fa = url
    }
    if (indexable && hasTranslation && enPath) {
      alternates.en = absoluteUrl(enPath, origin)
    }
    if (indexable && hasTranslation && faPath) {
      alternates.fa = absoluteUrl(faPath, origin)
    }
    if (indexable && hasTranslation && enPath) {
      alternates['x-default'] = absoluteUrl(enPath, origin)
    }
    upsertAlternates(alternates)

    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:site_name', seo.ogSiteName || siteName)
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', metaDescription)
    upsertMeta('property', 'og:url', url)
    upsertMeta('property', 'og:image', image)
    upsertMeta('property', 'og:locale', LOCALE_META[locale].ogLocale)
    if (hasTranslation) {
      upsertMeta('property', 'og:locale:alternate', LOCALE_META[otherLocale].ogLocale)
    }

    upsertMeta('name', 'twitter:card', twitterCard)
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', metaDescription)
    upsertMeta('name', 'twitter:image', image)
  }, [
    title,
    description,
    path,
    type,
    noindex,
    siteName,
    defaultTitle,
    defaultDescription,
    origin,
    ogImage,
    twitterCard,
    indexable,
    seo.ogSiteName,
    locale,
    hasTranslation,
    alternatePath,
  ])
}
