import { sketches } from '../data/content.js'
import Sketch from './Sketch.jsx'

export default function Sketches() {
  return (
    <section id="sketches" className="section">
      <h2 className="section-title">Sketches</h2>
      <p>Creative coding in p5.js.</p>
      <div className="sketch-grid">
        {sketches.filter((sketch) => sketch.hosted).map((sketch) => (
          <Sketch key={sketch.id} {...sketch} />
        ))}
      </div>
    </section>
  )
}
