export type Light = 'off' | 'half' | 'on'

/** An oil lamp on its chain, with an ostrich egg over it, as they hang in front of the screen in a Coptic church. */
export const Lamp = ({ light }: { light: Light }) => (
  <svg viewBox="0 0 60 118" aria-hidden="true">
    <circle className="halo" cx="30" cy="80" r="46" />
    <path className="chain" d="M30 0V8M30 36 12 72M30 36 48 72M30 36V66" />
    <ellipse className="egg" cx="30" cy="22" rx="9.5" ry="13" />
    <path className="brass" d="M25 34h10v4H25z" />
    <path className="glass" d="M12 74h36c0 13-5 20-11 24H23C17 94 12 87 12 74z" />
    {light !== 'off' && (
      <path className="flame" d="M30 58c5 7 8 11 8 16a8 8 0 0 1-16 0c0-5 5-8 8-16z" />
    )}
    <path className="brass" d="M9 71h42v5H9zM23 97h14l-3 6h-8zM29 103h2v7h-2z" />
    <circle className="brass" cx="30" cy="112" r="3" />
  </svg>
)

/** A lamp for each month: lit when you start it, bright when you've seen it all. */
export function Lamps({ months }: { months: Light[] }) {
  return (
    <div className="lamps" aria-hidden="true">
      {months.map((light, i) => (
        <span key={i} className={light}>
          <Lamp light={light} />
        </span>
      ))}
    </div>
  )
}
