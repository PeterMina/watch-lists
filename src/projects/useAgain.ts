import { useLayoutEffect } from 'react'

/** While `when`: asks again as soon as the internet is back, and every half minute, as not every phone says it's back. */
export function useAgain(when: boolean, ask: () => void) {
  // before the page shows that something is missing, or the internet could come back unheard
  useLayoutEffect(() => {
    if (!when) return
    const timer = setInterval(ask, 30_000)
    window.addEventListener('online', ask)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', ask)
    }
  }, [when, ask])
}
