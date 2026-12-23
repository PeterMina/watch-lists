/** The ring of a star with eight points, for the end of a path. */
const star = (radius: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? radius * 0.86 : radius
    const at = (i * Math.PI) / 8
    return `${(64 + r * Math.sin(at)).toFixed(1)} ${(40 - 0.46 * r * Math.cos(at)).toFixed(1)}`
  }).join('L')

/** A round button lying on the floor, as on Brilliant's course pages: grey, or in the subject's colour when done. */
export function Pad({ done, end = false }: { done: boolean; end?: boolean }) {
  const [top, side, ring] = done
    ? ['var(--t2)', 'var(--t4)', 'var(--t1)']
    : ['var(--pad)', 'var(--pad-side)', 'var(--pad-ring)']
  return (
    <svg className="pad" viewBox="0 0 128 84" aria-hidden="true">
      {end ? (
        <>
          <path
            d={`M${star(54)}Z`}
            transform="translate(0 15)"
            fill={side}
            stroke={side}
            strokeWidth="8"
            strokeLinejoin="round"
          />
          <path d={`M${star(54)}Z`} fill={top} stroke={top} strokeWidth="8" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M10 40v15a54 25 0 0 0 108 0V40z" fill={side} />
          <ellipse cx="64" cy="40" rx="54" ry="25" fill={top} />
        </>
      )}
      <ellipse cx="64" cy="40" rx="37" ry="16.5" fill="none" stroke={ring} strokeWidth="5" />
      {done && (
        <path
          d="m49 40 11 8 20-15"
          fill="none"
          stroke="var(--tick)"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}
