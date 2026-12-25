import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  // the worker's tests run without a page, so without this
  globalThis.localStorage?.clear()
})
