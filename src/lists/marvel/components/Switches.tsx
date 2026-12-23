import { STUDIOS_SWITCHES, SWITCHES, type Order, type SwitchId } from '../model'
import type { MarvelState } from '../progress'

interface Props {
  state: MarvelState
  onOrder: (o: Order) => void
  onSwitch: (id: SwitchId) => void
  onAllOn: () => void
}

/** The order (release or story) and the switches that show or hide groups of titles. */
export function Switches({ state, onOrder, onSwitch, onAllOn }: Props) {
  const button = (id: SwitchId, label: string) => (
    <button
      key={id}
      type="button"
      data-switch={id}
      aria-pressed={state.switches.includes(id)}
      onClick={() => onSwitch(id)}
    >
      {label}
    </button>
  )
  const group = (ids: readonly SwitchId[]) =>
    SWITCHES.filter((s) => ids.includes(s.id)).map((s) => button(s.id, s.label))
  const others = SWITCHES.filter((s) => !STUDIOS_SWITCHES.includes(s.id)).map((s) => s.id)
  return (
    <div className="controls">
      <div className="segrow">
        <div className="seg" role="group" aria-label="Order">
          <span className="name">Order</span>
          {(['release', 'story'] as const).map((o) => (
            <button key={o} type="button" data-order={o} aria-pressed={state.order === o} onClick={() => onOrder(o)}>
              {o === 'release' ? 'Release order' : 'Story order'}
            </button>
          ))}
        </div>
      </div>
      <div className="segrow">
        <div className="seg" role="group" aria-label="Marvel Studios">
          <span className="name">Marvel Studios</span>
          {group(STUDIOS_SWITCHES)}
        </div>
        <div className="seg" role="group" aria-label="Other studios">
          <span className="name">Others</span>
          {group(others)}
        </div>
      </div>
      <p className="hint">
        {state.order === 'release'
          ? 'Release order follows the dates they came out, phase by phase.'
          : "Story order follows Marvel's own official timeline."}{' '}
        A switch shows or hides a group. Your ticks are kept either way.{' '}
        <button type="button" className="link" id="all-on" onClick={onAllOn}>
          Turn all on
        </button>
      </p>
    </div>
  )
}
