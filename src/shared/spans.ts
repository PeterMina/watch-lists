/** How many of the 12 columns each group of a row gets. An open one has the row to itself; the closed ones before it
 * and after it fill theirs, so nothing has to change places. */
export function spansOf(spans: number[], open: boolean[]): number[] {
  const together = (i: number) => {
    if (open[i]) return spans[i]
    let [from, to] = [i, i + 1]
    while (from > 0 && !open[from - 1]) from--
    while (to < spans.length && !open[to]) to++
    return spans.slice(from, to).reduce((a, b) => a + b, 0)
  }
  return spans.map((span, i) => (12 * span) / together(i))
}
