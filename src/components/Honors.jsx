import { honors } from '../data/content.js'

export default function Honors() {
  return (
    <section id="honors" className="section">
      <h2 className="section-title">Honors</h2>
      <ul className="entries">
        {honors.map((honor) => (
          <li key={honor.title} className="entry">
            <span className="honors-title">{honor.title}</span>
            <span className="entry-dates">{honor.year}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
