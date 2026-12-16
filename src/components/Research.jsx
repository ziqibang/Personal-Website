import { research } from '../data/content.js'
import FileTab from './FileTab.jsx'
import Sheet from './Sheet.jsx'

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

function ResearchRow({ role, org, detail, dates, description, url }) {
  return (
    <li className="research-row">
      <h4>
        {/* Only a link if the entry has a url */}
        {url
          ? <a className="research-mark" href={url} target="_blank" rel="noreferrer">{role}</a>
          : <span className="research-mark">{role}</span>}
      </h4>
      <span className="research-dates">{dates}</span>
      <p className="research-org">
        {org}
        {detail && <> · {detail}</>}
      </p>
      <p className="research-description">{description}</p>
    </li>
  )
}

export default function Research() {
  return (
    <Sheet id="research" title="Research" corner="bottom">
      {groupByYear(research).map(([year, items]) => (
        <div key={year} className="research-year">
          <FileTab>
            <h3>{year}</h3>
            <span>{items.length} {items.length === 1 ? 'position' : 'positions'}</span>
          </FileTab>
          <ul className="research-list">
            {items.map((item) => (
              <ResearchRow key={item.role + item.org} {...item} />
            ))}
          </ul>
        </div>
      ))}
    </Sheet>
  )
}
