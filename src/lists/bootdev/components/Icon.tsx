const SHAPES = {
  chapters: 'M4 6l2 2 3-4M4 12l2 2 3-4M4 18l2 2 3-4M13 6h8M13 12h8M13 18h8',
  courses: 'M12 4 1.5 9 12 14l10.5-5zM5.5 11.5V17c4 3 9 3 13 0v-5.5M22.5 9v6',
  projects: 'M4 20 15 9M13 7l4 4 3-3-4-4zM5 4l4 4M4 9l5-5M15 15l5 5',
  book: 'M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v13',
  python: 'M8 6 2 12l6 6M16 6l6 6-6 6M14 4l-4 16',
  go: 'M4 5h16v5H4zM4 14h16v5H4zM7.5 7.5h.01M7.5 16.5h.01',
  more: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13.5v6M13.5 16.5h6',
  script: 'M8 4C4 4 7 11 3 12c4 1 1 8 5 8M16 4c4 0 1 7 5 8-4 1-1 8-5 8M12 9h.01M12 15h.01',
  cloud: 'M7 19c-6 0-6-8 0-8 0-8 11-8 11-1 6 0 5 9 0 9zM12 16v-5M9.5 13l2.5-2.5 2.5 2.5',
  bars: 'M3 20h18M6 20v-6M11 20V9M16 20v-9M4 10l5-5 5 2 6-4',
  job: 'M3 8h18v12H3zM8 8V4h8v4M3 13c6 3 12 3 18 0',
}

/** Thin gold line icons, as beside the short texts on Boot.dev's own pages. */
export const Icon = ({ name }: { name: keyof typeof SHAPES }) => (
  <svg
    className="icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={SHAPES[name]} />
  </svg>
)
