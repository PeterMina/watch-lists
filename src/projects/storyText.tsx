// A story's text comes from my account as HTML. It never goes into the page as it is: it's read as a document
// nothing runs in, and only the tags, classes and links named here are built again, as React elements.

import { createElement, Fragment, type ReactNode } from 'react'
import { PICTURE_ID } from './store'

export interface StoryPicture {
  id: string
  alt: string
  /** Its real size, so its place is kept free while it loads */
  width?: number
  height?: number
  video: boolean
}

const TAGS = new Set(
  (
    'p h3 h4 ul ol li b strong i em q span div blockquote figure figcaption code pre mark bdi br ' +
    'table thead tbody tr th td'
  ).split(' '),
)
/** Gone with everything in them. Of any other tag, the words stay. */
const DROPPED = new Set(
  'script style iframe object embed svg math template noscript head title textarea select'.split(' '),
)
const CLASSES = new Set('who q ar n num ok warn end verdict yes no pair pics phones phone small mid tall'.split(' '))
/** Between the parts of these, spaces and new lines mean nothing, and React complains about them. */
const NO_SPACES = new Set('table thead tbody tr ul ol'.split(' '))

const size = (v: string | null) => (v && /^\d{1,4}$/.test(v) ? Number(v) : undefined)

export function storyText(html: string, picture: (p: StoryPicture) => ReactNode): ReactNode {
  const read = (parent: Element): ReactNode[] => [...parent.childNodes].map((n, i) => build(n, i, parent))

  function build(node: Node, key: number, parent: Element): ReactNode {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue ?? ''
      return NO_SPACES.has(parent.localName) && !text.trim() ? null : text
    }
    if (!(node.nodeType === Node.ELEMENT_NODE)) return null
    const el = node as Element
    const tag = el.localName
    if (DROPPED.has(tag)) return null
    if (tag === 'img' || tag === 'video') {
      const id = el.getAttribute('data-picture') ?? ''
      if (!PICTURE_ID.test(id)) return null
      const video = tag === 'video'
      const alt = el.getAttribute(video ? 'aria-label' : 'alt') ?? ''
      const [width, height] = [size(el.getAttribute('width')), size(el.getAttribute('height'))]
      return <Fragment key={key}>{picture({ id, alt, width, height, video })}</Fragment>
    }
    if (tag === 'a' && /^https:\/\//.test(el.getAttribute('href') ?? ''))
      return (
        <a key={key} href={el.getAttribute('href')!} target="_blank" rel="noopener noreferrer">
          {read(el)}
        </a>
      )
    if (!TAGS.has(tag)) return <Fragment key={key}>{read(el)}</Fragment>
    if (tag === 'br') return <br key={key} />
    const dir = el.getAttribute('dir')
    return createElement(
      tag,
      {
        key,
        className: [...el.classList].filter((c) => CLASSES.has(c)).join(' ') || undefined,
        dir: dir === 'rtl' || dir === 'ltr' || dir === 'auto' ? dir : undefined,
        lang: el.getAttribute('lang') ?? undefined,
      },
      ...read(el),
    )
  }

  return read(new DOMParser().parseFromString(html, 'text/html').body)
}
