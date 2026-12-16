import { sketches } from '../data/content.js'
import Film from './Film.jsx'
import Sketch from './Sketch.jsx'

// `running` is the id of the one demo or sketch that may run (see useRunning.js and App.jsx).
// Pressing a paused sketch runs that one instead.
export default function Sketches({ running, onUse, cameraSketch, setCameraSketch }) {
  function press(id) {
    setCameraSketch(null) // turns the camera off, if a camera sketch was running
    onUse(id)
  }

  return (
    <section id="creative-work" className="section">
      <h2 className="section-title">Creative work</h2>
      <Film paused={cameraSketch !== null} />
      <p>Creative coding in p5.js.</p>
      <div className="sketch-list">
        {sketches.map((sketch) => (
          <Sketch
            key={sketch.id}
            {...sketch}
            paused={running !== String(sketch.id)}
            waiting={running !== null && running !== String(sketch.id)}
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
