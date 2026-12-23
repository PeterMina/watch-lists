import { defineConfig } from 'vitest/config'

// The security rules tests. They need the Firestore emulator (and Java), so they run on GitHub:
// npx firebase-tools emulators:exec --only firestore --project demo-watch-lists "npx vitest run --config vitest.rules.config.ts"
export default defineConfig({
  test: {
    include: ['rules/**/*.test.ts'],
    environment: 'node',
    testTimeout: 20000,
  },
})
