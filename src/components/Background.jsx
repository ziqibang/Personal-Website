import { useEffect, useRef, useState } from 'react'
import { LOOP_SECONDS, startPattern } from '../background/pattern.js'

// The same self-hosted p5 that the sketches use, so it only downloads once
const P5_URL = `${import.meta.env.BASE_URL}sketches/lib/p5-2.3.2.min.js`

// For comparing speeds while developing: /?loop=5, /?loop=10, /?loop=20.
// The built site always uses LOOP_SECONDS.
const tryout = import.meta.env.DEV ? Number(new URLSearchParams(window.location.search).get('loop')) : 0
const loopSeconds = tryout > 0 ? tryout : LOOP_SECONDS

// Waits for the page itself to finish loading, then fetches p5 (once)
let p5Loading
function loadP5() {
  p5Loading ??= new Promise((resolve, reject) => {
    function addScript() {
      const script = document.createElement('script')
      script.src = P5_URL
      script.onload = () => resolve(window.p5)
      script.onerror = () => reject(new Error(`Could not load ${P5_URL}`))
      document.head.append(script)
    }
    if (document.readyState === 'complete') addScript()
    else window.addEventListener('load', addScript, { once: true })
  })
  return p5Loading
}

export default function Background({ playing }) {
  const containerRef = useRef(null)
  const [pattern, setPattern] = useState(null)

  useEffect(() => {
    let started = null
    let cancelled = false
    loadP5().then((p5) => {
      if (cancelled) return
      started = startPattern(p5, containerRef.current, loopSeconds)
      setPattern(started)
    }).catch((error) => console.warn(error.message))   // the page works without it
    return () => {
      cancelled = true
      started?.remove()
      setPattern(null)
    }
  }, [])

  // Run only while wanted and while the tab is visible
  useEffect(() => {
    if (!pattern) return
    const update = () => (playing && !document.hidden ? pattern.play() : pattern.stop())
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [pattern, playing])

  return <div className="background" ref={containerRef} aria-hidden="true" />
}
