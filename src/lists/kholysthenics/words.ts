// What the page says while I log a day: one place for the numbers and the words around them.

import { short } from './draft'
import { evaluate, type LiftOutcome } from './rules'
import type { SetDone, TrainingLift } from './training'

/** 17.5 -> "+17.5 kg" */
export const plus = (kg: number) => `+${Number(kg.toFixed(2))} kg`
/** What the drawing of the plates says to a screen reader */
export const chainLabel = (kg: number) => (kg ? `${kg} kg of plates on a chain` : 'An empty chain')
/** 3 -> "all three" */
const all = (n: number) => `all ${['', 'one', 'two', 'three', 'four', 'five', 'six'][n] ?? n}`
const listed = (sets: readonly SetDone[]) => sets.map((s) => s.reps).join(', ')
const lightest = (sets: readonly SetDone[]) => Math.min(...sets.map((s) => s.kg))

/** "3 sets of 4 to 6. Last time 6, 5, 4 at +12.5 kg. My best is +32.5 kg." */
export function planWords(l: TrainingLift, before: readonly SetDone[] | null): string {
  const reps = l.repMin === l.repMax ? l.repMin : `${l.repMin} to ${l.repMax}`
  const own = l.bodyweight ? ', with my own weight' : ''
  return [
    `${l.sets} sets of ${reps}${l.perLeg ? ' on each leg' : ''}${own}.`,
    before && `Last time ${listed(before)}${l.bodyweight ? '' : ` at ${plus(lightest(before))}`}.`,
    l.best !== null && !l.bodyweight && `My best is ${plus(l.best)}.`,
  ]
    .filter(Boolean)
    .join(' ')
}

/**
 * What my sets earned, in a line and a smaller one. Before the last set: what they can still earn, with the
 * sets I haven't done at the top of the range and `chain` as their weight.
 */
export function verdictWords(
  l: TrainingLift,
  sets: readonly (SetDone | null)[],
  before: readonly SetDone[] | null,
  chain: number,
): [string, string] {
  const full = sets.map((s) => s ?? { reps: l.repMax, kg: chain })
  const v = evaluate(l, full, before)
  if (v.state === 'pending') return ['', '']
  const going = sets.includes(null)
  const top = `${l.repMax} on ${all(l.sets)}`
  const stay = l.bodyweight ? '' : ` Stay at ${plus(v.kg)}.`
  switch (v.state) {
    case 'up':
      if (going) return [`Get ${top} and the next time is ${plus(v.next)}.`, '']
      return [
        `${top}. Next time: ${plus(v.next)}.`,
        `${Number(v.step.toFixed(2))} kg more${v.under ? ", because I'm still under my best." : '. This is new ground, so a small step.'}`,
      ]
    case 'cap':
      if (going)
        return [`Get ${top}.`, l.bodyweight ? '' : `The weight stays at ${plus(v.kg)}: I add reps, not plates.`]
      if (l.bodyweight) return [`${top}.`, 'Next: go down slower, then a harder exercise.']
      return [`${top}, at the top weight.`, 'The weight stays. Next: go down slower, then a harder exercise.']
    case 'hold':
      if (going) return [`Keep every set at ${l.repMin} or more.`, `Next time I go for ${top} again.`]
      return [
        `Good.${stay}`,
        v.capped ? `Next time I go for ${top}.` : `It goes up when ${all(l.sets)} sets reach ${l.repMax}.`,
      ]
    case 'miss':
      return [
        `Under ${l.repMin} on a set.${stay}`,
        v.capped
          ? `Same ${l.bodyweight ? 'again' : 'weight'} next time.`
          : 'If it happens again next time, it goes one step down.',
      ]
    case 'drop':
      return [`Under ${l.repMin} two times in a row. Next time: ${plus(v.next)}.`, 'One step down, then up again.']
  }
}

/** After logging: "Pull ups 6, 6, 6 at +17.5 kg." and what it changed. */
export function outcomeWords(o: LiftOutcome, bodyweight = false): [string, string] {
  const did = `${short(o.name)} ${o.reps.join(', ')}`
  if (bodyweight) return [`${did}.`, 'The same again next time.']
  const said = `${did} at ${plus(o.kg)}.${o.best ? ' A new best.' : ''}`
  if (o.next === null) return [said, `Next time stays at ${plus(o.kg)}.`]
  if (!o.days.length) return [said, `Next time: ${plus(o.next)}.`]
  const days = o.days.map((d, i) => (i ? `day ${d}` : `Day ${d}`))
  const last = days.pop()!
  return [said, `${days.length ? `${days.join(', ')} and ${last} are` : `${last} is`} now ${plus(o.next)}.`]
}
