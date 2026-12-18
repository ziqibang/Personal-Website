import { useEffect, useState } from 'react'
import Background from './components/Background.jsx'
import Navbar from './components/Navbar.jsx'
import NameBlock from './components/NameBlock.jsx'
import Sidebar from './components/Sidebar.jsx'
import About from './components/About.jsx'
import Research from './components/Research.jsx'
import Teaching from './components/Teaching.jsx'
import Projects from './components/Projects.jsx'
import Sketches from './components/Sketches.jsx'
import Honors from './components/Honors.jsx'
import Footer from './components/Footer.jsx'
import StarCursor from './components/StarCursor.jsx'
import useMediaQuery from './background/useMediaQuery.js'
import useRunning from './useRunning.js'

// Remembers the visitor's choice. Storage can be blocked, and then it just isn't remembered.
const PAUSED_KEY = 'background-paused'
function readPaused() {
  try { return localStorage.getItem(PAUSED_KEY) === 'true' } catch { return false }
}
function savePaused(paused) {
  try { localStorage.setItem(PAUSED_KEY, paused) } catch { /* not remembered */ }
}

// On a device too slow for the background, it stays 'frozen' for the rest of the visit (until the
// tab closes), or is 'kept' running if the visitor turned it back on
const SLOW_KEY = 'background-slow'
function readSlow() {
  try { return sessionStorage.getItem(SLOW_KEY) } catch { return null }
}

export default function App() {
  // The id of the camera sketch that is running, if any. Everything else on the page pauses for it.
  const [cameraSketch, setCameraSketch] = useState(null)

  // While the film plays, the background, sketches and demos pause. Starting it also turns off the camera,
  // and starting a camera sketch pauses the film (see Film.jsx).
  const [filmPlaying, setFilmPlaying] = useState(false)
  useEffect(() => {
    const start = () => { setFilmPlaying(true); setCameraSketch(null) }
    const stop = () => setFilmPlaying(false)
    window.addEventListener('film-start', start)
    window.addEventListener('film-stop', stop)
    return () => {
      window.removeEventListener('film-start', start)
      window.removeEventListener('film-stop', stop)
    }
  }, [])

  // The background: the visitor's own pause button
  const [paused, setPaused] = useState(readPaused)
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')

  const [slow, setSlow] = useState(readSlow)
  function rememberSlow(value) {
    setSlow(value)
    try { sessionStorage.setItem(SLOW_KEY, value) } catch { /* lasts until the page is closed */ }
  }

  const stopped = paused || slow === 'frozen'
  function toggleBackground() {
    setPaused(!stopped)
    savePaused(!stopped)
    if (slow === 'frozen') rememberSlow('kept')
  }

  // One heavy thing at a time: a camera sketch, else the film, else one demo or sketch, else the
  // background, which rests while any part of a demo, sketch or the film is on screen
  const { chosen, anyOnScreen, use } = useRunning()
  const running = cameraSketch !== null ? String(cameraSketch) : filmPlaying ? null : chosen
  const resting = anyOnScreen || cameraSketch !== null || filmPlaying

  return (
    <>
      <Background
        playing={!stopped && !reducedMotion && !resting}
        onTooSlow={slow === null ? () => rememberSlow('frozen') : undefined}
      />
      {/* With reduced motion the background is always still, so there is nothing to pause */}
      <Navbar background={reducedMotion ? null : { paused: stopped, onToggle: toggleBackground }} />
      <NameBlock />
      <div className="layout">
        <Sidebar />
        <main>
          <About />
          <Research />
          <Teaching />
          <Projects running={running} hidden={cameraSketch !== null || filmPlaying} onUse={use} />
          <Sketches running={running} onUse={use} cameraSketch={cameraSketch} setCameraSketch={setCameraSketch} />
          <Honors />
        </main>
      </div>
      <Footer />
      <StarCursor />
    </>
  )
}
