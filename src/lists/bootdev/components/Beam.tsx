import { Gem } from './Gem'

/** The bronze beam between two walls. The big one carries a gem that fills with light as you get on. */
export const Beam = ({ fill }: { fill?: number }) => (
  <div className="beam" aria-hidden="true">
    {fill !== undefined && <Gem fill={fill} />}
  </div>
)
