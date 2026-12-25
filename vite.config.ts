import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { offline } from './offline/plugin.ts'

// GitHub Pages serves the site from /watch-lists/, so every asset path starts there.
export default defineConfig({
  base: '/watch-lists/',
  plugins: [react(), offline()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // rules/ needs the Firestore emulator: see vitest.rules.config.ts
    include: ['src/**/*.test.{ts,tsx}', 'offline/**/*.test.ts'],
  },
})
