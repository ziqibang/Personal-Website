import { useEffect, useRef, useState } from 'react'
import { sketches } from '../data/content.js'
import Film from './Film.jsx'
import Sketch from './Sketch.jsx'
import { onPageMove, visiblePart } from '../visibility.js'

// Only one sketch runs at a time: a camera sketch if one is on, otherwise the most visible one.
// Pressing a paused sketch runs that one instead, until it is mostly scrolled away.
export default function Sketches({ filmPlaying, cameraSketch, setCameraSketch }) {
  const gridRef = useRef(null)
  const pressed = useRef(null) // { id, least }: it keeps running while at least this much of it is visible
  const [mostVisible, setMostVisible] = useState(null)

  const screenOf = (id) => gridRef.current.querySelector(`[data-sketch="${id}"]`)
  const percentVisible = (id) => Math.round(visiblePart(screenOf(id)) * 100)

  function choose() {
    const inView = sketches.filter((sketch) => !sketch.camera).map(({ id }) => {
      const { top, bottom } = screenOf(id).getBoundingClientRect()
      return { id, visible: percentVisible(id), fromMiddle: Math.abs((top + bottom) / 2 - window.innerHeight / 2) }
    }).filter((sketch) => sketch.visible > 0)
    // When two are equally visible, the one nearer the middle of the screen runs
    inView.sort((a, b) => b.visible - a.visible || a.fromMiddle - b.fromMiddle)

    const pick = inView.find((sketch) => sketch.id === pressed.current?.id && sketch.visible >= pressed.current.least)
    if (!pick) pressed.current = null
    setMostVisible((pick ?? inView[0])?.id ?? null)
  }
  useEffect(() => onPageMove(choose), [])

  function press(id) {
    pressed.current = { id, least: Math.min(50, percentVisible(id)) }
    setCameraSketch(null) // turns the camera off, if a camera sketch was running
    choose()
  }

  const running = cameraSketch ?? (filmPlaying ? null : mostVisible)
  return (
    <section id="creative-work" className="section">
      <h2 className="section-title">Creative work</h2>
      <p>Creative coding in p5.js.</p>
      <div className="sketch-list" ref={gridRef}>
        {sketches.map((sketch) => (
          <Sketch
            key={sketch.id}
            {...sketch}
            paused={running !== sketch.id}
            waiting={running !== null && running !== sketch.id}
            started={cameraSketch === sketch.id}
            onStart={() => setCameraSketch(sketch.id)}
            onStop={() => setCameraSketch((current) => (current === sketch.id ? null : current))}
            onPress={() => press(sketch.id)}
          />
        ))}
      </div>
      <Film paused={cameraSketch !== null} />
    </section>
  )
}
