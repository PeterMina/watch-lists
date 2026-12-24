import { useId } from 'react'

/** Right half of each person, 100 high with the feet at 0. The left half is its mirror. */
const BODIES = [
  'M-.4-85h4.4l1 3q11 1 13 9l3 30q0 4-3 4l-3-1-3-20v14l-1 10 1 34q0 2-2 2h-7l-3.4-40z',
  'M-.4-85h4.4l1 3q11 1 13 9l2 18q1 7-6 9l-2 10 1 34q0 2-2 2h-8l-3.4-38z',
  'M-.4-85h3.4l1 3q9 1 11 8l3 28q0 4-3 4l-4-17-1 12 7 35q-5 3-11 3l-1 9h-4l-1.4-9z',
]
/** From the middle to the side: where each stands, how tall, and which body. The nearest are the biggest. */
const HALF = [
  [104, 152, 84, 1],
  [142, 156, 92, 2],
  [182, 163, 101, 0],
  [226, 172, 112, 1],
  [275, 184, 127, 2],
  [330, 201, 146, 0],
]

function Person({ x, y, tall, body, side }: { x: number; y: number; tall: number; body: number; side: 1 | -1 }) {
  const shape = (
    <>
      <path d={BODIES[body]} />
      <path d={BODIES[body]} transform="scale(-1 1)" />
      {body === 2 ? <path d="M-8-91q0-10 8-10t8 10l1 12q-3 3-9 3t-9-3z" /> : <ellipse cy="-92" rx="6.8" ry="8.2" />}
    </>
  )
  return (
    <g transform={`translate(${x} ${y}) scale(${(side * tall) / 100} ${tall / 100})`}>
      {/* the light catches the side that looks at the microphone */}
      <g fill="#8d7a4a">{shape}</g>
      <g fill="#131314" transform="translate(-1.7 .6)">
        {shape}
      </g>
    </g>
  )
}

/** The circle of people around the light, and the microphone that waits in it. */
export function StageScene() {
  const id = useId() // the home page draws it twice
  return (
    <svg className="scene" viewBox="0 0 720 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}floor`} x2="0" y2="1">
          <stop stopColor="#1d1b18" stopOpacity="0" />
          <stop offset=".25" stopColor="#1d1b18" />
          <stop offset="1" stopColor="#100f0e" />
        </linearGradient>
        <radialGradient id={`${id}pool`}>
          <stop stopColor="#fff3cf" stopOpacity=".95" />
          <stop offset=".45" stopColor="#e9c667" stopOpacity=".55" />
          <stop offset="1" stopColor="#dcb956" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect y="120" width="720" height="110" fill={`url(#${id}floor)`} />
      <path
        d={Array.from({ length: 25 }, (_, i) => `M${360 + (i - 12) * 40} 138L${360 + (i - 12) * 96} 230`).join('')}
        stroke="#000"
        strokeOpacity=".5"
        strokeWidth="1.5"
      />
      <ellipse className="pool" cx="360" cy="176" rx="170" ry="30" fill={`url(#${id}pool)`} />
      {HALF.map(([dx, y, tall, body]) => (
        <g key={dx}>
          <Person x={360 - dx} y={y} tall={tall} body={body} side={1} />
          <Person x={360 + dx} y={y} tall={tall} body={(body + 1) % 3} side={-1} />
        </g>
      ))}
      <g>
        <ellipse cx="360" cy="180" rx="22" ry="5.5" fill="#1a1712" />
        <path d="M360 178V92" stroke="#1a1712" strokeWidth="5" />
        <path d="M361.5 176V92" stroke="#c9a94f" strokeWidth="1.4" />
        <g transform="translate(360 90) rotate(24)">
          <path d="M-5-8h10l-2 18h-6z" fill="#1a1712" />
          <rect x="-9" y="-33" width="18" height="26" rx="9" fill="#e8cf86" />
          <path d="M-9-20h18M-7-27h14M-3-32v25M3-32v25" stroke="#6b5a2c" strokeWidth="1.3" />
          <path d="M-9.5-9h19" stroke="#1a1712" strokeWidth="3.5" />
        </g>
      </g>
    </svg>
  )
}
