import { honors } from '../data/content.js'

export default function Honors() {
  return (
    <section id="honors" className="section">
      <h2 className="section-title">Honors</h2>
      <ul className="honors-list">
        {honors.map((honor) => (
          <li key={honor.title}>
            <span>{honor.title}</span>
            <span className="entry-dates">{honor.year}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
