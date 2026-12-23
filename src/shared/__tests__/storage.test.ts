import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { onStored, useStoredState, writeStored, type StoredFrom } from '../storage'

const parseNumber = (raw: unknown) => (typeof raw === 'number' ? raw : 0)
const same = (v: number) => v

describe('the stored event', () => {
  it('writeStored sends the stored event with where it came from', () => {
    const seen: [string, StoredFrom][] = []
    const stop = onStored((key, from) => seen.push([key, from]))
    writeStored('k', 1, 'cloud')
    writeStored('k', 2)
    stop()
    writeStored('k', 3)
    expect(seen).toEqual([
      ['k', 'cloud'],
      ['k', 'page'],
    ])
  })

  it('useStoredState shows a value that came from the cloud', () => {
    const { result } = renderHook(() => useStoredState('n', parseNumber, same))
    expect(result.current[0]).toBe(0)
    act(() => writeStored('n', 7, 'cloud'))
    expect(result.current[0]).toBe(7)
  })

  it('useStoredState ignores its own page writes', () => {
    const parse = vi.fn(parseNumber)
    const { result } = renderHook(() => useStoredState('n', parse, same))
    const before = parse.mock.calls.length
    act(() => result.current[1](5))
    expect(result.current[0]).toBe(5)
    expect(parse.mock.calls.length).toBe(before)
  })

  it('useStoredState ignores cloud changes to other keys', () => {
    const { result } = renderHook(() => useStoredState('n', parseNumber, same))
    act(() => writeStored('other', 9, 'cloud'))
    expect(result.current[0]).toBe(0)
  })
})
