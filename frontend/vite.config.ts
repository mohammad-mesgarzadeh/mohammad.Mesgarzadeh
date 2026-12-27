import { defineConfig, loadEnv } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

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

  return {
    envDir: envRoot,
    base: resolveBasePath(mode, env),
    plugins: [react(), tailwindcss(), copyGeneratedMediaPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    assetsInclude: ['**/*.webp', '**/*.jfif'],
  }
})
