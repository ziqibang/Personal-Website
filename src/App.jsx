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
import { onPageMove, visiblePart } from './visibility.js'

// Remembers the visitor's choice. Storage can be blocked, and then it just isn't remembered.
const PAUSED_KEY = 'background-paused'
function readPaused() {
  try { return localStorage.getItem(PAUSED_KEY) === 'true' } catch { return false }
}
function savePaused(paused) {
  try { localStorage.setItem(PAUSED_KEY, paused) } catch { /* not remembered */ }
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

  function togglePaused() {
    setPaused(!paused)
    savePaused(!paused)
  }

  // It also rests while a sketch or project demo is mostly on screen, then carries on
  const [demoOnScreen, setDemoOnScreen] = useState(false)
  useEffect(() => onPageMove(() => {
    const demos = [...document.querySelectorAll('.sketch-screen, .preview-screen')]
    setDemoOnScreen(demos.some((demo) => visiblePart(demo) > 0.5))
  }), [])
  const resting = demoOnScreen || cameraSketch !== null

  return (
    <>
      <Background playing={!paused && !reducedMotion && !resting && !filmPlaying} />
      {/* With reduced motion the background is always still, so there is nothing to pause */}
      <Navbar background={reducedMotion ? null : { paused, onToggle: togglePaused }} />
      <NameBlock />
      <div className="layout">
        <Sidebar />
        <main>
          <About />
          <Research />
          <Teaching />
          <Projects paused={cameraSketch !== null || filmPlaying} />
          <Sketches filmPlaying={filmPlaying} cameraSketch={cameraSketch} setCameraSketch={setCameraSketch} />
          <Honors />
        </main>
      </div>
      <Footer />
      <StarCursor />
    </>
  )
}
