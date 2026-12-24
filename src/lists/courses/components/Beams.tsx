import { useId } from 'react'
import type { Lamp } from '../model'
import { lampAt } from './rigPlaces'

/** The light of every lamp that is on (or half on) falls on the same spot. */
export function Beams({ rig }: { rig: Lamp[] }) {
  const id = useId() // the home page draws it twice
  /** Each lamp adds light, but less and less: the words stay easy to read when they're all on. */
  const share = rig.filter((lamp) => lamp !== 'off').length ** -0.4
  return (
    <svg className="beams" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}on`} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#ffe9b0" stopOpacity=".55" />
          <stop offset=".5" stopColor="#e4bd58" stopOpacity=".2" />
          <stop offset="1" stopColor="#e4bd58" stopOpacity=".1" />
        </linearGradient>
        <linearGradient id={`${id}half`} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#ffe9b0" stopOpacity=".26" />
          <stop offset="1" stopColor="#e4bd58" stopOpacity=".05" />
        </linearGradient>
      </defs>
      {rig.map((lamp, i) => {
        if (lamp === 'off') return null
        const { lens } = lampAt(i, rig.length)
        return (
          <polygon
            key={i}
            points={`${lens - 1.4},0 ${lens + 1.4},0 68,100 32,100`}
            fill={`url(#${id}${lamp})`}
            opacity={share}
          />
        )
      })}
    </svg>
  )
}
