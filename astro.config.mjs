import projectSetupTailwind from '@tailwindcss/vite'
// @ts-check
import { defineConfig } from 'astro/config'
import { SITE_URL } from './src/lib/site.ts'

// https://astro.build/config
export default defineConfig({
  site: SITE_URL,
  vite: {
    plugins: [projectSetupTailwind()],
  },
})
