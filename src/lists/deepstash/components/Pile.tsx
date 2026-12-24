import type { Book } from '../model'
import { bookStyle } from './bookStyle'

/** How many books the pile shows: the last ones you finished */
const TOP = 7

/** The cat that sleeps on what you've read. My own drawing. */
export const Cat = () => (
  <svg className="cat" viewBox="0 0 170 74" aria-hidden="true">
    <path d="M22 74C4 74 4 48 24 34 46 18 96 12 124 26c26 13 30 48 8 48z" fill="#3a2430" />
    <path
      className="tail"
      d="M128 70c24 2 30-14 20-24"
      fill="none"
      stroke="#3a2430"
      strokeWidth="11"
      strokeLinecap="round"
    />
    <path d="M12 44 13 22l14 8q9-3 18 0l13-9 2 23c1 15-10 24-24 24S11 60 12 44z" fill="#46303c" />
    <path d="m16 28 7 6-7 5zM55 27l-7 6 8 5z" fill="#e79aa9" />
    <path d="M20 48q5 5 10 0M41 48q5 5 10 0" fill="none" stroke="#f6d9b0" strokeWidth="2.6" strokeLinecap="round" />
    <path d="m33 54 3 2.6 3-2.6z" fill="#e79aa9" />
    <path d="M8 52l-9-2M8 57l-9 2M63 52l9-3M63 57l9 1" stroke="#c9a9b5" strokeWidth="1.3" />
    <path
      className="breath"
      d="M66 38c18-12 42-12 56 2"
      fill="none"
      stroke="#5a3f4d"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <path d="M46 72q-4-12 10-13t16 13z" fill="#46303c" />
  </svg>
)

/** The finished books, lying in a pile on the desk. The shelf below still has every one of them. */
export function Pile({ books }: { books: Book[] }) {
  return (
    <div className="pile" aria-hidden="true">
      <Cat />
      {books.slice(0, TOP).map((b, i) => (
        <span key={b.id} style={{ ...bookStyle(b), '--x': `${((i * 37) % 5) * 5 - 10}px` } as object}>
          {b.name}
        </span>
      ))}
    </div>
  )
}
