/** What a visitor sees: how many there are says nothing about the course. */
const DARK: boolean[] = Array(36).fill(false)

/** The wall of screens behind the camera: one comes on for every lesson done, and the next one is recording. */
export function Screens({ done = DARK, next }: { done?: readonly boolean[]; next?: number }) {
  return (
    <ol className="screens" aria-hidden="true">
      {done.map((on, i) => (
        <li key={i} className={on ? 'on' : i === next ? 'rec' : undefined} style={{ '--n': i % 5 } as object} />
      ))}
    </ol>
  )
}
