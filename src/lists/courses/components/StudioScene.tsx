/** A small studio: a camera, a light, and the chair that waits in front of them. */
export function StudioScene() {
  return (
    <svg className="scene" viewBox="0 0 720 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="studio-floor" x2="0" y2="1">
          <stop stopColor="#17181b" stopOpacity="0" />
          <stop offset=".3" stopColor="#17181b" stopOpacity=".9" />
          <stop offset="1" stopColor="#111214" />
        </linearGradient>
        <linearGradient id="throw" x1="1" x2="0" y1="0" y2=".75">
          <stop stopColor="#fff" stopOpacity=".34" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cloth" x1="1" x2="0">
          <stop stopColor="#ff5a4d" />
          <stop offset="1" stopColor="#a82219" />
        </linearGradient>
        <radialGradient id="seat-light">
          <stop stopColor="#fff" stopOpacity=".28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect y="130" width="720" height="100" fill="url(#studio-floor)" />
      <ellipse cx="372" cy="192" rx="150" ry="22" fill="url(#seat-light)" />
      <path d="M546 30L562 110 470 196H262z" fill="url(#throw)" />

      {/* the light */}
      <g fill="none" stroke="#0e0f10" strokeWidth="5" strokeLinecap="round">
        <path d="M588 84V176M588 172L562 202M588 172L614 202M588 172V204" />
      </g>
      <path d="M546 26L604 44 604 92 560 112z" fill="#0e0f10" />
      <path d="M542 28L552 26 566 112 556 114z" fill="#fff" />

      {/* the chair */}
      <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="6">
        <path d="M332 200L408 146M408 200L332 146" stroke="#0e0f10" />
        <path d="M332 202V200M408 202V200" stroke="#0e0f10" />
        <path d="M330 146V72M410 146V72" stroke="#0e0f10" />
        <path d="M322 118H342M398 118H418" stroke="#0e0f10" strokeWidth="7" />
      </g>
      <path d="M327 141h86v11h-86z" fill="#7c1a13" />
      <path d="M327 70q43 7 86 0v32q-43 7-86 0z" fill="url(#cloth)" />

      {/* the camera */}
      <g fill="none" stroke="#0e0f10" strokeWidth="6" strokeLinecap="round">
        <path d="M150 106L116 206M150 106L186 206M150 106V200" />
      </g>
      <path d="M134 96h34v12h-34z" fill="#0e0f10" />
      <rect x="104" y="46" width="88" height="52" rx="8" fill="#121315" />
      <path d="M116 46l7-14h32l7 14z" fill="#121315" />
      <path d="M192 56h22l10-6v44l-10-6h-22z" fill="#0b0c0d" />
      <path d="M224 50v44" stroke="#e33b30" strokeWidth="4" />
      <circle cx="120" cy="60" r="4.5" fill="#ff4b3e" className="rec" />
      <rect x="66" y="50" width="34" height="26" rx="3" fill="#0b0c0d" />
      <path d="M71 55h24v16h-24z" fill="#3d4046" />
      <path d="M80 59l8 4-8 4z" fill="#ff6a5e" />
    </svg>
  )
}
