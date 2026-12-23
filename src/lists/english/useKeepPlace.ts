import { useEffect, useLayoutEffect, useRef } from 'react'

/**
 * Next up sits above the list and changes height with the ticks. When it does while you're reading
 * the list (ticks came from another device, or you cleared them), this scrolls by as much, so what
 * you're reading stays where it was. At the top of the page it does nothing.
 * Returns the ref for the list.
 */
export function useKeepPlace(ticks: unknown) {
  const list = useRef<HTMLElement>(null)
  /** Where the list starts, counted from the top of the page. */
  const start = useRef(0)
  const measure = () => {
    if (list.current) start.current = list.current.getBoundingClientRect().top + window.scrollY
    return start.current
  }

  useEffect(() => {
    measure()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [])

  useLayoutEffect(() => {
    const before = start.current
    const moved = measure() - before
    if (moved && before && window.scrollY > before) window.scrollBy({ top: moved, behavior: 'instant' })
  }, [ticks])

  return list
}
