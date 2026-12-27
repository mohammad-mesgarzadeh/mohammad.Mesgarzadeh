import { useEffect } from 'react'
import { siteConfig } from '@/data/site'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'

export interface PageMeta {
  title?: string
  description: string
  path: string
  type?: 'website' | 'article'
  noindex?: boolean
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

export function usePageMeta({
  title,
  description,
  path,
  type = 'website',
  noindex = false,
}: PageMeta) {
  const { identity, seo } = usePortfolioContent()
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
    const url = absoluteUrl(path, origin)
    const image = /^https?:\/\//i.test(ogImage)
      ? ogImage
      : `${origin.replace(/\/+$/, '')}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`

    document.title = fullTitle
    upsertMeta('name', 'description', metaDescription)
    upsertMeta('name', 'robots', noindex || !indexable ? 'noindex, follow' : 'index, follow')
    upsertCanonical(url)

    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:site_name', seo.ogSiteName || siteName)
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', metaDescription)
    upsertMeta('property', 'og:url', url)
    upsertMeta('property', 'og:image', image)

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
  ])
}
