/** A strip of film: on cards with a movie. */
export function FilmIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <rect x="5" y="9" width="30" height="22" rx="3" fill="none" stroke="#c9382a" strokeWidth="3" />
      <path d="M11 9v22M29 9v22" stroke="#c9382a" strokeWidth="2" />
      <path d="M5 14h6M5 20h6M5 26h6M29 14h6M29 20h6M29 26h6" stroke="#c9382a" strokeWidth="2" />
      <path d="M17 15.5l7 4.5-7 4.5z" fill="#c9382a" />
    </svg>
  )
}

/** An old TV: on cards with only TV specials. */
export function TvIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <rect x="5" y="11" width="30" height="21" rx="3" fill="none" stroke="#c9382a" strokeWidth="3" />
      <path
        d="M14 4l6 7 6-7"
        fill="none"
        stroke="#c9382a"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M14 37h12" stroke="#c9382a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M4 10.5l4 4 8-9"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** A pocket compass. Its needle turns from -120° (start) to +120° (all watched). */
export function Compass({ angle }: { angle: number }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="glass" cx="38%" cy="32%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".55" stopColor="#e3f2ee" />
          <stop offset="1" stopColor="#b9d8d0" />
        </radialGradient>
      </defs>
      <rect x="58" y="6" width="84" height="188" rx="16" fill="#e7ae35" stroke="#0e2f44" strokeWidth="4" />
      <circle cx="100" cy="100" r="80" fill="#0e2f44" />
      <circle cx="100" cy="100" r="70" fill="url(#glass)" stroke="#f6fbf9" strokeWidth="3" />
      <g stroke="#4b6577" strokeWidth="2" strokeLinecap="round">
        <line x1="100" y1="36" x2="100" y2="46" />
        <line x1="100" y1="154" x2="100" y2="164" />
        <line x1="36" y1="100" x2="46" y2="100" />
        <line x1="154" y1="100" x2="164" y2="100" />
      </g>
      <g id="needle" style={{ transform: `rotate(${angle}deg)` }}>
        <path d="M100 40 L108 100 L100 108 L92 100 Z" fill="#c9382a" />
        <path d="M100 160 L108 100 L100 92 L92 100 Z" fill="#0e2f44" />
      </g>
      <circle cx="100" cy="100" r="7" fill="#e7ae35" stroke="#0e2f44" strokeWidth="3" />
      <ellipse cx="78" cy="68" rx="20" ry="10" fill="#fff" opacity=".55" transform="rotate(-30 78 68)" />
    </svg>
  )
}
