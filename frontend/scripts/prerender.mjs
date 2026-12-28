import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const args = process.argv.slice(2)
const baseArg = args.find((arg) => arg.startsWith('--base='))
const base =
  (baseArg
    ? baseArg.slice('--base='.length)
    : process.env.VITE_BASE_PATH || '/mohammad.Mesgarzadeh/'
  ).replace(/\/+$/, '') || '/'
const normalizedBase = base === '/' ? '/' : `${base}/`

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html not found. Run the Vite production build first.')
  process.exit(1)
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROME_BIN,
    'google-chrome',
    'google-chrome-stable',
    'chromium',
    'chromium-browser',
    'chrome',
  ].filter(Boolean)
  for (const candidate of candidates) {
    if (candidate.includes('/') && fs.existsSync(candidate)) {
      return candidate
    }
    const which = spawnSync('which', [candidate], { encoding: 'utf8' })
    if (which.status === 0 && which.stdout.trim() !== '') {
      return which.stdout.trim()
    }
  }
  const cacheRoot = path.join(process.env.HOME || '', '.cache', 'ms-playwright')
  if (fs.existsSync(cacheRoot)) {
    for (const entry of fs.readdirSync(cacheRoot)) {
      if (entry.startsWith('chromium_headless_shell-')) {
        const binary = path.join(
          cacheRoot,
          entry,
          'chrome-headless-shell-linux64',
          'chrome-headless-shell',
        )
        if (fs.existsSync(binary)) return binary
      }
    }
    for (const entry of fs.readdirSync(cacheRoot)) {
      if (entry.startsWith('chromium-')) {
        for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
          const binary = path.join(cacheRoot, entry, sub)
          if (fs.existsSync(binary)) return binary
        }
      }
    }
  }
  return null
}

const chrome = findChrome()
if (!chrome) {
  console.error('No Chromium/Chrome executable found. Set CHROME_PATH to enable prerendering.')
  process.exit(1)
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.jfif': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.ico': 'image/x-icon',
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch {
    return null
  }
}

const portfolio = readJson(path.join(root, 'src/data/generated/portfolio.json')) ?? { projects: [] }
const portfolioFa = readJson(path.join(root, 'src/data/generated/portfolio.fa.json')) ?? {
  projects: [],
}
const blog = readJson(path.join(root, 'src/data/generated/blog.json')) ?? { posts: [] }
const blogFa = readJson(path.join(root, 'src/data/generated/blog.fa.json')) ?? { posts: [] }

const slugPattern = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u
const routes = new Set(['', 'about', 'services', 'projects', 'blog', 'contact'])
const faRoutes = new Set(['', 'about', 'services', 'projects', 'blog', 'contact'])

for (const project of Array.isArray(portfolio.projects) ? portfolio.projects : []) {
  if (project && typeof project.slug === 'string' && slugPattern.test(project.slug)) {
    routes.add(`projects/${project.slug}`)
  }
}
for (const post of Array.isArray(blog.posts) ? blog.posts : []) {
  if (post && typeof post.slug === 'string' && slugPattern.test(post.slug)) {
    routes.add(`blog/${post.slug}`)
  }
}
// Persian detail routes are only prerendered when a published Persian
// translation exists; fallback English content stays on the English routes.
for (const project of Array.isArray(portfolioFa.projects) ? portfolioFa.projects : []) {
  const hasPersian = project && project.language !== 'en' && project.translationAvailable !== false
  if (hasPersian && typeof project.slug === 'string' && slugPattern.test(project.slug)) {
    faRoutes.add(`projects/${project.slug}`)
  }
}
for (const post of Array.isArray(blogFa.posts) ? blogFa.posts : []) {
  const hasPersian = post && post.language !== 'en' && post.translationAvailable !== false
  if (hasPersian && typeof post.slug === 'string' && slugPattern.test(post.slug)) {
    faRoutes.add(`blog/${post.slug}`)
  }
}
for (const route of faRoutes) {
  routes.add(route === '' ? 'fa' : `fa/${route}`)
}

const server = http.createServer((request, response) => {
  try {
    const rawUrl = new URL(request.url ?? '/', 'http://127.0.0.1')
    let pathname = decodeURIComponent(rawUrl.pathname)
    if (normalizedBase !== '/' && pathname.startsWith(normalizedBase)) {
      pathname = '/' + pathname.slice(normalizedBase.length)
    } else if (normalizedBase !== '/' && pathname === normalizedBase.replace(/\/$/, '')) {
      pathname = '/'
    }
    let filePath = path.join(dist, pathname)
    if (path.resolve(filePath) !== dist && !path.resolve(filePath).startsWith(dist + path.sep)) {
      response.writeHead(403)
      response.end()
      return
    }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html')
    }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      if (pathname.startsWith('/assets/') || path.extname(pathname) !== '') {
        response.writeHead(404)
        response.end('Not found')
        return
      }
      filePath = path.join(dist, 'index.html')
    }
    const extension = path.extname(filePath).toLowerCase()
    response.writeHead(200, { 'Content-Type': mime[extension] ?? 'application/octet-stream' })
    fs.createReadStream(filePath).pipe(response)
  } catch {
    response.writeHead(500)
    response.end()
  }
})

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port
const prerendered = []
let failed = false

for (const route of routes) {
  const urlPath =
    route === ''
      ? normalizedBase
      : normalizedBase === '/'
        ? `/${route.split('/').map(encodeURIComponent).join('/')}`
        : `${normalizedBase}${route.split('/').map(encodeURIComponent).join('/')}`
  const url = `http://127.0.0.1:${port}${urlPath}`
  const chromeArgs = [
    ...(path.basename(chrome).includes('headless-shell') ? [] : ['--headless=new']),
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--virtual-time-budget=8000',
    '--dump-dom',
    url,
  ]
  const result = await new Promise((resolve) => {
    const child = spawn(chrome, chromeArgs, { stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => child.kill('SIGKILL'), 45000)
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString()
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
    })
    child.on('error', (error) => {
      clearTimeout(timer)
      resolve({ status: 1, stdout, stderr: error.message })
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      resolve({ status: code ?? 1, stdout, stderr })
    })
  })
  if (result.status !== 0 || !result.stdout || !result.stdout.includes('<div id="root">')) {
    console.error(
      `Prerender failed for ${urlPath}: exit ${result.status} ${(result.stderr ?? '').slice(0, 300)}`,
    )
    failed = true
    continue
  }
  let html = result.stdout
  if (!/<title>[^<]+<\/title>/i.test(html)) {
    console.error(`Prerender produced no title for ${urlPath}`)
    failed = true
    continue
  }
  const isPersianRoute = route === 'fa' || route.startsWith('fa/')
  if (isPersianRoute) {
    const vazirmatnFonts = fs
      .readdirSync(path.join(dist, 'assets'))
      .filter((file) => /^vazirmatn-.*\.woff2$/.test(file))
    const preloads = vazirmatnFonts
      .map(
        (file) =>
          `<link rel="preload" as="font" type="font/woff2" href="${normalizedBase}assets/${file}" crossorigin="">`,
      )
      .join('')
    if (preloads) {
      html = html.replace('<head>', `<head>${preloads}`)
    }
  }
  const relative =
    route === ''
      ? 'index.html'
      : route === 'fa'
        ? path.join('fa', 'index.html')
        : path.join(route, 'index.html')
  const outputPath = path.join(dist, relative)
  if (!path.resolve(outputPath).startsWith(dist + path.sep)) {
    console.error(`Unsafe output path for ${urlPath}`)
    failed = true
    continue
  }
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, html, 'utf8')
  prerendered.push(relative)
}

server.close()
if (typeof server.closeAllConnections === 'function') {
  server.closeAllConnections()
}
if (failed) {
  console.error(`Prerendered ${prerendered.length} route(s) with failures.`)
  process.exit(1)
}
console.log(
  `Prerendered ${prerendered.length} route(s) with base ${normalizedBase}: ${prerendered.join(', ')}`,
)
