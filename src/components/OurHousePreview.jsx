import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { stackFrames } from '../../scripts/ourhouse-demo/frames.js'
import { holdPage } from '../demoFrame.js'

// The OurHouse demo lives in public/ourhouse (see scripts/ourhouse-demo to rebuild it).
// This shows the app at full desktop size, scaled down to fit the column. It starts on the landing page.
const DEMO = `${import.meta.env.BASE_URL}ourhouse/`
const LANDING = `${DEMO}app/landing.html`
const APP_WIDTH = 1280
// The login and register pages are one small form, so they are laid out narrower and scaled up less,
// which keeps their text readable. The frame keeps the same shape (16:10).
const FORM_WIDTH = 960
const FORM_PAGES = ['login.html', 'register.html']

// Pictures of the pages, shown behind the live app: before its first page is drawn (after a refresh, a
// picture of the page that was showing), and while it is hidden. Other pages are much like the dashboard.
// They were taken from the demo at the size it is laid out here.
const PICTURES = { 'landing.html': 'preview-landing.webp', 'login.html': 'preview-login.webp', 'register.html': 'preview-register.webp' }
const pictureOf = (page) => `${DEMO}${PICTURES[page] || 'preview.webp'}`

// On phones the scaled-down app is too small to use, so show a picture of it instead
const SMALL_SCREEN = '(max-width: 800px), (max-height: 500px)'

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

// running: whether it may animate. hidden: the picture shows instead (while the film or a camera sketch runs).
// onUse: the visitor used it while it was stopped, so it should run.
export default function OurHousePreview({ running, hidden, onUse }) {
  const isSmall = useMediaQuery(SMALL_SCREEN)
  const screenRef = useRef(null)
  const framesRef = useRef(null)
  const latest = useRef(null)
  latest.current = { onUse }
  // The page showing, or before the first is drawn, the one that will be:
  // after a refresh, the page that was showing (the app keeps it, see scripts/ourhouse-demo/server.js)
  const [page, setPage] = useState(() => {
    try { return sessionStorage.getItem('ourhouse-demo-page:preview')?.split('?')[0] || 'landing.html' } catch { return 'landing.html' }
  })
  // The window of the page showing, once it is drawn
  const [front, setFront] = useState(null)
  // Load it only once it first comes near the screen, then keep it, so nothing the visitor did in it is lost.
  // (A hidden iframe ignores loading="lazy".)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (seen) return
    const observer = new IntersectionObserver((entries) => { if (entries.at(-1).isIntersecting) setSeen(true) }, { rootMargin: '300px 0px' })
    observer.observe(screenRef.current)
    return () => observer.disconnect()
  }, [seen])

  // Each page loads in a new iframe behind the one showing and takes its place only once it is fully
  // drawn, so moving between pages never flashes (see scripts/ourhouse-demo/frames.js).
  // Each is laid out at the width its page needs, before the page is drawn.
  useEffect(() => {
    if (!seen || isSmall) return
    const box = screenRef.current
    const widths = new WeakMap()
    function size(frame) {
      const width = widths.get(frame) || APP_WIDTH
      Object.assign(frame.style, { width: `${width}px`, height: `${width / 1.6}px`, transform: `scale(${box.clientWidth / width})` })
    }
    const frames = stackFrames(box, {
      // The app's server.js knows the preview by this name
      attributes: { name: 'ourhouse-preview', title: 'OurHouse demo' },
      // Kept after leaving it, so "Reset demo" is instant
      keep: ['landing.html'],
      layout(frame, next) { widths.set(frame, FORM_PAGES.includes(next) ? FORM_WIDTH : APP_WIDTH); size(frame) },
      // The bar's note changes in the same step as the page
      show(frame, next) { flushSync(() => { setPage(next); setFront(frame.contentWindow) }) },
    })
    framesRef.current = frames
    const observer = new ResizeObserver(() => box.querySelectorAll('iframe').forEach(size))
    observer.observe(box)
    let start = 'landing.html'
    try { start = sessionStorage.getItem('ourhouse-demo-page:preview') || start } catch { /* start over */ }
    frames.go(`${DEMO}app/${start}`)
    return () => { observer.disconnect(); frames.destroy(); framesRef.current = null; setFront(null) }
  }, [seen, isSmall])

  // Only the one demo or sketch chosen to run animates (see useRunning.js). The page showing is stopped
  // otherwise, but stays on screen; using it runs it. Pages kept for later are hidden, and server.js
  // stops those drawing.
  useEffect(() => {
    if (!front) return
    return holdPage(front, !running, () => latest.current.onUse())
  }, [front, running])

  // The app says which page it is on
  useEffect(() => {
    function onMessage(event) {
      if (event.source && event.source === framesRef.current?.front?.contentWindow && event.data.ourhousePage) setPage(event.data.ourhousePage)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // Back to the landing page, signed out, with the sample data as it was
  function reset() {
    const frames = framesRef.current
    if (!frames) return
    frames.front?.contentWindow.OurHouseDemo?.reset()
    frames.go(LANDING)
  }

  let note = 'Live preview with made-up data'
  if (isSmall) note = 'OurHouse'
  else if (page === 'login.html' || page === 'register.html') {
    // Short enough to stay on one line next to the buttons at every width
    note = "Don't use a real password"
  }

  const picture = `${DEMO}preview.webp`
  const behind = isSmall ? picture : pictureOf(page)
  return (
    <div className="preview">
      <div className="preview-bar">
        <span>{note}</span>
        {!isSmall && (
          <button
            type="button"
            className="button"
            onClick={reset}
            // The landing page is kept ready (see frames.js); if not yet, start getting it ready now
            onPointerEnter={() => framesRef.current?.prepare(LANDING)}
            onFocus={() => framesRef.current?.prepare(LANDING)}
          >
            Reset demo
          </button>
        )}
        <a className="button button-primary preview-open" href={`${DEMO}index.html`}>Open full demo</a>
      </div>
      {/* Hidden while the film or a camera sketch runs, so the picture shows: see index.css */}
      <div className="preview-screen" data-runs={isSmall ? undefined : 'ourhouse'} ref={screenRef} data-paused={hidden || undefined} style={{ backgroundImage: `url(${behind})` }}>
        {/* Otherwise the app's iframes go here (see above) */}
        {isSmall && <img src={picture} alt="OurHouse dashboard: an illustrated house next to a weekly task board" width="100%" />}
      </div>
    </div>
  )
}
