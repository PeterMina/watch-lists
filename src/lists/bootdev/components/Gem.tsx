import { useId } from 'react'

const Facets = ({ fill: [a, b, c, d, e] }: { fill: string[] }) => (
  <>
    <path d="M20 5 5 21h15z" fill={a} />
    <path d="M20 5v16h15z" fill={b} />
    <path d="M5 21h15v18z" fill={c} />
    <path d="M35 21H20v18z" fill={d} />
    <path d="M20 12l8 9-8 10-8-10z" fill={e} />
  </>
)

/** The gem on the beam. It fills with light as you get on with the path: `fill` is 0 to 1. */
export function Gem({ fill }: { fill: number }) {
  const id = useId()
  return (
    <svg className="gem" viewBox="0 0 40 44" aria-hidden="true">
      <path d="M20 0 40 21 20 44 0 21z" fill="#5b3714" />
      <path d="M20 0 40 21H36L20 4 4 21H0z" fill="#c98f4a" />
      <path d="M20 44 40 21h-4L20 39z" fill="#8a5a28" />
      <Facets fill={['#4c5468', '#3a4152', '#2a303e', '#343b4b', '#434b5e']} />
      {fill > 0 && (
        <>
          <clipPath id={id}>
            <rect x="0" y={39 - 34 * fill} width="40" height="44" />
          </clipPath>
          <g clipPath={`url(#${id})`}>
            <Facets fill={['#a7ece6', '#5cc4c8', '#2b8794', '#1c6172', '#46aebd']} />
          </g>
        </>
      )}
    </svg>
  )
}
