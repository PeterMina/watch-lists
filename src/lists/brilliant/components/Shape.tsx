import type { SubjectId } from '../model'

/** From the face in the light to the one in the shade. */
const TONES: Record<SubjectId, string[]> = {
  Math: ['#a9b8ff', '#7b93ff', '#456dff', '#2a3ea6'],
  Programming: ['#cbaaff', '#9d62ff', '#7a41d8', '#4a2790'],
  Data: ['#ffc893', '#ff9a3d', '#e77a16', '#8a4408'],
  Science: ['#ffe489', '#f7c325', '#d1a012', '#6e5406'],
}

interface Props {
  /** One for each course: is it done? */
  faces: boolean[]
  subject: SubjectId
  /** A course's own small shape hints at its face, also before it's done */
  hint?: number
  /** The face that was just finished: it pops in */
  pop?: number
}

/** A learning path as a solid with one face for each course. A finished course lights its face. */
export function Shape({ faces, subject, hint = -1, pop = -1 }: Props) {
  const n = faces.length
  const radius = n === 4 ? 122 : 95
  const angle = (i: number) => -Math.PI / 2 - (n % 2 ? 0 : Math.PI / n) + (i * 2 * Math.PI) / n
  const point = (i: number) =>
    [Math.cos(angle(i)), Math.sin(angle(i))].map((v) => (100 + radius * v).toFixed(1)).join(' ')
  // the light comes from the top left
  const toneOf = (i: number) => {
    const light = Math.cos(angle(i + 0.5) + Math.PI * 0.7)
    return light > 0.62 ? 0 : light > 0.05 ? 1 : light > -0.6 ? 2 : 3
  }
  return (
    <svg className="shape" viewBox="0 0 200 200" aria-hidden="true">
      {faces.map((lit, i) => {
        const tone = toneOf(i)
        const off = tone > 1 ? 'var(--off2)' : 'var(--off)'
        const on = TONES[subject][tone]
        return (
          <path
            key={i}
            className={i === pop ? 'pop' : undefined}
            d={`M100 100L${point(i)}L${point(i + 1)}Z`}
            style={{
              fill: lit ? on : i === hint ? `color-mix(in srgb, ${on} 55%, ${off})` : off,
              stroke: lit ? on : 'var(--off-line)',
            }}
            strokeWidth={lit ? 1 : 2.5}
            strokeLinejoin="round"
          />
        )
      })}
    </svg>
  )
}
