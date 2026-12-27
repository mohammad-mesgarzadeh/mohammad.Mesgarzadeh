import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const args = process.argv.slice(2)
const baseArg = args.find((arg) => arg.startsWith('--base='))
const base =
  (baseArg ? baseArg.slice('--base='.length) : '/mohammad.Mesgarzadeh/').replace(/\/+$/, '') || '/'
const normalizedBase = base === '/' ? '/' : `${base}/`

const portfolio = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/generated/portfolio.json'), 'utf8'),
)
const blog = JSON.parse(fs.readFileSync(path.join(root, 'src/data/generated/blog.json'), 'utf8'))
const portfolioFa = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/generated/portfolio.fa.json'), 'utf8'),
)
const blogFa = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/generated/blog.fa.json'), 'utf8'),
)
const routes = ['', 'about', 'services', 'projects', 'blog', 'contact']
const faRoutes = ['fa', 'fa/about', 'fa/services', 'fa/projects', 'fa/blog', 'fa/contact']
for (const project of portfolio.projects ?? []) routes.push(`projects/${project.slug}`)
for (const post of blog.posts ?? []) routes.push(`blog/${post.slug}`)
for (const project of portfolioFa.projects ?? []) {
  if (project.language !== 'en' && project.translationAvailable !== false) {
    faRoutes.push(`fa/projects/${project.slug}`)
  }
}
for (const post of blogFa.posts ?? []) {
  if (post.language !== 'en' && post.translationAvailable !== false) {
    faRoutes.push(`fa/blog/${post.slug}`)
  }
}
routes.push(...faRoutes)

const errors = []
const titles = new Map()
const descriptions = new Map()
const canonicalUrls = new Map()

function getAttr(html, regex) {
  const match = html.match(regex)
  return match ? match[1] : ''
}

for (const route of routes) {
  const file = route === '' ? path.join(dist, 'index.html') : path.join(dist, route, 'index.html')
  if (!fs.existsSync(file)) {
    errors.push(`Missing prerendered HTML: ${route || '/'}`)
    continue
  }
  const html = fs.readFileSync(file, 'utf8')
  const title = getAttr(html, /<title>([^<]+)<\/title>/i)
  const description = getAttr(html, /<meta name="description" content="([^"]*)"/i)
  const canonical = getAttr(html, /<link rel="canonical" href="([^"]*)"/i)
  const robots = getAttr(html, /<meta name="robots" content="([^"]*)"/i)
  const htmlTag = html.match(/<html[^>]*>/i)?.[0] ?? ''
  const expectsFa = route === 'fa' || route.startsWith('fa/')
  if (expectsFa && (!/lang="fa"/.test(htmlTag) || !/dir="rtl"/.test(htmlTag))) {
    errors.push(`Persian page missing lang/dir attributes: ${route}`)
  }
  if (!expectsFa && (!/lang="en"/.test(htmlTag) || !/dir="ltr"/.test(htmlTag))) {
    errors.push(`English page missing lang/dir attributes: ${route || '/'}`)
  }
  if (!title) errors.push(`Missing title: ${route || '/'}`)
  if (!description) errors.push(`Missing description: ${route || '/'}`)
  if (!canonical.startsWith('https://'))
    errors.push(`Invalid canonical for ${route || '/'}: ${canonical}`)
  if (!robots.includes('index, follow'))
    errors.push(`Unexpected robots for ${route || '/'}: ${robots}`)
  if (!/hreflang="en"/.test(html) || !/hreflang="fa"/.test(html)) {
    errors.push(`Missing hreflang alternates for ${route || '/'}`)
  }
  if (titles.has(title))
    errors.push(`Duplicate title "${title}" for ${route || '/'} and ${titles.get(title)}`)
  if (descriptions.has(description))
    errors.push(`Duplicate description for ${route || '/'} and ${descriptions.get(description)}`)
  titles.set(title, route || '/')
  descriptions.set(description, route || '/')
  if (canonicalUrls.has(canonical)) errors.push(`Duplicate canonical "${canonical}"`)
  canonicalUrls.set(canonical, route || '/')
  if (!/<h1[\s>]/i.test(html)) errors.push(`Missing H1 in prerendered HTML: ${route || '/'}`)
  if (
    html.includes('Loading article…') ||
    html.includes('Loading projects…') ||
    html.includes('Loading media…')
  ) {
    errors.push(`Prerendered HTML contains loading state: ${route || '/'}`)
  }
  if (
    html.includes('admin@example.test') ||
    html.includes('qa-phase8') ||
    html.includes('password_hash')
  ) {
    errors.push(`Possible private data in ${route || '/'}`)
  }
  if (/http:\/\/(localhost|127\.0\.0\.1)/i.test(html)) {
    errors.push(`Localhost URL in ${route || '/'}`)
  }
  const ldScripts = [
    ...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi),
  ]
  for (const [, json] of ldScripts) {
    try {
      JSON.parse(json)
    } catch {
      errors.push(`Invalid JSON-LD in ${route || '/'}`)
    }
  }
  if (route === '') {
    const homeStructured = ldScripts.map(([, json]) => json).join(' ')
    if (!homeStructured.includes('Person') || !homeStructured.includes('WebSite')) {
      errors.push('Missing homepage Person/WebSite structured data')
    }
  }
  if (
    route.startsWith('projects/') &&
    !ldScripts.some(([, json]) => json.includes('CreativeWork') && json.includes('BreadcrumbList'))
  ) {
    const combined = ldScripts.map(([, json]) => json).join(' ')
    if (!combined.includes('CreativeWork') || !combined.includes('BreadcrumbList')) {
      errors.push(`Missing project structured data: ${route}`)
    }
  }
  if (route.startsWith('blog/')) {
    const combined = ldScripts.map(([, json]) => json).join(' ')
    if (!combined.includes('BlogPosting') || !combined.includes('BreadcrumbList')) {
      errors.push(`Missing article structured data: ${route}`)
    }
  }
  const assetRefs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1])
  for (const ref of assetRefs) {
    if (ref.startsWith('/assets/') || ref.includes('/assets/')) {
      let assetPath = ref
      if (normalizedBase !== '/' && assetPath.startsWith(normalizedBase)) {
        assetPath = '/' + assetPath.slice(normalizedBase.length)
      }
      if (!fs.existsSync(path.join(dist, assetPath))) {
        errors.push(`Missing referenced asset ${ref} in ${route || '/'}`)
      }
    }
  }
}

const sitemapPath = path.join(dist, 'sitemap.xml')
const robotsPath = path.join(dist, 'robots.txt')
if (!fs.existsSync(sitemapPath)) errors.push('Missing dist/sitemap.xml')
if (!fs.existsSync(robotsPath)) errors.push('Missing dist/robots.txt')
if (fs.existsSync(sitemapPath)) {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8')
  if (/\/admin(?:\/|<\/loc>)/.test(sitemap)) errors.push('Sitemap contains admin route')
  for (const route of routes) {
    if (route === '') continue
    const expected =
      route === 'fa' ? '/fa/' : `/${route.split('/').map(encodeURIComponent).join('/')}`
    if (!sitemap.includes(`${expected}</loc>`)) {
      errors.push(`Sitemap missing route: ${route}`)
    }
  }
}
if (fs.existsSync(robotsPath)) {
  const robots = fs.readFileSync(robotsPath, 'utf8')
  if (!/Allow: \//.test(robots) && !/Disallow: \//.test(robots))
    errors.push('robots.txt has no directive')
}

if (errors.length > 0) {
  console.error(errors.map((error) => `ERROR: ${error}`).join('\n'))
  process.exit(1)
}
console.log(
  `Static output verified: ${routes.length} prerendered routes, schema.org JSON-LD parsed, sitemap and robots valid for base ${normalizedBase}`,
)
