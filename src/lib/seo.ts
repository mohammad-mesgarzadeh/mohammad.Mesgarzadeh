import { useEffect } from 'react'
import { siteConfig } from '@/data/site'

export interface PageMeta {
  title?: string
  description: string
  path: string
  type?: 'website' | 'article'
  noindex?: boolean
}

export function absoluteUrl(path: string): string {
  const cleanPath = path.replace(/^\/+|\/+$/g, '')
  return cleanPath ? `${siteConfig.url}/${cleanPath}` : `${siteConfig.url}/`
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
  useEffect(() => {
    const fullTitle = title ? `${title} — ${siteConfig.name}` : siteConfig.title
    const url = absoluteUrl(path)
    const image = `${siteConfig.url}/og-cover.png`

    document.title = fullTitle
    upsertMeta('name', 'description', description)
    upsertMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow')
    upsertCanonical(url)

    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:site_name', siteConfig.name)
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:url', url)
    upsertMeta('property', 'og:image', image)

    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', description)
    upsertMeta('name', 'twitter:image', image)
  }, [title, description, path, type, noindex])
}
