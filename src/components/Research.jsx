import { research } from '../data/content.js'
import Entry from './Entry.jsx'
import FileTab from './FileTab.jsx'

// Groups entries by the year they started, newest year first.
// Within a year they stay in the order used in content.js.
function groupByYear(items) {
  const years = new Map()
  for (const item of items) {
    const year = item.dates.match(/\d{4}/)[0]
    if (!years.has(year)) years.set(year, [])
    years.get(year).push(item)
  }
  return [...years].sort(([a], [b]) => b - a)
}

export default function Research() {
  return (
    <section id="research" className="section">
      <h2 className="section-title">Research</h2>
      {groupByYear(research).map(([year, items]) => (
        <div key={year} className="research-year">
          <FileTab>
            <h3>{year}</h3>
            <span>{items.length} {items.length === 1 ? 'position' : 'positions'}</span>
          </FileTab>
          <ul className="entries">
            {items.map((item) => (
              <Entry heading="h4" key={item.role + item.org} {...item} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
