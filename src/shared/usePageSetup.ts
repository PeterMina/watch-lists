import { useEffect } from 'react'

/** Sets the tab title and the color behind the page (seen when you scroll past the ends). */
export function usePageSetup(title: string, background: string) {
  useEffect(() => {
    document.title = title
    document.body.style.backgroundColor = background
  }, [title, background])
}
