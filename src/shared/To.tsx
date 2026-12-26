import type { ComponentProps } from 'react'
import { Link } from 'react-router'

/** A link to a page of this site, or to another site in a new tab. */
export const To = ({ to, ...rest }: ComponentProps<'a'> & { to: string }) =>
  to.startsWith('/') ? <Link to={to} {...rest} /> : <a href={to} target="_blank" rel="noopener" {...rest} />
