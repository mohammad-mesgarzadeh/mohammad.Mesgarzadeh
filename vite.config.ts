import { defineConfig, loadEnv } from 'vite'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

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
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    base: resolveBasePath(mode, env),
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    assetsInclude: ['**/*.webp', '**/*.jfif'],
  }
})
