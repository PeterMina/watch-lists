/** What a visitor sees: how many there are says nothing about the course. */
const DARK: boolean[] = Array(60).fill(false)
const ROWS = 4
const [W, H] = [720, 190]

/** The people who came to listen, from behind. For every lesson done, one more holds up a light. */
export function Crowd({ done = DARK }: { done?: readonly boolean[] }) {
  // the rows at the back have more people, and smaller ones
  const share = [0.32, 0.27, 0.22, 0.19]
  const people: { x: number; y: number; r: number; row: number; on: boolean }[] = []
  let from = 0
  share.forEach((part, row) => {
    const count = row === ROWS - 1 ? done.length - from : Math.round(done.length * part)
    for (let k = 0; k < count; k++) {
      const wobble = Math.sin((from + k) * 12.9898) * 43758.5453
      const random = wobble - Math.floor(wobble)
      const pitch = W / count
      people.push({
        x: pitch * (k + 0.5) + (random - 0.5) * pitch * 0.5,
        y: 40 + row * 36 + random * 10,
        r: Math.min(8 + row * 3.4, pitch * 0.42),
        row,
        on: false,
      })
    }
    from += count
  })
  // the lights come on all over the crowd, not row by row
  const order = people.map((_, i) => i).sort((a, b) => ((a * 61) % 101) - ((b * 61) % 101))
  order.forEach((who, i) => (people[who].on = done[i]))
  return (
    <svg className="crowd" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="crowd-light">
          <stop stopColor="#fff6d8" />
          <stop offset=".16" stopColor="#ffdf8a" stopOpacity=".95" />
          <stop offset=".42" stopColor="#e9b63c" stopOpacity=".34" />
          <stop offset="1" stopColor="#e9b63c" stopOpacity="0" />
        </radialGradient>
      </defs>
      {people.map(({ x, y, r, row, on }, i) => (
        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r / 10).toFixed(2)})`}>
          <path
            d="M-17 90V22Q-16 12-5 10V5H5v5Q16 12 17 22V90Z"
            fill={['#2b2417', '#221c12', '#17130d', '#0c0a08'][row]}
          />
          <circle r="8.6" fill={['#3a3120', '#2d2518', '#1e1911', '#110e0a'][row]} />
          {on && (
            <g className={i % 6 ? 'held' : 'held sways'} style={{ animationDelay: `${-(i % 7) * 0.6}s` }}>
              <path d="M12 20 17-14" stroke="#1d1913" strokeWidth="5" strokeLinecap="round" />
              <circle cx="17" cy="-19" r="23" fill="url(#crowd-light)" />
              <circle cx="17" cy="-19" r="2.8" fill="#fffbe9" />
            </g>
          )}
        </g>
      ))}
    </svg>
  )
}
