import { Component, createRef, type ReactNode, type RefObject } from 'react'

interface Props {
  ticks: unknown
  /** The id of what you just clicked, if that should stay where it is. Emptied once it's done. */
  pin: RefObject<string>
  children: ReactNode
}

interface Spot {
  id: string
  top: number
}

const topOf = (el: Element) => el.getBoundingClientRect().top

/**
 * Movies change shelves when you tick, so things above and around you grow, shrink and move. This
 * scrolls by as much, so what you clicked stays under your finger, and what you're reading stays put
 * when ticks arrive from another device. The keyboard's place follows too.
 * A class, because only a class can measure the page just before React changes it.
 */
export class KeepPlace extends Component<Props, object, Spot[] | null> {
  private root = createRef<HTMLElement>()

  getSnapshotBeforeUpdate(before: Props): Spot[] | null {
    const root = this.root.current!
    const pinned = document.getElementById(this.props.pin.current)
    if (!pinned && (before.ticks === this.props.ticks || topOf(root) >= 0)) return null
    const cards = [...root.querySelectorAll('button[id^="card-"]')]
    // if what you clicked goes away, the card after it takes its place; else what counts is what you see
    const i = pinned ? cards.indexOf(pinned) : 0
    const near = pinned
      ? [pinned, ...cards.slice(i + 1), ...cards.slice(0, Math.max(i, 0)).reverse()]
      : cards.filter((el) => el.getBoundingClientRect().bottom > 0)
    return near.map((el) => ({ id: el.id, top: topOf(el) }))
  }

  componentDidUpdate(_props: Props, _state: object, spots: Spot[] | null) {
    const clicked = this.props.pin.current !== ''
    this.props.pin.current = ''
    const spot = spots?.find((s) => document.getElementById(s.id))
    if (!spot) return
    const el = document.getElementById(spot.id)!
    const moved = topOf(el) - spot.top
    if (moved) window.scrollBy({ top: moved, behavior: 'instant' })
    if (clicked && document.activeElement === document.body) el.focus({ preventScroll: true })
  }

  render() {
    return <main ref={this.root}>{this.props.children}</main>
  }
}
