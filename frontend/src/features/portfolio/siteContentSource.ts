import siteContentRaw from '@/data/generated/site.json'
import siteContentFaRaw from '@/data/generated/site.fa.json'
import i18n from '@/i18n'
import { profile as fallbackProfile, principles } from '@/data/profile'
import { siteConfig } from '@/data/site'
import { getBlogApiBaseUrl, getBlogMode } from '@/features/blog/contentSource'
import type { Locale } from '@/i18n/config'

export interface PublicSocialLink {
  platform: string
  label: string
  url: string
}

export interface PublicProfile {
  fullName: string
  professionalTitle: string
  shortBio: string
  biography: string | null
  location: string | null
  avatarUrl: string | null
  publicEmail: string | null
  resumeUrl: string | null
}

export interface PublicIdentity {
  websiteName: string
  websiteDescription: string
  logoUrl: string | null
  faviconUrl: string | null
  footerDescription: string | null
  footerLinks: { label: string; url: string }[]
  copyrightText: string | null
  publicContactEmail: string | null
}

export interface PublicSeo {
  defaultTitle: string
  defaultDescription: string
  ogImageUrl: string | null
  ogSiteName: string | null
  twitterCard: 'summary' | 'summary_large_image'
  canonicalOrigin: string
  indexable: boolean
}

export interface PublicSiteSnapshot {
  profile: PublicProfile
  identity: PublicIdentity
  seo: PublicSeo
  socialLinks: PublicSocialLink[]
}

function resolveSiteAsset(url: string | null | undefined): string | null {
  if (!url) {
    return null
  }
  const trimmed = url.trim()
  if (
    trimmed === '' ||
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('mailto:')
  ) {
    return trimmed
  }
  if (getBlogMode() === 'api' && trimmed.startsWith('/media/')) {
    return `${getBlogApiBaseUrl()}${trimmed}`
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '')
  if (trimmed.startsWith('/')) {
    return `${base}${trimmed}`
  }
  return `${base}/${trimmed}`
}

function currentLocale(): 'en' | 'fa' {
  return i18n.language === 'fa' ? 'fa' : 'en'
}

export function defaultSiteSnapshot(): PublicSiteSnapshot {
  return {
    profile: {
      fullName: fallbackProfile.name,
      professionalTitle: fallbackProfile.role,
      shortBio: fallbackProfile.summary,
      biography: `${fallbackProfile.bio} ${fallbackProfile.priorities}`,
      location: fallbackProfile.location,
      avatarUrl: resolveSiteAsset('profile/workspace.jfif'),
      publicEmail: siteConfig.email,
      resumeUrl: siteConfig.resume,
    },
    identity: {
      websiteName: siteConfig.name,
      websiteDescription: siteConfig.description,
      logoUrl: null,
      faviconUrl: resolveSiteAsset('/favicon.svg'),
      footerDescription:
        'Frontend Developer based in Iran, crafting fast, pixel-perfect, accessible interfaces with modern web technologies.',
      footerLinks: [],
      copyrightText: null,
      publicContactEmail: siteConfig.email,
    },
    seo: {
      defaultTitle: siteConfig.title,
      defaultDescription: siteConfig.description,
      ogImageUrl: resolveSiteAsset('/og-cover.png'),
      ogSiteName: siteConfig.name,
      twitterCard: 'summary_large_image',
      canonicalOrigin: siteConfig.url,
      indexable: true,
    },
    socialLinks: [
      { platform: 'github', label: 'GitHub', url: siteConfig.github },
      { platform: 'linkedin', label: 'LinkedIn', url: siteConfig.linkedin },
      { platform: 'email', label: 'Email', url: `mailto:${siteConfig.email}` },
    ],
  }
}

export { principles, fallbackProfile }

function normalizeLinks(value: unknown): PublicSocialLink[] {
  if (!Array.isArray(value)) {
    return defaultSiteSnapshot().socialLinks
  }
  return value
    .filter(
      (item): item is { platform: string; label: string; url: string } =>
        typeof item === 'object' &&
        item !== null &&
        'platform' in item &&
        'label' in item &&
        'url' in item,
    )
    .map((item) => ({
      platform: String(item.platform),
      label: String(item.label),
      url: String(item.url),
    }))
}

async function apiGetPublic<T>(path: string, locale: Locale, signal?: AbortSignal): Promise<T> {
  const baseUrl = getBlogApiBaseUrl()
  const localeSuffix = locale === 'fa' ? `${path.includes('?') ? '&' : '?'}locale=fa` : ''
  const response = await fetch(`${baseUrl}${path}${localeSuffix}`, {
    headers: { Accept: 'application/json', 'X-Locale': locale },
    credentials: 'omit',
    signal,
  })
  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }
  if (!response.ok || typeof payload !== 'object' || payload === null || !('data' in payload)) {
    throw new Error(i18n.t('errors:settingsLoad', { lng: locale }))
  }
  return (payload as { data: T }).data
}

function normalizeProfile(
  raw: Partial<PublicProfile>,
  socialLinks: PublicSocialLink[],
): PublicProfile {
  const defaults = defaultSiteSnapshot().profile
  return {
    fullName: raw.fullName || defaults.fullName,
    professionalTitle: raw.professionalTitle || defaults.professionalTitle,
    shortBio: raw.shortBio || defaults.shortBio,
    biography: raw.biography ?? defaults.biography,
    location: raw.location ?? defaults.location,
    avatarUrl: resolveSiteAsset(raw.avatarUrl ?? defaults.avatarUrl),
    publicEmail: raw.publicEmail ?? defaults.publicEmail,
    resumeUrl: raw.resumeUrl ?? defaults.resumeUrl,
    socialLinks,
  } as PublicProfile
}

function buildStaticSiteSnapshot(
  defaults: PublicSiteSnapshot,
  locale: Locale = currentLocale(),
): PublicSiteSnapshot {
  const staticContent = (locale === 'fa' ? siteContentFaRaw : siteContentRaw) as unknown as {
    profile?: Partial<PublicProfile>
    identity?: Partial<PublicIdentity>
    seo?: Partial<PublicSeo>
    socialLinks?: unknown
  }
  if (!staticContent.profile || !staticContent.identity || !staticContent.seo) {
    return defaults
  }
  const socialLinks = normalizeLinks(staticContent.socialLinks)
  const profile = normalizeProfile(staticContent.profile, socialLinks)
  const identityRaw = staticContent.identity
  const seoRaw = staticContent.seo
  return {
    profile,
    identity: {
      websiteName: identityRaw.websiteName || defaults.identity.websiteName,
      websiteDescription: identityRaw.websiteDescription || defaults.identity.websiteDescription,
      logoUrl: resolveSiteAsset(identityRaw.logoUrl ?? defaults.identity.logoUrl),
      faviconUrl: resolveSiteAsset(identityRaw.faviconUrl ?? defaults.identity.faviconUrl),
      footerDescription: identityRaw.footerDescription ?? defaults.identity.footerDescription,
      footerLinks: Array.isArray(identityRaw.footerLinks)
        ? identityRaw.footerLinks
        : defaults.identity.footerLinks,
      copyrightText: identityRaw.copyrightText ?? defaults.identity.copyrightText,
      publicContactEmail: identityRaw.publicContactEmail ?? defaults.identity.publicContactEmail,
    },
    seo: {
      defaultTitle: seoRaw.defaultTitle || defaults.seo.defaultTitle,
      defaultDescription: seoRaw.defaultDescription || defaults.seo.defaultDescription,
      ogImageUrl: resolveSiteAsset(seoRaw.ogImageUrl ?? defaults.seo.ogImageUrl),
      ogSiteName: seoRaw.ogSiteName ?? defaults.seo.ogSiteName,
      twitterCard: seoRaw.twitterCard === 'summary' ? 'summary' : 'summary_large_image',
      canonicalOrigin: seoRaw.canonicalOrigin || defaults.seo.canonicalOrigin,
      indexable: seoRaw.indexable !== false,
    },
    socialLinks,
  }
}

/**
 * Synchronous initial state for static builds so prerendered content hydrates
 * without a loading skeleton flash. API mode resolves asynchronously.
 */
export function getInitialSiteSnapshot(
  locale: Locale = currentLocale(),
): PublicSiteSnapshot | null {
  if (getBlogMode() === 'api') {
    return null
  }
  return buildStaticSiteSnapshot(defaultSiteSnapshot(), locale)
}

export async function loadSiteSnapshot(
  locale: Locale = currentLocale(),
  signal?: AbortSignal,
): Promise<PublicSiteSnapshot> {
  const defaults = defaultSiteSnapshot()
  if (getBlogMode() === 'api') {
    const [profileData, settingsData] = await Promise.all([
      apiGetPublic<{ profile: Partial<PublicProfile> }>('/api/profile/public', locale, signal),
      apiGetPublic<{
        identity: Partial<PublicIdentity>
        seo: Partial<PublicSeo>
        socialLinks: unknown
      }>('/api/settings/public', locale, signal),
    ])
    const socialLinks = normalizeLinks(settingsData.socialLinks)
    const profile = normalizeProfile(profileData.profile, socialLinks)
    const identityRaw = settingsData.identity
    const seoRaw = settingsData.seo
    return {
      profile,
      identity: {
        websiteName: identityRaw.websiteName || defaults.identity.websiteName,
        websiteDescription: identityRaw.websiteDescription || defaults.identity.websiteDescription,
        logoUrl: resolveSiteAsset(identityRaw.logoUrl ?? defaults.identity.logoUrl),
        faviconUrl: resolveSiteAsset(identityRaw.faviconUrl ?? defaults.identity.faviconUrl),
        footerDescription: identityRaw.footerDescription ?? defaults.identity.footerDescription,
        footerLinks: Array.isArray(identityRaw.footerLinks)
          ? identityRaw.footerLinks.filter(
              (link): link is { label: string; url: string } =>
                typeof link === 'object' && link !== null && 'label' in link && 'url' in link,
            )
          : defaults.identity.footerLinks,
        copyrightText: identityRaw.copyrightText ?? defaults.identity.copyrightText,
        publicContactEmail: identityRaw.publicContactEmail ?? defaults.identity.publicContactEmail,
      },
      seo: {
        defaultTitle: seoRaw.defaultTitle || defaults.seo.defaultTitle,
        defaultDescription: seoRaw.defaultDescription || defaults.seo.defaultDescription,
        ogImageUrl: resolveSiteAsset(seoRaw.ogImageUrl ?? defaults.seo.ogImageUrl),
        ogSiteName: seoRaw.ogSiteName ?? defaults.seo.ogSiteName,
        twitterCard: seoRaw.twitterCard === 'summary' ? 'summary' : 'summary_large_image',
        canonicalOrigin: seoRaw.canonicalOrigin || defaults.seo.canonicalOrigin,
        indexable: seoRaw.indexable !== false,
      },
      socialLinks,
    }
  }

  return buildStaticSiteSnapshot(defaults, locale)
}
