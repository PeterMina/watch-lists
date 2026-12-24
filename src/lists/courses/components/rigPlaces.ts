/** The truss is this wide in its own drawing. */
export const RIG = 760

/** Where a lamp hangs, how far it turns to the middle, and where its light leaves it (in % of the width). */
export function lampAt(i: number, of: number) {
  const x = (RIG / of) * (i + 0.5)
  const turn = ((RIG / 2 - x) / RIG) * 46
  return { x, turn, lens: ((x + 23 * Math.sin((turn * Math.PI) / 180)) / RIG) * 100 }
}
