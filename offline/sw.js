// Opens the site with no internet, for the gym. The build writes this file with BUILD filled in: see plugin.ts.
// It keeps the site's own files, its pictures and its letters. My account and every other site are never touched.

const BUILD = __BUILD__
const SCOPE = '/watch-lists/'
const VERSIONS = 'watch-lists-v-'
const CURRENT = VERSIONS + BUILD.version
/** Pictures and letters, kept once I've seen them */
const SEEN = 'watch-lists-seen'
/** With a weak signal: how long to wait for the newest page */
const PATIENCE = 3000

const mine = async () => (await caches.keys()).filter((k) => k === SEEN || k.startsWith(VERSIONS))

self.addEventListener('install', (event) => {
  self.skipWaiting()
  if (BUILD.on) event.waitUntil(caches.open(CURRENT).then((cache) => cache.addAll(BUILD.files)))
})

self.addEventListener('activate', (event) => event.waitUntil(BUILD.on ? tidy() : leave()))

/** Keeps this version and the one before it: a page still open on that one may ask for its files. */
async function tidy() {
  const old = (await mine()).filter((k) => k !== SEEN && k !== CURRENT)
  await Promise.all(old.slice(0, -1).map((k) => caches.delete(k)))
  const seen = await caches.open(SEEN)
  await Promise.all((await seen.keys()).map((request) => iKeep(new URL(request.url)) || seen.delete(request)))
  await self.clients.claim()
}

async function leave() {
  await Promise.all((await mine()).map((k) => caches.delete(k)))
  await self.registration.unregister()
}

async function kept(request) {
  for (const name of await mine()) {
    const found = await (await caches.open(name)).match(request)
    if (found) return found
  }
}

/** Asked for in a way that shows whether it worked, also for the letters of Google Fonts. */
async function fetchAndKeep(url) {
  const answer = await fetch(url, { mode: 'cors', credentials: 'omit' })
  if (answer.ok) await (await caches.open(SEEN)).put(url, answer.clone())
  return answer
}

/** The newest page. When there's no answer: the page of this version, whose files are all here. */
async function page(request) {
  let timer
  const late = new Promise((_, no) => {
    timer = setTimeout(() => no(new Error('too slow')), PATIENCE)
  })
  try {
    const answer = await Promise.race([fetch(request), late])
    // a direct link is a 404 with the site in it, so only a broken server is a failure
    if (answer.status < 500) return answer
  } catch {
    // no internet
  } finally {
    clearTimeout(timer)
  }
  return new Response(BUILD.html, { headers: { 'content-type': 'text/html; charset=utf-8' } })
}

const isMine = (url) => url.origin === self.location.origin
const isLetterList = (url) => url.hostname === 'fonts.googleapis.com'
/** Kept once I've seen it: the letters, and the pictures of this version. */
const iKeep = (url) =>
  isMine(url) ? BUILD.pictures.includes(url.pathname) : isLetterList(url) || url.hostname === 'fonts.gstatic.com'
/** The files of the site, also those of an older or a newer version: a page open on that one asks for them. */
const isFile = (url) =>
  isMine(url) && (url.pathname.startsWith(`${SCOPE}assets/`) || BUILD.files.includes(url.pathname))

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (!BUILD.on || request.method !== 'GET') return
  if (request.mode === 'navigate') return event.respondWith(page(request))
  const url = new URL(request.url)
  if (!iKeep(url) && !isFile(url)) return // my account, and everything else
  const looked = kept(request.url)
  event.respondWith(looked.then((found) => found ?? (iKeep(url) ? fetchAndKeep(request.url) : fetch(request))))
  // the list of letters can change: looked up again behind the page, and no internet is fine then
  if (isLetterList(url)) event.waitUntil(looked.then((found) => found && fetchAndKeep(request.url)).catch(() => {}))
})

/** What the page loaded before I was here, on the first visit. */
self.addEventListener('message', (event) => {
  if (!BUILD.on || !Array.isArray(event.data)) return
  const missing = async (url) => (await kept(url)) ?? fetchAndKeep(url)
  const urls = event.data.filter((url) => iKeep(new URL(url)))
  event.waitUntil(Promise.all(urls.map((url) => missing(url).catch(() => {}))))
})
