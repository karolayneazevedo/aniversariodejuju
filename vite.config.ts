/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// BASE_PATH: subpasta do site publicado. Vercel = '/' (padrão); GitHub Pages = '/<nome-do-repo>/'.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  build: { target: 'es2020' },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
