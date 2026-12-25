// @vitest-environment node
// The real worker file, with a made-up browser around it: what it answers, and what it leaves alone.

import vm from 'node:vm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { worker } from './plugin.ts'

const SITE = 'https://example.github.io'
const PAGE = '<!doctype html><title>kept</title>'
const JS = '/watch-lists/assets/index-1.js'
const SHIP = '/watch-lists/assets/ship-1.webp'

type Handler = (event: Record<string, unknown>) => void
type Answer = (request: Request) => Promise<Response>

/** All caches of the origin: a new version of the worker finds what the last one kept. */
class Caches {
  all = new Map<string, Map<string, Response>>()
  keys = async () => [...this.all.keys()]
  delete = async (name: string) => this.all.delete(name)
  open = async (name: string) => {
    const kept = this.all.get(name) ?? new Map<string, Response>()
    this.all.set(name, kept)
    const url = (r: Request | string) => new URL(typeof r === 'string' ? r : r.url, SITE).href
    return {
      match: async (r: Request | string) => kept.get(url(r))?.clone(),
      put: async (r: Request | string, answer: Response) => void kept.set(url(r), answer),
      keys: async () => [...kept.keys()].map((u) => new Request(u)),
      delete: async (r: Request | string) => kept.delete(url(r)),
      addAll: async (list: string[]) => {
        const got = await Promise.all(list.map((u) => net(new Request(new URL(u, SITE)))))
        if (got.some((a) => !a.ok)) throw new TypeError('a file is missing')
        list.forEach((u, i) => kept.set(url(u), got[i]))
      },
    }
  }
}

let caches: Caches
let asked: string[]
let answer: Answer
const net = (r: Request | string, init?: RequestInit) => {
  const request = new Request(r, init)
  asked.push(request.url)
  return answer(request)
}
const online: Answer = async (r) => new Response(`from the internet: ${new URL(r.url).pathname}`)
const cut: Answer = async () => {
  throw new TypeError('Failed to fetch')
}

async function start({ on = true, html = PAGE, files = [JS], pictures = [SHIP] } = {}) {
  const heard: Record<string, Handler> = {}
  const self = {
    addEventListener: (type: string, handler: Handler) => (heard[type] = handler),
    location: new URL(`${SITE}/watch-lists/sw.js`),
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}) },
    registration: { unregister: vi.fn(async () => true) },
  }
  vm.runInNewContext(worker({ on, html, files, pictures }), {
    ...{ self, caches, fetch: net, URL, Request, Response, setTimeout, clearTimeout },
  })
  const run = async (type: string, more: object = {}) => {
    const waits: Promise<unknown>[] = []
    heard[type]?.({ ...more, waitUntil: (p: Promise<unknown>) => waits.push(p) })
    await Promise.all(waits)
  }
  const ask = async (url: string, { page = false, method = 'GET' } = {}) => {
    const request = new Request(new URL(url, SITE), { method })
    if (page) Object.defineProperty(request, 'mode', { value: 'navigate' })
    let given: Promise<Response> | undefined
    await run('fetch', { request, respondWith: (p: Promise<Response>) => (given = p) })
    return given && (await given)
  }
  await run('install')
  await run('activate')
  asked.length = 0
  return { ...self, run, ask }
}

beforeEach(() => {
  caches = new Caches()
  asked = []
  answer = online
})
afterEach(() => vi.useRealTimers())

describe('opening a page', () => {
  it('comes from the internet when there is one', async () => {
    const sw = await start()
    expect(await (await sw.ask('/watch-lists/', { page: true }))!.text()).toBe('from the internet: /watch-lists/')
  })

  it('a direct link answers 404 with the site in it: that is no failure', async () => {
    const sw = await start()
    answer = async () => new Response('the site', { status: 404 })
    const got = (await sw.ask('/watch-lists/kholysthenics/log', { page: true }))!
    expect([got.status, await got.text()]).toEqual([404, 'the site'])
  })

  it.each<[string, Answer]>([
    ['no internet', cut],
    ['the server is broken', async () => new Response('sorry', { status: 503 })],
  ])('%s: the page kept with the site', async (_why, is) => {
    const sw = await start()
    answer = is
    const got = (await sw.ask('/watch-lists/kholysthenics/log', { page: true }))!
    expect([got.status, got.headers.get('content-type'), await got.text()]).toEqual([
      200,
      'text/html; charset=utf-8',
      PAGE,
    ])
  })

  it('a signal too weak to answer: the kept page after three seconds', async () => {
    const sw = await start()
    vi.useFakeTimers()
    answer = () => new Promise(() => {})
    const got = sw.ask('/watch-lists/', { page: true })
    await vi.advanceTimersByTimeAsync(3000)
    expect(await (await got)!.text()).toBe(PAGE)
  })
})

describe('the files of the site', () => {
  it('are kept when it installs, and never asked for again', async () => {
    const sw = await start()
    answer = cut
    expect(await (await sw.ask(JS))!.text()).toBe(`from the internet: ${JS}`)
    expect(asked).toEqual([])
  })

  it('it does not install when one is missing', async () => {
    answer = async (r) => new Response('', { status: r.url.endsWith('.js') ? 404 : 200 })
    await expect(start()).rejects.toThrow('missing')
  })

  it('a picture is kept once I have seen it, a missing one is not', async () => {
    const sw = await start()
    await sw.ask('/watch-lists/assets/ship-1.webp')
    answer = async () => new Response('', { status: 404 })
    expect((await sw.ask('/watch-lists/assets/gone-1.webp'))!.status).toBe(404)
    answer = cut
    expect((await sw.ask('/watch-lists/assets/ship-1.webp'))!.ok).toBe(true)
    await expect(sw.ask('/watch-lists/assets/gone-1.webp')).rejects.toThrow()
  })
})

describe('the letters', () => {
  const css = 'https://fonts.googleapis.com/css2?family=Lato'
  const font = 'https://fonts.gstatic.com/s/lato/v1/a.woff2'

  it('are kept, and the list of them is looked up again behind the page', async () => {
    const sw = await start()
    await sw.ask(css)
    await sw.ask(font)
    answer = async () => new Response('newer')
    expect(await (await sw.ask(css))!.text()).toBe('from the internet: /css2')
    expect(await (await sw.ask(css))!.text()).toBe('newer')
    answer = cut
    expect((await sw.ask(css))!.ok).toBe(true)
    expect((await sw.ask(font))!.ok).toBe(true)
  })

  it('what the page loaded before the worker was there is kept too, and nothing else', async () => {
    const sw = await start()
    await sw.run('message', {
      data: [css, font, `${SITE}/watch-lists/assets/ship-1.webp`, 'https://firestore.googleapis.com/x'],
    })
    expect(asked).toEqual([css, font, `${SITE}/watch-lists/assets/ship-1.webp`])
    answer = cut
    expect((await sw.ask(font))!.ok).toBe(true)
  })
})

describe('what it leaves alone', () => {
  it.each([
    'https://firestore.googleapis.com/v1/x',
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup',
    'https://watch-lists-e8e58.firebaseapp.com/__/auth/handler',
    'https://i.ytimg.com/vi/x/hq.jpg',
    '/another-site/index.js',
    '/watch-lists/sw.js',
  ])('%s', async (url) => {
    expect(await (await start()).ask(url)).toBeUndefined()
  })

  it('anything that is not reading', async () => {
    expect(await (await start()).ask('/watch-lists/', { method: 'POST' })).toBeUndefined()
  })
})

describe('a new version', () => {
  it('takes over at once, and keeps the files of the last one for a page still open on it', async () => {
    await caches.open('another-site-v1')
    await start()
    await start({ html: 'second', files: ['/watch-lists/assets/index-2.js'] })
    const third = await start({ html: 'third', files: ['/watch-lists/assets/index-3.js'] })
    expect(third.skipWaiting).toHaveBeenCalled()
    expect(third.clients.claim).toHaveBeenCalled()
    expect((await caches.keys()).filter((k) => k.startsWith('watch-lists-v-'))).toHaveLength(2)
    expect(await caches.keys()).toContain('another-site-v1')
    answer = cut
    expect((await third.ask('/watch-lists/assets/index-2.js'))!.ok).toBe(true)
    expect((await third.ask('/watch-lists/assets/index-3.js'))!.ok).toBe(true)
    await expect(third.ask(JS)).rejects.toThrow()
    expect(await (await third.ask('/watch-lists/', { page: true }))!.text()).toBe('third')
  })

  it('a file of the newer site, asked for through the old worker, is not kept beside the letters', async () => {
    const old = await start()
    await old.ask('/watch-lists/assets/index-2.js')
    await old.ask('/watch-lists/assets/index-2.css')
    await old.run('message', { data: [`${SITE}/watch-lists/assets/index-2.js`] })
    expect(caches.all.get('watch-lists-seen')?.size ?? 0).toBe(0)
  })

  it('pictures only the older site had go, the others and the letters stay', async () => {
    const font = 'https://fonts.gstatic.com/s/lato/v1/a.woff2'
    const town = '/watch-lists/assets/town-1.webp'
    const old = await start({ pictures: [SHIP, town] })
    for (const url of [SHIP, town, font]) await old.ask(url)
    const second = await start({ html: 'second' })
    answer = cut
    expect((await second.ask(font))!.ok).toBe(true)
    expect((await second.ask(SHIP))!.ok).toBe(true)
    await expect(second.ask(town)).rejects.toThrow()
  })

  it('the same version twice keeps its files', async () => {
    await start()
    const again = await start()
    answer = cut
    expect((await again.ask(JS))!.ok).toBe(true)
  })
})

it('switched off: it removes itself and what it kept, and answers nothing', async () => {
  await caches.open('another-site-v1')
  await start()
  const off = await start({ on: false })
  expect(await caches.keys()).toEqual(['another-site-v1'])
  expect(off.registration.unregister).toHaveBeenCalled()
  expect(await off.ask('/watch-lists/', { page: true })).toBeUndefined()
})
