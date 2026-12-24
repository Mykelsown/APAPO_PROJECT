import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const sharedSrc = path.resolve(rootDir, '../shared/src')

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: /^@apapo\/shared$/, replacement: path.join(sharedSrc, 'index.ts') },
      { find: /^@apapo\/shared\/(.+\.ts)$/, replacement: path.join(sharedSrc, '$1') },
      { find: /^@apapo\/shared\/(.+)$/, replacement: path.join(sharedSrc, '$1.ts') },
    ],
  },
  server: {
    fs: { allow: [rootDir, path.resolve(rootDir, '../shared')] },
    // The Go backend sends no CORS headers, so the dev server proxies /api to it.
    // Leave VITE_API_BASE_URL empty so requests stay same-origin.
    proxy: { '/api': { target: process.env.APAPO_BACKEND_URL ?? 'http://localhost:8080', changeOrigin: true } },
  },
  test: {
    environment: 'node',
    maxWorkers: 1,
    env: { VITE_API_BASE_URL: '' },
    setupFiles: ['./src/test/setup.ts'],
  },
})
