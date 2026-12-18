import { honors } from '../data/content.js'
import Entry from './Entry.jsx'

// The same rows as Research and Teaching: title and year, then the organisation and description
export default function Honors() {
  return (
    <section id="honors" className="section">
      <h2 className="section-title">Honors</h2>
      <ul className="entries">
        {honors.map((honor) => (
          <Entry key={honor.title} role={honor.title} org={honor.org} dates={honor.year} description={honor.description} />
        ))}
      </ul>
    </section>
  )
}
