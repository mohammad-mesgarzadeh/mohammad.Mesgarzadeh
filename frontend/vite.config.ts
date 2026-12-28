import { defineConfig, loadEnv } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

function preloadCriticalFontsPlugin(base: string) {
  const criticalFonts = ['fraunces-latin-opsz-normal', 'manrope-latin-wght-normal']
  return {
    name: 'preload-critical-fonts',
    apply: 'build' as const,
    transformIndexHtml: {
      order: 'post' as const,
      handler(
        html: string,
        ctx: { bundle?: Record<string, { type: string; fileName: string } | undefined> },
      ) {
        const tags = []
        for (const output of Object.values(ctx.bundle ?? {})) {
          if (!output || output.type !== 'asset') {
            continue
          }
          if (!criticalFonts.some((font) => output.fileName.includes(font))) {
            continue
          }
          tags.push({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'font',
              type: 'font/woff2',
              href: `${base}${output.fileName}`,
              crossorigin: '',
            },
            injectTo: 'head-prepend' as const,
          })
        }
        return { html, tags }
      },
    },
  }
}

function copyGeneratedMediaPlugin() {
  return {
    name: 'copy-generated-media',
    closeBundle() {
      const source = path.resolve(__dirname, 'src/data/generated/media')
      const destination = path.resolve(__dirname, 'dist/media')
      if (!fs.existsSync(source)) {
        return
      }
      fs.rmSync(destination, { recursive: true, force: true })
      fs.cpSync(source, destination, { recursive: true })
    },
  }
}

/**
 * Resolves the public base path.
 *
 * - `pages` mode (GitHub Pages project site): /mohammad.Mesgarzadeh/
 * - `root` mode (local preview, custom domain, shared hosting): /
 * - `VITE_BASE_PATH` can override either default at build time.
 */
function resolveBasePath(mode: string, env: Record<string, string>): string {
  if (env.VITE_BASE_PATH) {
    const base = env.VITE_BASE_PATH
    return base.endsWith('/') ? base : `${base}/`
  }

  if (mode === 'development' || mode === 'root') {
    return '/'
  }

  return '/mohammad.Mesgarzadeh/'
}

export default defineConfig(({ mode }) => {
  const parentRoot = path.resolve(__dirname, '..')
  const envRoot =
    fs.existsSync(path.join(parentRoot, '.env')) ||
    fs.existsSync(path.join(parentRoot, '.env.example'))
      ? parentRoot
      : __dirname
  const env = loadEnv(mode, envRoot, 'VITE_')
  const base = resolveBasePath(mode, env)

  return {
    envDir: envRoot,
    base,
    plugins: [react(), tailwindcss(), copyGeneratedMediaPlugin(), preloadCriticalFontsPlugin(base)],
    server: {
      host: '0.0.0.0',
      port: 4000,
      strictPort: true,
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    assetsInclude: ['**/*.webp', '**/*.jfif'],
  }
})
