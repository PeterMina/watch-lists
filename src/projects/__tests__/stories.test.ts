import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Story } from '../model'
import { createStories } from '../stories'
import { readStoryFile, type StoryFile } from '../storyFile'
import type { Picture } from '../store'
import { fakeStore } from './fakeStore'
import { allPictures, dataOf, fileText, pictureId, shed, site, webp } from './sample'

const fileOf = (stories: Story[], pictures: Record<string, Picture> = allPictures): StoryFile => {
  const r = readStoryFile(fileText(stories, pictures))
  if (!r.ok) throw new Error(r.message)
  return r.file
}
const both = () => fileOf([shed, site])
const loaded = () => fakeStore({ shed: dataOf(shed), site: dataOf(site) }, allPictures)
const nothing = () => {}

const made: string[] = []
const freed: string[] = []
beforeEach(() => {
  made.length = freed.length = 0
  URL.createObjectURL = vi.fn(() => {
    made.push(`blob:${made.length + 1}`)
    return made.at(-1)!
  })
  URL.revokeObjectURL = vi.fn((url: string) => void freed.push(url))
})
afterEach(() => {
  // jsdom has neither
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

describe('reading a stories file', () => {
  it('gives the stories and the bytes of their pictures', () => {
    const { stories, pictures } = both()
    expect(stories).toEqual([shed, site])
    expect(pictures.get(pictureId(3))).toEqual(webp(3, 3, 3))
    expect(pictures.size).toBe(4)
  })

  it('says what is wrong, and which story it is', () => {
    const no = (text: string) => {
      const r = readStoryFile(text)
      return r.ok ? 'fine' : r.message
    }
    const good = JSON.parse(fileText([shed], allPictures))
    const notOne = "That isn't a stories file. Nothing changed."
    expect(no('{')).toBe(notOne)
    expect(no('[]')).toBe(notOne)
    expect(no(JSON.stringify({ ...good, kind: 'ticks' }))).toBe(notOne)
    expect(no(JSON.stringify({ ...good, stories: [] }))).toBe(notOne)
    expect(no(JSON.stringify({ ...good, version: 2 }))).toBe(
      'This file is newer than the page. Reload the page and try again.',
    )
    expect(no(JSON.stringify({ ...good, stories: [{ ...shed, episodes: [{}] }] }))).toBe(
      'The story "shed" in this file is broken. Nothing changed.',
    )
    // a project nobody else sees needs a card, or it would have no name on the page
    expect(no(fileText([{ ...shed, card: undefined }], allPictures))).toBe(
      'The story "shed" in this file has no card. Nothing changed.',
    )
    expect(no(fileText([shed, shed], allPictures))).toBe('The story "shed" is in this file twice. Nothing changed.')
    const broken = (p: unknown) => JSON.stringify({ ...good, pictures: { [pictureId(1)]: p } })
    const badPicture = 'A picture in this file is broken. Nothing changed.'
    expect(no(broken({ type: 'image/svg+xml', data: 'AAAA' }))).toBe(badPicture)
    expect(no(broken({ type: 'image/webp', data: '***' }))).toBe(badPicture)
    expect(no(broken({ type: 'image/webp', data: '' }))).toBe(badPicture)
    expect(no(broken({ type: 'image/webp', data: btoa('x'.repeat(900_001)) }))).toBe(badPicture)
    const long = { ...site, episodes: [{ ...site.episodes[0], html: 'x'.repeat(500_000) }] }
    expect(no(fileText([long], {}))).toBe('The story "site" is too long for my account. Nothing changed.')
  })
})

describe('my stories, in the page', () => {
  it('asks the account once, and leaves out a broken one', async () => {
    const fake = fakeStore({ site: dataOf(site), shed: { episodes: 'none' } })
    const mine = createStories(fake.store, 'me')
    expect(await mine.all()).toEqual([site])
    await mine.all()
    expect(fake.calls).toEqual(['all'])
  })

  it('never remembers a failure: with no internet it fails, and later it works', async () => {
    const fake = loaded()
    fake.state.offline = true
    const mine = createStories(fake.store, 'me')
    await expect(mine.all()).rejects.toEqual({ code: 'unavailable' })
    await expect(mine.picture(pictureId(1))).rejects.toEqual({ code: 'unavailable' })
    fake.state.offline = false
    expect(await mine.all()).toHaveLength(2)
    expect(await mine.picture(pictureId(1))).toBe('blob:1')
  })

  it('gets a picture once', async () => {
    const fake = loaded()
    const mine = createStories(fake.store, 'me')
    expect(await Promise.all([mine.picture(pictureId(1)), mine.picture(pictureId(1))])).toEqual(['blob:1', 'blob:1'])
    expect(fake.calls).toEqual([`picture ${pictureId(1)}`])
    await expect(mine.picture(pictureId(9))).rejects.toThrow('not in the account')
  })

  it('closed (I signed out): every picture is freed, and an answer that comes too late is thrown away', async () => {
    const mine = createStories(loaded().store, 'me')
    await mine.picture(pictureId(1))
    const late = [mine.all(), mine.picture(pictureId(2))]
    mine.close()
    expect(freed).toEqual(['blob:1'])
    for (const answer of late) await expect(answer).rejects.toThrow('closed')
    expect(made).toEqual(['blob:1'])
    await expect(mine.all()).rejects.toThrow('closed')
  })
})

describe('loading a file into my account', () => {
  it('says what it would do first, and changes nothing', async () => {
    const fake = fakeStore({ site: dataOf({ ...site, episodes: site.episodes.slice(0, 1) }) })
    const plan = await createStories(fake.store, 'me').plan(both())
    expect(plan).toEqual({
      stories: [
        { id: 'shed', before: 0, after: 2, same: false },
        { id: 'site', before: 1, after: 3, same: false },
      ],
      send: 4,
      missing: 0,
    })
    expect(fake.calls).toEqual(['all'])
  })

  it('compares with what the account has now, not with what this page saw first: another tab may have loaded more', async () => {
    const fake = fakeStore({ site: dataOf({ ...site, episodes: site.episodes.slice(0, 2) }) }, allPictures)
    const mine = createStories(fake.store, 'me')
    await mine.all()
    fake.account.stories.set('site', dataOf(site))
    const older = { ...site, episodes: site.episodes.slice(0, 2) }
    const plan = await mine.plan({ stories: [older], pictures: new Map() })
    expect(plan.stories).toEqual([{ id: 'site', before: 3, after: 2, same: false }])
    expect(await mine.all()).toEqual([site])
  })

  it('puts everything in the account, each story after its own pictures', async () => {
    const fake = fakeStore()
    const steps: string[] = []
    await createStories(fake.store, 'me').add(both(), (done, total) => steps.push(`${done}/${total}`))
    expect([...fake.account.stories.keys()]).toEqual(['shed', 'site'])
    expect(fake.account.stories.get('shed')).toEqual(dataOf(shed))
    expect(Object.fromEntries(fake.account.pictures)).toEqual(allPictures)
    const saves = fake.calls.filter((c) => c.startsWith('save'))
    expect(saves.indexOf('save shed')).toBe(3)
    expect(saves.at(-1)).toBe('save site')
    expect(steps).toEqual(['0/4', '1/4', '2/4', '3/4', '4/4'])
  })

  it('shows them at once: the page asks again after a load', async () => {
    const mine = createStories(fakeStore().store, 'me')
    expect(await mine.all()).toEqual([])
    await mine.add(both(), nothing)
    expect(await mine.all()).toEqual([shed, site])
  })

  it('the internet stops half way: no story points to a picture that is not there, and the same file goes on', async () => {
    const fake = fakeStore()
    fake.state.dropAfter = 3 // the shed is in, the site's picture is not
    const mine = createStories(fake.store, 'me')
    await expect(mine.add(both(), nothing)).rejects.toEqual({ code: 'unavailable' })
    expect([...fake.account.stories.keys()]).toEqual(['shed'])

    Object.assign(fake.state, { offline: false, dropAfter: Infinity })
    fake.calls.length = 0
    expect((await mine.plan(both())).send).toBe(1)
    await mine.add(both(), nothing)
    expect(fake.calls.filter((c) => c.startsWith('save'))).toEqual([`savePicture ${pictureId(4)}`, 'save site'])
    expect(await mine.all()).toEqual([shed, site])
  })

  it('a story whose picture did not arrive is not saved at all', async () => {
    const fake = fakeStore()
    fake.state.dropAfter = 1
    await expect(createStories(fake.store, 'me').add(both(), nothing)).rejects.toEqual({ code: 'unavailable' })
    expect(fake.account.stories.size).toBe(0)
  })

  it('the same file twice sends nothing', async () => {
    const fake = loaded()
    const mine = createStories(fake.store, 'me')
    const plan = await mine.plan(both())
    expect(plan.send).toBe(0)
    expect(plan.stories.map((s) => s.same)).toEqual([true, true])
    await mine.add(both(), nothing)
    expect(fake.calls).toEqual(['all'])
  })

  it('a small file with one new episode brings only what is new', async () => {
    const fake = loaded()
    const more: Story = {
      ...site,
      episodes: [
        ...site.episodes,
        { title: 'Four', when: '', day: '2026-12-06', html: `<img data-picture="${pictureId(5)}">` },
      ],
    }
    const small = fileOf([more], { [pictureId(5)]: webp(5) }) // the older picture isn't in the file: it's in the account
    const mine = createStories(fake.store, 'me')
    expect(await mine.plan(small)).toEqual({
      stories: [{ id: 'site', before: 3, after: 4, same: false }],
      send: 1,
      missing: 0,
    })
    await mine.add(small, nothing)
    expect(fake.calls).toEqual(['all', `savePicture ${pictureId(5)}`, 'save site'])
  })

  it('a picture that is nowhere: it says how many, and loads nothing', async () => {
    const fake = fakeStore()
    const mine = createStories(fake.store, 'me')
    const hole = fileOf([shed], { [pictureId(1)]: webp(1) })
    expect((await mine.plan(hole)).missing).toBe(2)
    await expect(mine.add(hole, nothing)).rejects.toThrow('2 pictures are missing')
    expect(fake.calls).toEqual(['all'])
  })

  it('sends a few pictures at a time, and stops when I sign out', async () => {
    const many = Array.from({ length: 30 }, (_, i) => pictureId(100 + i))
    const html = many.map((id) => `<img data-picture="${id}">`).join('')
    const big = fileOf(
      [{ ...site, episodes: [{ ...site.episodes[0], html }] }],
      Object.fromEntries(many.map((id) => [id, webp(1)])),
    )
    const fake = fakeStore()
    const mine = createStories(fake.store, 'me')
    await expect(mine.add(big, (done) => done === 6 && mine.close())).rejects.toThrow('closed')
    expect(fake.state.most).toBe(4)
    expect(fake.account.pictures.size).toBeLessThan(12)
    expect(fake.account.stories.size).toBe(0)
  })
})
