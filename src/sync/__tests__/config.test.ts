import { describe, expect, it } from 'vitest'
import { readSyncConfig } from '../config'

const full = {
  VITE_FIREBASE_API_KEY: 'key',
  VITE_FIREBASE_AUTH_DOMAIN: 'demo-watch-lists.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'demo-watch-lists',
  VITE_FIREBASE_APP_ID: '1:1:web:1',
}

describe('the Firebase settings', () => {
  it('a space or new line pasted around a value is dropped, so the owner id still matches', () => {
    const cfg = readSyncConfig({ ...full, VITE_FIREBASE_API_KEY: ' key\n', VITE_OWNER_UID: '  peter-uid\n' })
    expect(cfg?.ownerUid).toBe('peter-uid')
    expect(cfg?.firebase.apiKey).toBe('key')
  })

  it('a blank owner id means none yet', () => {
    expect(readSyncConfig({ ...full, VITE_OWNER_UID: '  ' })?.ownerUid).toBeNull()
    expect(readSyncConfig(full)?.ownerUid).toBeNull()
  })

  it('without all four Firebase values there is no sign-in at all', () => {
    expect(readSyncConfig({ ...full, VITE_FIREBASE_APP_ID: ' ' })).toBeNull()
    expect(readSyncConfig({})).toBeNull()
  })
})
