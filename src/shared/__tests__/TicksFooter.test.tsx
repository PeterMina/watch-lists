// Save, load and clear, on the three learning lists: the same footer, each with its own file.

import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BootdevLog from '../../lists/bootdev/BootdevLog'
import * as bootdev from '../../lists/bootdev/state'
import BrilliantLog from '../../lists/brilliant/BrilliantLog'
import * as brilliant from '../../lists/brilliant/state'
import DeepstashLog from '../../lists/deepstash/DeepstashLog'
import * as deepstash from '../../lists/deepstash/state'

const shelf = { finished: [deepstash.deepstashList.books[0].id], reading: [], last: '', added: ['The Hobbit'] }
const lists = [
  {
    name: 'Boot.dev Log',
    Page: BootdevLog,
    key: bootdev.STORAGE_KEY,
    word: 'tick',
    mine: { watched: ['learn-git/setup'], path: 'go' },
    file: bootdev.ticksFileOf(bootdev.parseState({ watched: ['learn-git/setup'] })).text,
    count: 1,
  },
  {
    name: 'Brilliant Log',
    Page: BrilliantLog,
    key: brilliant.STORAGE_KEY,
    word: 'tick',
    mine: { watched: ['thinking-in-python'], last: 'python' },
    file: brilliant.ticksFileOf(brilliant.parseState({ watched: ['thinking-in-python'], last: 'python' })).text,
    count: 1,
  },
  {
    name: 'Deepstash Log',
    Page: DeepstashLog,
    key: deepstash.STORAGE_KEY,
    word: 'book',
    mine: shelf,
    file: deepstash.booksFileOf(deepstash.parseState(shelf)).text,
    count: 2,
  },
]
afterEach(() => vi.restoreAllMocks())

describe.each(lists)('$name', ({ Page, key, word, mine, file, count }) => {
  const draw = (stored?: object) => {
    if (stored) localStorage.setItem(key, JSON.stringify(stored))
    render(
      <MemoryRouter>
        <Page />
      </MemoryRouter>,
    )
  }
  const stored = () => JSON.parse(localStorage.getItem(key) ?? 'null')
  const load = (text: string) =>
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [new File([text], 'mine.json')] } })
  const plural = count === 1 ? word : `${word}s`

  it('loads what another browser saved', async () => {
    draw()
    load(file)
    await waitFor(() => expect(stored()).toEqual(mine))
    expect(screen.getByText(new RegExp(`^Loaded ${count} ${plural} from "mine.json"`))).toBeInTheDocument()
  })

  it('asks before it replaces what you have, and No keeps it', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    draw(mine)
    load(file)
    await screen.findByText('Nothing changed.')
    expect(confirm).toHaveBeenCalledWith(`Replace your ${count} ${plural} with the ${count} in this file?`)
    expect(stored()).toEqual(mine)
  })

  it('leaves everything alone when the file is from somewhere else', async () => {
    draw(mine)
    load('{"hello": 1}')
    await screen.findByText(`"mine.json" isn't a ${word}s file from this page. Nothing changed.`)
    expect(stored()).toEqual(mine)
  })

  it('saves a file with everything in it', () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }))
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    draw(mine)
    fireEvent.click(screen.getByRole('button', { name: `Save my ${word}s to a file` }))
    expect(click).toHaveBeenCalledOnce()
    expect(screen.getByText(new RegExp(`^Saved ${count} ${plural} to `))).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})
