const ARM = 'M30 30 25 12 19 9 25 7 30 0 35 7 41 9 35 12Z'

/** A Coptic cross: four equal arms, each with three points. */
export function Cross() {
  return (
    <svg className="cross" viewBox="0 0 60 60" aria-hidden="true">
      {[0, 90, 180, 270].map((turn) => (
        <path key={turn} d={ARM} transform={`rotate(${turn} 30 30)`} />
      ))}
      <circle cx="30" cy="30" r="6.5" />
    </svg>
  )
}
