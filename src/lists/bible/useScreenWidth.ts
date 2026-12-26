import { useSyncExternalStore } from 'react'

const subscribe = (changed: () => void) => {
  window.addEventListener('resize', changed)
  return () => window.removeEventListener('resize', changed)
}

/** How wide the screen is, also after it turns. The shelves need it: CSS can't tell which books fit. */
export const useScreenWidth = () => useSyncExternalStore(subscribe, () => window.innerWidth)
