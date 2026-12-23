/** The guide: a small cube with one eye on each side. It takes the colour of the subject you're in.
    My own character, not Brilliant's: to swap it, only this file changes. */
export function Guide({ happy = false }: { happy?: boolean }) {
  return (
    <svg className={`guide${happy ? ' happy' : ''}`} viewBox="0 0 120 128" aria-hidden="true">
      <g strokeWidth="12" strokeLinejoin="round">
        <path d="M14 40 60 66V118L14 92Z" fill="var(--t2)" stroke="var(--t2)" />
        <path d="M106 40 60 66V118L106 92Z" fill="var(--t3)" stroke="var(--t3)" />
        <path d="M60 14 106 40 60 66 14 40Z" fill="var(--t1)" stroke="var(--t1)" />
      </g>
      {happy ? (
        <g fill="none" stroke="#111" strokeWidth="6" strokeLinecap="round">
          <path d="M27 78q9-9 19 5M93 78q-9-9-19 5" />
        </g>
      ) : (
        <g className="eyes">
          <ellipse cx="37" cy="79" rx="13.5" ry="15" fill="#fff" transform="rotate(10 37 79)" />
          <ellipse cx="83" cy="79" rx="13.5" ry="15" fill="#fff" transform="rotate(-10 83 79)" />
          <circle cx="41" cy="80" r="8" fill="#111" />
          <circle cx="79" cy="80" r="8" fill="#111" />
          <circle cx="44" cy="77" r="2.6" fill="#fff" />
          <circle cx="82" cy="77" r="2.6" fill="#fff" />
        </g>
      )}
    </svg>
  )
}
