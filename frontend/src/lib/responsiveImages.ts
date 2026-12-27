const RESPONSIVE_PORTFOLIO_SLUGS = new Set([
  'vesta-online-fashion-store',
  'linkedin-dataset-search-engine',
  'taskflow',
  'admin-panel',
  'telecom-pbx-solutions-platform',
  'ali-asghar-ebrahimi-portfolio',
  'weather-app',
  'morse-translator',
])

export function getProjectImageSrcSet(
  image: string,
  imageWidth: number,
): string | undefined {
  const path = image.split(/[?#]/)[0] ?? ''
  const match = path.match(/^(.*\/)portfolio\/([^/]+)\.webp$/)
  if (!match) {
    return undefined
  }
  const prefix = match[1] ?? ''
  const slug = match[2] ?? ''
  if (!RESPONSIVE_PORTFOLIO_SLUGS.has(slug)) {
    return undefined
  }
  const base = `${prefix}portfolio/${slug}`
  return [
    `${base}-480.webp 480w`,
    `${base}-800.webp 800w`,
    `${base}-1200.webp 1200w`,
    `${base}.webp ${imageWidth}w`,
  ].join(', ')
}

export function getWorkspaceImageSrcSet(image: string | null | undefined): string | undefined {
  if (!image) {
    return undefined
  }
  const path = image.split(/[?#]/)[0] ?? ''
  const match = path.match(/^(.*)\/profile\/workspace\.jfif$/)
  if (!match) {
    return undefined
  }
  const prefix = match[1] ?? ''
  return [
    `${prefix}/profile/workspace-200.webp 200w`,
    `${prefix}/profile/workspace-400.webp 400w`,
  ].join(', ')
}

export function getSkillLogoSrcSet(logo: string): string | undefined {
  const path = logo.split(/[?#]/)[0] ?? ''
  const match = path.match(/^(.*\/)skills\/(NativeWind|Responsive)\.png$/i)
  if (!match) {
    return undefined
  }
  const prefix = match[1] ?? ''
  const name = (match[2] ?? '').toLowerCase()
  return [
    `${prefix}skills/${name}-48.webp 48w`,
    `${prefix}skills/${name}-96.webp 96w`,
  ].join(', ')
}
