import { teaching } from '../data/content.js'
import Entry from './Entry.jsx'

export default function Teaching() {
  return (
    <section id="teaching" className="section">
      <h2 className="section-title">Teaching</h2>
      <ul className="entries">
        {teaching.map((item) => (
          <Entry key={item.role + item.org} {...item} />
        ))}
      </ul>
    </section>
  )
}
