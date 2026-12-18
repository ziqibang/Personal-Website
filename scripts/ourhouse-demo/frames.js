// Shows the OurHouse demo in stacked iframes, so moving between pages never flashes.
// Used by the full demo (index.html, from a copy in public/ourhouse) and the portfolio's preview
// (src/components/OurHousePreview.jsx).
//
// Each move loads the next page in a new iframe behind the current one, out of sight. It takes the
// front only once its page is completely drawn: styles, layout, fonts, pictures, the content it fetches,
// its animated canvases. Its entrance animations are skipped to their end, so no fade shows when it
// appears. Until then the page before it stays on screen and usable. The swap is
// one step, and the old iframe is removed in it. (A fresh iframe for each page also keeps the browser's
// Back button to the steps the page around the app adds.)
//
// The app's pages ask for the next page instead of leaving (see "leaveFor" in server.js).

const EFFECT_ROOTS = '#beams-root, #antigravity-root, #grainient-root'
const MAX_WAIT = 6000 // after this, show the page anyway

export const pageOf = (url) => new URL(url, location.href).pathname.split('/').pop()

// box: the element the iframes fill, on top of each other.
// attributes: set on each iframe, like its title.
// layout(frame, page): size an iframe for the page it is about to show, before it is drawn.
// show(frame, page): called in the same step as the swap, to update what is around the iframes.
// navigate(url): what to do when the app asks for a page; by default, go to it.
// keep: pages that show no data (like the landing page), kept after leaving them so going back is
// instant, as with "Reset demo". They are also prepared in the background (see prepare) when missing,
// as after a refresh. A kept page is hidden, and server.js stops it drawing meanwhile. (It keeps its
// size: with display: none, its 3D scenes would start over when shown again.)
export function stackFrames(box, { attributes = {}, layout = () => {}, show = () => {}, navigate, keep = [] } = {}) {
  let front = null
  let loading = null // the frame that will replace the front one once it's ready
  let preparing = null // a kept page loading in the background
  const kept = new Map() // page -> its iframe, while it isn't showing
  let later = 0

  const host = {
    go: (url) => (navigate ? navigate(url) : go(url)),
    isFront: (win) => !!front && front.contentWindow === win,
  }
  const pageIn = (frame) => pageOf(frame.contentWindow?.location.href || frame.src)

  // Loads a page in a new iframe behind the one showing; ready(frame, page, complete) once it is drawn
  function load(url, ready) {
    const frame = document.createElement('iframe')
    for (const [name, value] of Object.entries(attributes)) frame.setAttribute(name, value)
    // Out of sight, behind the page showing, and not reachable by keyboard or screen readers yet
    frame.style.opacity = '0'
    frame.style.zIndex = '0'
    frame.inert = true
    frame.setAttribute('aria-hidden', 'true')
    frame.ourhouseHost = host // the app's server.js looks for this
    frame.ourhouseReady = ready
    frame.src = new URL(url, location.href).href
    layout(frame, pageOf(url))
    frame.addEventListener('load', async () => {
      let win
      try {
        win = frame.contentWindow
        // Just after the site is updated, the browser may still have the app's previous server.js
        // (GitHub Pages lets it keep files for 10 minutes). That one never says it's drawn, so the page
        // would never show. Fetch the app's files again, past the cache, and reload it, once.
        if (typeof win.OurHouseDemo?.nowShowing !== 'function') {
          if (frame.dataset.refreshed) return
          frame.dataset.refreshed = 'yes'
          const files = [win.location.href, 'server.js', 'data.js'].map((file) => new URL(file, win.location.href))
          await Promise.all(files.map((file) => fetch(file, { cache: 'reload' }).catch(() => {})))
          win.location.reload()
          return
        }
        // A page that redirects (like Django's) is never shown: wait for the one it leads to
        if (!win.OurHouseDemo.shown) return
      } catch {
        return
      }
      const page = pageOf(win.location.href)
      layout(frame, page)
      const complete = await drawn(win)
      frame.ourhouseReady(frame, page, complete)
    })
    box.append(frame)
    return frame
  }

  function whenLoaded(frame, page) {
    if (loading !== frame) return // another page was asked for meanwhile
    loading = null
    swap(frame, page)
  }

  function go(url) {
    stopLoading()
    const page = pageOf(url)
    // Already showing a page that shows no data: nothing to change
    if (front && keep.includes(page) && pageIn(front) === page) {
      front.contentWindow.OurHouseDemo.nowShowing()
      return
    }
    if (kept.has(page)) {
      const frame = kept.get(page)
      kept.delete(page)
      revive(frame, page)
      return
    }
    // Being prepared already: show it now if it's drawn, or once it is
    if (preparing && pageIn(preparing) === page) {
      const frame = preparing
      preparing = null
      loading = frame
      if (frame.ourhouseDrawn) whenLoaded(frame, page)
      else frame.ourhouseReady = whenLoaded
      return
    }
    loading = load(url, whenLoaded)
  }

  // Load a kept page in the background, if it isn't there yet, so going to it will be instant
  function prepare(url) {
    const page = pageOf(url)
    if (!keep.includes(page) || kept.has(page) || preparing || (loading && pageIn(loading) === page) || (front && pageIn(front) === page)) return
    preparing = load(url, (frame, page, complete) => {
      if (preparing !== frame) return
      // Not drawn (the preview was hidden meanwhile): it wouldn't be instant, so let it go
      if (!complete) {
        preparing = null
        frame.remove()
        return
      }
      // Let its animations settle (the landing page's lanyard drops in), then keep it, still
      frame.ourhouseDrawn = true
      setTimeout(() => {
        if (preparing !== frame) return
        preparing = null
        park(frame, page)
      }, 3000)
    })
  }

  // A kept page: draw it again behind the one showing (its canvases need a few frames), then swap
  async function revive(frame, page) {
    loading = frame
    frame.style.visibility = ''
    layout(frame, page)
    frame.contentWindow.OurHouseDemo.wake()
    await drawn(frame.contentWindow, { settled: true })
    if (loading !== frame) return
    loading = null
    swap(frame, page)
  }

  // Another page was asked for: a kept page that was being shown again goes back to waiting,
  // anything else is dropped
  function stopLoading() {
    const frame = loading
    loading = null
    if (!frame) return
    if (frame.dataset.kept) park(frame, pageIn(frame))
    else frame.remove()
  }

  function park(frame, page) {
    frame.style.opacity = '0'
    frame.style.zIndex = '0'
    frame.inert = true
    frame.setAttribute('aria-hidden', 'true')
    frame.style.visibility = 'hidden'
    frame.dataset.kept = 'yes'
    frame.contentWindow.document.activeElement?.blur?.()
    if (kept.get(page) !== frame) kept.get(page)?.remove()
    kept.set(page, frame)
  }

  function swap(frame, page) {
    frame.style.opacity = ''
    frame.style.zIndex = '1'
    frame.inert = false
    frame.removeAttribute('aria-hidden')
    const old = front
    front = frame
    frame.contentWindow.OurHouseDemo.nowShowing()
    if (old) {
      const oldPage = pageIn(old)
      if (keep.includes(oldPage)) park(old, oldPage)
      else old.remove()
    }
    show(frame, page)
    // A moment after a page shows, prepare the kept pages that are missing (as after a refresh)
    clearTimeout(later)
    later = setTimeout(() => {
      if (!front) return
      for (const name of keep) prepare(new URL(name, front.contentWindow.location.href).href)
    }, 1500)
  }

  return {
    go,
    prepare,
    get front() { return front },
    destroy() {
      clearTimeout(later)
      for (const frame of [loading, preparing, front, ...kept.values()]) frame?.remove()
      kept.clear()
      loading = preparing = front = null
    },
  }
}

// Resolves once the page in this window is completely drawn: true, or false if it gave up waiting.
// settled: the page has finished loading before (a kept page), so don't wait for it to go quiet.
async function drawn(win, { settled = false } = {}) {
  const doc = win.document
  const start = performance.now()
  // Another frame of the page; rAF stops while the frame is hidden, so don't rely on it alone
  const tick = () => new Promise((resolve) => { win.requestAnimationFrame(() => resolve()); setTimeout(resolve, 100) })

  // Content that the page adds after loading, like the task list it fetches
  let lastChange = settled ? -Infinity : performance.now()
  const observer = new win.MutationObserver(() => { lastChange = performance.now() })
  observer.observe(doc.documentElement, { childList: true, subtree: true })
  // Files the page's scripts load after loading, like textures and animations
  const resources = () => win.performance.getEntriesByType('resource').length
  let lastCount = resources()
  let lastLoad = settled ? -Infinity : performance.now()

  const probe = document.createElement('canvas')
  probe.width = probe.height = 32
  const context = probe.getContext('2d', { willReadFrequently: true })
  const framesSinceDrawn = new WeakMap()

  // Every visible canvas has drawn something, and the WebGL ones have shown it for a few frames
  function canvasesDrawn() {
    for (const root of doc.querySelectorAll(EFFECT_ROOTS)) if (!root.querySelector('canvas')) return false
    for (const canvas of doc.querySelectorAll('canvas')) {
      if (!canvas.width || !canvas.height || !canvas.getClientRects().length) continue
      if (canvas.closest(EFFECT_ROOTS)) {
        // WebGL canvases can't be read back here; the app's server.js notes their first draw
        if (!win.OurHouseDemo.drawn(canvas)) return false
        const n = (framesSinceDrawn.get(canvas) || 0) + 1
        framesSinceDrawn.set(canvas, n)
        if (n < (settled ? 2 : 3)) return false
      } else {
        context.clearRect(0, 0, 32, 32)
        context.drawImage(canvas, 0, 0, 32, 32)
        if (!context.getImageData(0, 0, 32, 32).data.some((value, i) => i % 4 === 3 && value)) return false
      }
    }
    return true
  }

  let complete = false
  try {
    await Promise.race([doc.fonts.ready, new Promise((resolve) => setTimeout(resolve, MAX_WAIT))])
    while (performance.now() - start < MAX_WAIT) {
      await tick()
      const now = performance.now()
      if (resources() !== lastCount) { lastCount = resources(); lastLoad = now }
      if (now - lastChange < 150 || now - lastLoad < 150) continue
      if (![...doc.images].every((img) => img.complete)) continue
      if (!canvasesDrawn()) continue
      // Entrance animations (like the landing page's text fading in) would play out of sight: skip to
      // their end, so the page appears complete without waiting. Ones that repeat forever keep going.
      for (const animation of doc.getAnimations()) {
        if (animation.playState === 'running' && Number.isFinite(animation.effect?.getComputedTiming().endTime)) animation.finish()
      }
      complete = true
      break
    }
    await Promise.all([...doc.images].map((img) => img.decode().catch(() => {})))
    await tick()
    if (!settled) await tick()
  } finally {
    observer.disconnect()
  }
  return complete
}
