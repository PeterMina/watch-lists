import type { CSSProperties } from 'react'
import { lookOf, type Book } from '../model'
import { deepstashList } from '../state'

/** A book's colour and size, for the stylesheet. */
export function bookStyle(book: Book): CSSProperties {
  const { color, ink, width, height } = lookOf(deepstashList, book)
  return { '--c': color, '--t': ink, '--w': `${width}px`, '--bh': `${height}px` } as CSSProperties
}
