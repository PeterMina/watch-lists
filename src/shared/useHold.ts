import { useCallback, useLayoutEffect, useRef } from 'react'

/**
 * Keeps what you clicked under your finger when the page around it grows, shrinks or moves.
 * Call the returned function with the element (it needs an id) just before you change the state.
 * If the element moved to another part of the page, the keyboard's place follows it.
 */
export function useHold() {
  const spot = useRef<{ id: string; top: number } | null>(null)

  useLayoutEffect(() => {
    if (!spot.current) return
    const { id, top } = spot.current
    spot.current = null
    const el = document.getElementById(id)
    if (!el) return
    const moved = el.getBoundingClientRect().top - top
    if (moved) window.scrollBy({ top: moved, behavior: 'instant' })
    if (document.activeElement === document.body) el.focus({ preventScroll: true })
  })

  return useCallback((el: Element) => {
    spot.current = { id: el.id, top: el.getBoundingClientRect().top }
  }, [])
}
