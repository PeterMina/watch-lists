/**
 * Keeps the site in this browser, so it opens with no internet: at the gym, mostly. The worker is offline/sw.js, and
 * only the built site has one.
 */
export function keepForOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const first = !navigator.serviceWorker.controller
  const keep = async () => {
    const registration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
    // a browser looks for a new version when it feels like it: I want it kept while I still have internet
    if (!first) return void (await registration.update())
    // on the first visit the letters came before the worker: it gets the list of what I have
    const { active } = await navigator.serviceWorker.ready
    await document.fonts.ready
    active?.postMessage(performance.getEntriesByType('resource').map((e) => e.name))
  }
  // a browser that doesn't allow it, or has no internet, has the site as before
  window.addEventListener('load', () => void keep().catch(() => {}))
}
