/** Makes a line look like chalk. Once on the page, before the first Tally. */
export const ChalkFilter = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <filter id="chalk" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".09 .05" numOctaves="3" seed="4" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" result="d" />
      <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="9" />
      <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3.4 2.9" />
      <feComposite in="d" operator="in" />
    </filter>
  </svg>
)

/**
 * Marks on a wall, in fives: four strokes and a red one across. No two strokes are the same; `from` is how many
 * marks came before, so the next month goes on with other ones. `of`: the ones still to come are drawn thin.
 * `fresh`: the last one is drawn in front of you.
 */
export function Tally({ n, from = 0, of = n, fresh }: { n: number; from?: number; of?: number; fresh?: boolean }) {
  const chalk = []
  const ghosts = []
  let x = 6
  for (let i = 0; i < of; i++) {
    const lean = (((from + i) * 37) % 7) - 3
    const shift = (((from + i) * 53) % 9) - 4
    const across = i % 5 === 4
    const d = across
      ? `M${x - 80} ${76 + shift * 0.5}L${x - 3} ${24 + lean}`
      : `M${x + lean * 0.5} ${12 + shift * 0.6}L${x - lean * 0.4} ${88 + shift * 0.5}`
    x += across ? 15 : 17
    if (i >= n) ghosts.push(<path key={i} className="ghost" d={d} />)
    else {
      const looks = [across && 'fifth', fresh && i === n - 1 && 'new'].filter(Boolean).join(' ')
      chalk.push(<path key={i} d={d} {...(looks && { className: looks })} {...(fresh && { pathLength: 100 })} />)
    }
  }
  const width = x - (of % 5 ? 6 : 2)
  return (
    <svg
      className="tally"
      viewBox={`0 0 ${width} 100`}
      style={{ '--w': width } as React.CSSProperties}
      aria-hidden="true"
    >
      <g strokeLinecap="round" filter="url(#chalk)">
        {/* the chalk only reaches as far as the drawing does: without this, one stroke alone is cut thin */}
        <rect width={width} height="100" fill="none" />
        {chalk}
      </g>
      {ghosts.length > 0 && <g strokeLinecap="round">{ghosts}</g>}
    </svg>
  )
}
