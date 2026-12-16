import { research } from '../data/content.js'
import { useGrid, useRows } from '../layout/grid.js'
import Shape from '../layout/Shape.jsx'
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

// The sheet, in grid units. `rows` is its height.
// On wide screens the title runs up the left side, half on its block and half on the sheet.
function wide(rows) {
  return {
    rects: [
      [3, 0, 3, 2], [3, 2, 23, rows - 3], [-1, 17, 4, 4],
      [6, 1, 2, 1], [14, 1, 2, 1], [18, 1, 1, 1], [22, 1, 2, 1],     // top
      [26, 4, 1, 1], [27, 5, 1, 2], [26, 11, 2, 1], [26, 16, 1, 2],  // right
      [-2, 16, 1, 1], [5, rows - 1, 3, 1], [12, rows - 1, 1, 1], [17, rows - 1, 4, 1], [24, rows - 1, 1, 1],
    ],
    windows: [[0, 18, 2, 2]],
  }
}
function stacked(rows, cols) {
  return {
    rects: [
      [0, 2, cols, rows - 4],
      [cols - 2, 1, 2, 1], [cols - 3, 0, 1, 1],
      [0, rows - 2, 3, 1], [5, rows - 2, 2, 1], [3, rows - 1, 2, 1], [cols - 6, rows - 2, 4, 1], [cols - 2, rows - 1, 2, 1],
    ],
  }
}

export default function Research() {
  const { layout, cols } = useGrid()
  const [listRef, listRows] = useRows()
  const isWide = layout === 'wide'
  // Space above the list, the list itself, then a margin and the stepped rows
  const rows = isWide ? 3 + listRows + 2 : 5 + listRows + 4

  return (
    <section id="research" className="sheet research" style={{ '--rows': rows }}>
      <Shape {...(isWide ? wide(rows) : stacked(rows, cols))} color="var(--sheet)" />
      <h2 className="poster poster-research" data-text="Research">Research</h2>

      <div className="research-years" ref={listRef}>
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
      </div>
    </section>
  )
}
