import { research } from '../data/content.js'
import Entry from './Entry.jsx'

// Newest first, in the order used in content.js
export default function Research() {
  return (
    <section id="research" className="section">
      <h2 className="section-title">Research</h2>
      <ul className="entries">
        {research.map((item) => (
          <Entry key={item.role + item.org} {...item} />
        ))}
      </ul>
    </section>
  )
}
