import { useEffect, useRef, useState } from 'react'
import useDemoFrame from '../demoFrame.js'

// The CMU Fence demo lives in public/cmu-fence (see scripts/cmu-fence-demo to rebuild it).
// Like OurHousePreview, this runs the app at desktop size, scaled down to fit the column.
const DEMO = `${import.meta.env.BASE_URL}cmu-fence/`
const APP = `${DEMO}app/index.html?board`
// Just big enough for the whole board, so it never needs to scroll
const APP_WIDTH = 1100
const APP_HEIGHT = 980

// On phones the scaled-down app is too small to use, so show a picture of it instead
const SMALL_SCREEN = '(max-width: 800px), (max-height: 500px)'

export default function CmuFencePreview({ running, hidden, onUse }) {
  const [isSmall, setIsSmall] = useState(() => window.matchMedia(SMALL_SCREEN).matches)
  const screenRef = useRef(null)
  const { frameRef, near } = useDemoFrame({ screenRef, src: APP, running, onUse })
  const [scale, setScale] = useState(0.5)

  useEffect(() => {
    const media = window.matchMedia(SMALL_SCREEN)
    const update = () => setIsSmall(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / APP_WIDTH))
    observer.observe(screenRef.current)
    return () => observer.disconnect()
  }, [])

  function reset() {
    const app = frameRef.current?.contentWindow
    if (!app) return
    app.CmuFenceDemo?.reset()
    app.location.replace(APP)
  }

  const picture = `${DEMO}preview.webp`
  return (
    <div className="preview">
      <div className="preview-bar">
        <span>{isSmall ? 'CMU Fence' : 'Demo: other painters are simulated.'}</span>
        {!isSmall && <button type="button" className="button" onClick={reset}>Reset demo</button>}
        <a className="button button-primary preview-open" href={`${DEMO}index.html`}>Open full demo</a>
      </div>
      {/* The picture also shows while the live version loads */}
      <div
        className="preview-screen"
        data-runs={isSmall ? undefined : 'cmu-fence'}
        ref={screenRef}
        style={{ aspectRatio: `${APP_WIDTH} / ${APP_HEIGHT}`, background: `#0f1724 url(${picture}) center / cover` }}
      >
        {isSmall ? (
          <img src={picture} alt="CMU Fence: a shared pixel board with a painted fence, a cat and a sun" width="100%" />
        ) : near && (
          <iframe
            ref={frameRef}
            title="CMU Fence demo"
            style={{ width: APP_WIDTH, height: APP_HEIGHT, transform: `scale(${scale})`, visibility: hidden ? 'hidden' : 'visible' }}
          />
        )}
      </div>
    </div>
  )
}
