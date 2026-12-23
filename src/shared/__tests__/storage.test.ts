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

  it('a change made right after one from the account or another tab keeps both', () => {
    const list = (raw: unknown) => (Array.isArray(raw) ? (raw as string[]) : [])
    const { result } = renderHook(() => useStoredState('ticks', list, (v: string[]) => v))
    act(() => {
      writeStored('ticks', ['cloud'], 'cloud')
      result.current[1]((v) => [...v, 'mine'])
    })
    expect(JSON.parse(localStorage.getItem('ticks')!)).toEqual(['cloud', 'mine'])
    act(() => {
      localStorage.setItem('ticks', JSON.stringify(['cloud', 'mine', 'other tab']))
      window.dispatchEvent(new StorageEvent('storage', { key: 'ticks' }))
      result.current[1]((v) => [...v, 'mine too'])
    })
    expect(JSON.parse(localStorage.getItem('ticks')!)).toEqual(['cloud', 'mine', 'other tab', 'mine too'])
  })

  it('useStoredState ignores cloud changes to other keys', () => {
    const { result } = renderHook(() => useStoredState('n', parseNumber, same))
    act(() => writeStored('other', 9, 'cloud'))
    expect(result.current[0]).toBe(0)
  })
})
