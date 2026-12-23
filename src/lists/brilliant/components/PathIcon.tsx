import type { ReactNode } from 'react'

/** From the side in the light to the one in the shade. Each subject sets its own four tones. */
const [a, b, c, d] = ['var(--t1)', 'var(--t2)', 'var(--t3)', 'var(--t4)']

/** One picture for each learning path. All drawn for this page. */
const PICTURES: Record<string, ReactNode> = {
  // stairs, one step at a time
  'foundational-math': (
    <>
      <path d="M4 42h19v18H4z" fill={a} />
      <path d="M23 27h18v33H23z" fill={c} />
      <path d="M41 12h19v48H41z" fill={d} />
      <circle cx="13.5" cy="31" r="11" fill={b} />
    </>
  ),
  // a pair of scales
  algebra: (
    <>
      <path d="M32 26 47 60H17z" fill={d} />
      <path d="M3 34 61 20v7L3 41z" fill={b} />
      <path d="m6 14 19-4.5 4 17.5-19 4.5z" fill={c} />
      <circle cx="50" cy="12" r="10" fill={a} />
    </>
  ),
  // a curve and the line that crosses it
  'intermediate-algebra': (
    <>
      <path d="M4 60C10-10 54-10 60 60H45C41 14 23 14 19 60z" fill={b} />
      <path d="M0 50 64 24v9L0 59z" fill={d} />
      <circle cx="51" cy="33" r="7" fill={a} />
    </>
  ),
  // a wave in a circle
  'advanced-algebra': (
    <>
      <circle cx="32" cy="32" r="29" fill={d} />
      <path d="M3 32C11 6 24 6 32 32S53 58 61 32A29 29 0 0 1 3 32z" fill={c} />
      <path d="M3 32C11 6 24 6 32 32S53 58 61 32" fill="none" stroke={a} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  // the area under a curve, in bars
  'advanced-math': (
    <>
      <path d="M4 48h13v12H4zM30 36h13v24H30z" fill={c} />
      <path d="M17 43h13v17H17z" fill={b} />
      <path d="M43 22h14v38H43z" fill={d} />
      <path d="M4 40C24 38 42 26 58 6" fill="none" stroke={a} strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  // a maze with one way in
  'logical-reasoning': (
    <>
      <rect x="4" y="4" width="56" height="56" rx="9" fill={d} />
      <path d="M17 60V17h30v30H32V33" fill="none" stroke={b} strokeWidth="8" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="6.5" fill={a} />
    </>
  ),
  // two dice
  'everyday-math': (
    <>
      <rect x="36" y="4" width="24" height="24" rx="6" fill={d} transform="rotate(14 48 16)" />
      <circle cx="48" cy="16" r="4" fill={a} />
      <rect x="6" y="21" width="37" height="37" rx="9" fill={b} transform="rotate(-10 24 40)" />
      <g fill={d}>
        <circle cx="15" cy="33" r="4" />
        <circle cx="24.5" cy="39.5" r="4" />
        <circle cx="34" cy="46" r="4" />
      </g>
    </>
  ),
  // a ribbon that never ends
  'mind-bending-math': (
    <g fill="none" strokeWidth="11" strokeLinecap="round">
      <path d="M32 32C40 14 58 15 58 32S40 50 32 32" stroke={d} />
      <path d="M32 32C24 50 6 49 6 32S24 14 32 32" stroke={b} />
      <path d="M22 19.5C27 22 30 27 32 32s5 10 10 12.5" stroke={a} />
    </g>
  ),
  // a window with code
  'computer-science': (
    <>
      <rect x="3" y="8" width="58" height="48" rx="9" fill={d} />
      <g strokeWidth="7" strokeLinecap="round">
        <path d="M14 21h16" stroke={a} />
        <path d="M22 32h26" stroke={b} />
        <path d="M14 43h12M36 43h4" stroke={c} />
      </g>
    </>
  ),
  // a snake
  python: (
    <>
      <path
        d="M10 54h32c14 0 14-19 0-19H24C9 35 9 13 25 13h15"
        fill="none"
        stroke={b}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path d="M18 54h3M33 54h3M42 35h-3M27 35h-3" stroke={d} strokeWidth="7" strokeLinecap="round" />
      <rect x="35" y="3" width="25" height="20" rx="10" fill={a} />
      <circle cx="50" cy="11" r="3" fill={d} />
    </>
  ),
  // a chip
  technology: (
    <>
      <path d="M21 3v58M32 3v58M43 3v58M3 21h58M3 32h58M3 43h58" stroke={d} strokeWidth="5" strokeLinecap="round" />
      <rect x="11" y="11" width="42" height="42" rx="8" fill={c} />
      <path d="M22 22h20v20H22z" fill={a} />
      <path d="M42 22v20H22z" fill={b} />
    </>
  ),
  // bars and points
  'data-analysis': (
    <>
      <path d="M5 40h15v20H5z" fill={c} />
      <path d="M24 30h15v30H24z" fill={d} />
      <path d="M43 18h15v42H43z" fill={b} />
      <g fill={a}>
        <circle cx="12.5" cy="28" r="5.5" />
        <circle cx="31.5" cy="16" r="5.5" />
        <circle cx="50.5" cy="7" r="5.5" />
      </g>
    </>
  ),
  // a flask
  science: (
    <>
      <path d="M23 8h18v18l17 27c2 4 0 8-4 8H10c-4 0-6-4-4-8l17-27z" fill={a} />
      <path d="M16.5 37h31L58 53c2 4 0 8-4 8H10c-4 0-6-4-4-8z" fill={c} />
      <path d="M19 3h26v8H19z" fill={d} />
      <circle cx="26" cy="49" r="5" fill={b} />
      <circle cx="40" cy="44" r="3.5" fill={b} />
    </>
  ),
}

export const PathIcon = ({ id }: { id: string }) => (
  <svg className="picture" viewBox="0 0 64 64" aria-hidden="true">
    {PICTURES[id]}
  </svg>
)
