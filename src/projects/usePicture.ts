import { useEffect, useState } from 'react'
import type { Stories } from './stories'

/** The address of a picture in my account: undefined while it's coming, null when it doesn't. */
export function usePicture(stories: Stories | null, id: string | undefined) {
  const [got, setGot] = useState<{ from: Stories; id: string; address: string | null } | null>(null)
  useEffect(() => {
    if (!stories || !id) return
    let on = true
    const say = (address: string | null) => on && setGot({ from: stories, id, address })
    stories.picture(id).then(say, () => say(null))
    return () => {
      on = false
    }
  }, [stories, id])
  return got && got.from === stories && got.id === id ? got.address : undefined
}
