import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Cover } from '../components/Cover'

const show = (big = false) => {
  const { container } = render(<Cover id="abcdefghijk" big={big} />)
  const img = container.querySelector('img')!
  /** Loads it, as wide as YouTube's answer. Its "no such picture" answer is a real one, 120 px wide. */
  const loads = (width: number) => {
    Object.defineProperty(img, 'naturalWidth', { configurable: true, value: width })
    fireEvent.load(img)
    return img.getAttribute('src')
  }
  return { img, loads }
}
const at = (name: string) => `https://i.ytimg.com/vi/abcdefghijk/${name}.jpg`

describe('a cover from YouTube', () => {
  it('waits until it is on screen, and is hidden from screen readers', () => {
    const { img } = show()
    expect(img).toHaveAttribute('src', at('sddefault'))
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('alt', '')
  })

  it('keeps a good picture', () => {
    expect(show().loads(640)).toBe(at('sddefault'))
    expect(show(true).loads(1280)).toBe(at('maxresdefault'))
  })

  it('steps down when YouTube has no picture that big, and stops at the last one', () => {
    const { loads } = show(true)
    expect(loads(120)).toBe(at('sddefault'))
    expect(loads(120)).toBe(at('hqdefault'))
    expect(loads(120)).toBe(at('mqdefault'))
    expect(loads(120)).toBe(at('mqdefault'))
  })
})
