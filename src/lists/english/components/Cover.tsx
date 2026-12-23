import { useState } from 'react'

/** YouTube's sizes, biggest first. Not every video has the big ones. */
const SIZES = ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault']
/** YouTube answers "no such picture" with a small grey one, this wide. */
const MISSING = 120

/** The video's own cover, straight from YouTube. Nothing is copied into this site. */
export function Cover({ id, big = false }: { id: string; big?: boolean }) {
  const [size, setSize] = useState(big ? 0 : 1)
  return (
    <img
      src={`https://i.ytimg.com/vi/${id}/${SIZES[size]}.jpg`}
      alt=""
      loading={big ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={(e) => {
        const width = e.currentTarget.naturalWidth
        if (width > 0 && width <= MISSING && size < SIZES.length - 1) setSize(size + 1)
      }}
    />
  )
}
