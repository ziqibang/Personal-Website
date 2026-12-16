import { useEffect, useRef, useState } from 'react'
import { sketches } from '../data/content.js'
import Sketch from './Sketch.jsx'

// Only one sketch runs at a time: a camera sketch if one is on, otherwise the most visible one.
// Pressing a paused sketch runs that one instead, for as long as at least half of it is visible.
export default function Sketches({ cameraSketch, setCameraSketch }) {
  const gridRef = useRef(null)
  const pressed = useRef(null)
  const chooseRef = useRef(null)
  const [mostVisible, setMostVisible] = useState(null)

  useEffect(() => {
    const grid = gridRef.current
    let frame = 0

    function choose() {
      frame = 0
      const inView = sketches.filter((sketch) => !sketch.camera).map(({ id }) => {
        const { top, bottom, height } = grid.querySelector(`[data-sketch="${id}"]`).getBoundingClientRect()
        const visible = (Math.min(bottom, window.innerHeight) - Math.max(top, 0)) / height
        return { id, visible: Math.round(visible * 100), fromMiddle: Math.abs((top + bottom) / 2 - window.innerHeight / 2) }
      }).filter((sketch) => sketch.visible > 0)
      // When two are equally visible, the one nearer the middle of the screen runs
      inView.sort((a, b) => b.visible - a.visible || a.fromMiddle - b.fromMiddle)

      const pick = inView.find((sketch) => sketch.id === pressed.current && sketch.visible >= 50)
      if (!pick) pressed.current = null
      setMostVisible((pick ?? inView[0])?.id ?? null)
    }
    chooseRef.current = choose

    const update = () => { frame ||= requestAnimationFrame(choose) }
    const observer = new ResizeObserver(update)
    observer.observe(document.body)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  function press(id) {
    pressed.current = id
    chooseRef.current()
  }

  const running = cameraSketch ?? mostVisible
  return (
    <section id="sketches" className="section">
      <h2 className="section-title">Sketches</h2>
      <p>Creative coding in p5.js.</p>
      <div className="sketch-grid" ref={gridRef}>
        {sketches.map((sketch) => (
          <Sketch
            key={sketch.id}
            {...sketch}
            paused={running !== sketch.id}
            started={cameraSketch === sketch.id}
            onStart={() => setCameraSketch(sketch.id)}
            onStop={() => setCameraSketch((current) => (current === sketch.id ? null : current))}
            onPress={() => press(sketch.id)}
          />
        ))}
      </div>
    </section>
  )
}
