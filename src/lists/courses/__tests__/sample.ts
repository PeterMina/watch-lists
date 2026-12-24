// Made-up lessons for the tests. The real ones are only in my account, never in this repo.

export const sample = {
  stage: {
    url: 'https://example.com/stage',
    parts: [
      {
        id: 'intro',
        title: 'Hello',
        lessons: [{ id: 'hi', title: 'Welcome', url: 'https://example.com/stage/hi' }],
      },
      { id: 'book', title: 'Handout', lessons: [{ id: 'pdf', title: 'The book', file: true }] },
      {
        id: 'one',
        title: 'Part 1',
        lessons: [
          { id: '1.1', title: '1.1 Stand', url: 'https://example.com/stage/1.1' },
          { id: '1.1.1', title: '1.1.1 Stand, example', kind: 'support' },
          { id: '1.1.2', title: '1.1.2 Stand, question', kind: 'qa' },
          { id: '1.2', title: '1.2 Breathe', url: 'https://example.com/stage/1.2' },
          { id: '1.2.1', title: '1.2.1 Breathe, question', kind: 'qa' },
        ],
      },
      { id: 'two', title: 'Part 2', lessons: [{ id: '2.1', title: '2.1 Speak' }] },
    ],
  },
  film: {
    url: 'https://example.com/film',
    parts: [
      {
        id: 'f1',
        title: 'الفصل الأول',
        lessons: [
          { id: 'f1-1', title: 'ما هي الفكرة؟' },
          { id: 'f1-2', title: 'أول 100 فيديو' },
        ],
      },
      { id: 'f2', title: 'الفصل الثاني', lessons: [{ id: 'f2-1', title: 'درس للتجربة' }] },
    ],
  },
}

export const stored = (s: object = {}) => ({ lessons: sample, watched: [], tried: [], posted: [], ...s })
