import { research } from '../data/content.js'
import Entry from './Entry.jsx'

export default function Research() {
  return (
    <section id="research" className="section">
      <h2 className="section-title">Research</h2>
      {research.map((item) => (
        <Entry key={item.role + item.org} {...item} />
      ))}
    </section>
  )
}
