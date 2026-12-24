import { useId } from 'react'

/** The mentor: an owl in a red hood, painted for this page. My own character, not Boot.dev's:
    to swap it, only this file changes. */
export function Mentor() {
  const id = useId() // the home page draws it twice
  return (
    <svg className="face mentor" viewBox="0 0 96 96" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}back`} cx=".5" cy=".35" r=".8">
          <stop offset="0" stopColor="#3f4d74" />
          <stop offset="1" stopColor="#121622" />
        </radialGradient>
        <linearGradient id={`${id}hood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4493f" />
          <stop offset="1" stopColor="#651d25" />
        </linearGradient>
        <radialGradient id={`${id}eye`} cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="1" stopColor="#d98a10" />
        </radialGradient>
        <clipPath id={`${id}cut`}>
          <circle cx="48" cy="48" r="46" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}cut)`}>
        <path d="M0 0h96v96H0z" fill={`url(#${id}back)`} />
        <path d="M48 3C22 10 13 36 15 62L4 98h88L81 62C83 36 74 10 48 3z" fill={`url(#${id}hood)`} />
        <path d="M48 17C30 21 22 38 24 58c1 13 11 22 24 22s23-9 24-22c2-20-6-37-24-41z" fill="#2b1013" />
        <path d="M26 41 34 27l14 12 14-12 8 14c3 22-6 36-22 36S23 63 26 41z" fill="#8b6340" />
        <path d="M36 66q12 14 24 0l-3 12H39z" fill="#d8bd92" />
        <path d="m41 67 3 3 4-3 4 3 3-3M43 73l5 3 5-3" fill="none" stroke="#8b6340" strokeWidth="1.6" />
        <circle cx="37.5" cy="50" r="13" fill="#ead6b0" />
        <circle cx="58.5" cy="50" r="13" fill="#ead6b0" />
        <circle cx="38.5" cy="50" r="8.5" fill={`url(#${id}eye)`} />
        <circle cx="57.5" cy="50" r="8.5" fill={`url(#${id}eye)`} />
        <circle cx="39.5" cy="50.5" r="4.6" fill="#14100c" />
        <circle cx="56.5" cy="50.5" r="4.6" fill="#14100c" />
        <circle cx="41" cy="48.5" r="1.5" fill="#fff" />
        <circle cx="58" cy="48.5" r="1.5" fill="#fff" />
        <path d="M44 57h8l-4 9z" fill="#e5ae3c" />
        <path d="M26 41 34 27l13 13C40 36 32 37 26 41zM70 41 62 27 49 40c7-4 15-3 21 1z" fill="#5f3f26" />
        <path d="M15 62c6 14 18 23 33 23s27-9 33-23l3 10C76 88 64 96 48 96S20 88 12 72z" fill="#8f2c30" />
        <path d="m48 78 8 9-8 10-8-10z" fill="#c98f4a" />
        <path d="m48 81.5 5 5.5-5 6.5-5-6.5z" fill="#5cc4c8" />
      </g>
      <circle cx="48" cy="48" r="46" fill="none" stroke="#c18500" strokeWidth="3" />
    </svg>
  )
}
