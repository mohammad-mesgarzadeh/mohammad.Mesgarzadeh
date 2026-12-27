import type { Locale } from './config'

type SlugMap = {
  projects: Map<string, Partial<Record<Locale, string>>>
  posts: Map<string, Partial<Record<Locale, string>>>
}

const maps: SlugMap = {
  projects: new Map(),
  posts: new Map(),
}

function register(
  map: Map<string, Partial<Record<Locale, string>>>,
  entries: { sourceSlug?: string; slug: string; locale: Locale }[],
): void {
  for (const entry of entries) {
    const canonical = entry.sourceSlug || entry.slug
    const existing = map.get(canonical) ?? {}
    existing[entry.locale] = entry.slug
    map.set(canonical, existing)
  }
}

export function registerProjectSlugTranslations(
  entries: { sourceSlug?: string; slug: string; locale: Locale }[],
): void {
  register(maps.projects, entries)
}

export function registerPostSlugTranslations(
  entries: { sourceSlug?: string; slug: string; locale: Locale }[],
): void {
  register(maps.posts, entries)
}

export function resolveEquivalentSlug(
  kind: 'projects' | 'posts',
  currentSlug: string,
  targetLocale: Locale,
): string | null {
  const map = maps[kind]
  for (const [canonical, locales] of map.entries()) {
    const all = Object.values(locales)
    if (canonical === currentSlug || all.includes(currentSlug)) {
      return locales[targetLocale] ?? canonical
    }
  }
  return null
}

export function resetSlugTranslations(): void {
  maps.projects.clear()
  maps.posts.clear()
}
