import { useEffect, useRef, useState } from 'react'
import useDemoFrame from '../demoFrame.js'

// The OurHouse demo lives in public/ourhouse (see scripts/ourhouse-demo to rebuild it).
// This shows its dashboard at full desktop size, scaled down to fit the column.
const DEMO = `${import.meta.env.BASE_URL}ourhouse/`
const APP = `${DEMO}app/dashboard.html?enter`
const APP_WIDTH = 1280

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
export default function OurHousePreview({ running, hidden, onUse }) {
  const isSmall = useMediaQuery(SMALL_SCREEN)
  const screenRef = useRef(null)
  const [scale, setScale] = useState(0.5)
  const [page, setPage] = useState('')
  const { frameRef, near } = useDemoFrame({ screenRef, src: APP, running, onUse })

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / APP_WIDTH))
    observer.observe(screenRef.current)
    return () => observer.disconnect()
  }, [])

  // The app says which page it is on
  useEffect(() => {
    function onMessage(event) {
      if (event.source === frameRef.current?.contentWindow && event.data.ourhousePage) setPage(event.data.ourhousePage)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  function reset() {
    const app = frameRef.current?.contentWindow
    if (!app) return
    app.OurHouseDemo?.reset()
    app.location.replace(APP)
  }

  let note = 'Live preview with made-up data'
  if (isSmall) note = 'OurHouse'
  else if (page === 'login.html' || page === 'register.html') {
    note = "Demo only. No account is created, so please don't use a real password."
  }

  const picture = `${DEMO}preview.webp`
  return (
    <div className="preview">
      <div className="preview-bar">
        <span>{note}</span>
        {!isSmall && <button type="button" className="button" onClick={reset}>Reset demo</button>}
        <a className="button button-primary preview-open" href={`${DEMO}index.html`}>Open full demo</a>
      </div>
      {/* The picture also shows while the live version loads */}
      <div className="preview-screen" data-runs={isSmall ? undefined : 'ourhouse'} ref={screenRef} style={{ backgroundImage: `url(${picture})` }}>
        {isSmall ? (
          <img src={picture} alt="OurHouse dashboard: an illustrated house next to a weekly task board" width="100%" />
        ) : near && (
          <iframe
            ref={frameRef}
            name="ourhouse-preview"
            title="OurHouse dashboard demo"
            style={{ transform: `scale(${scale})`, visibility: hidden ? 'hidden' : 'visible' }}
          />
        )}
      </div>
    </div>
  )
}
