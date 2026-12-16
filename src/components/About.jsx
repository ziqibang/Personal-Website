import { profile } from '../data/content.js'
import { useGrid, useRows } from '../layout/grid.js'
import Shape from '../layout/Shape.jsx'

// The sheet, in grid units. `rows` is its height and `lists` is where Interests starts.
// On wide screens it wraps around the end of the name, like a lock around a key.
function wide(rows) {
  return {
    rects: [
      [0, 1, 18, 3], [4, 4, 14, 8], [0, 12, 18, rows - 13],
      [13, 0, 1, 1], [15, 0, 2, 1],                             // top
      [18, 5, 1, 2], [19, 7, 1, 1], [18, 14, 2, 1],             // right
      [2, rows - 1, 4, 1], [9, rows - 1, 1, 1], [12, rows - 1, 2, 1], [16, rows - 1, 2, 1],
    ],
    windows: [[13, 13, 4, 4]],
  }
}
function stacked(rows, lists, cols, size) {
  return {
    rects: [
      [0, 2, cols, rows - 4],
      [0, 1, 5, 1], [cols - 6, 1, 2, 1], [cols - 2, 1, 2, 1], [cols - 4, 0, 2, 1],
      [2, rows - 2, 5, 1], [cols - 5, rows - 2, 3, 1], [7, rows - 1, 2, 1],
    ],
    windows: [[cols - size - 2, lists, size, size]],
  }
}

export default function About() {
  const { layout, cols } = useGrid()
  const [textRef, textRows] = useRows()
  const [listsRef, listRows] = useRows()
  const isWide = layout === 'wide'

  // Where the lists start, and the full height including the stepped rows
  const lists = isWide ? Math.max(13, 5 + textRows + 1) : 6 + textRows + 1
  const rows = lists + listRows + (isWide ? 2 : 4)
  const shape = isWide ? wide(rows) : stacked(rows, lists, cols, layout === 'mid' ? 4 : 3)

  return (
    <section id="about" className="sheet about" style={{ '--rows': rows, '--lists': lists }}>
      <Shape {...shape} color="var(--sheet)" />
      <h2 className="poster poster-about" data-text="About">About</h2>

      <div className="about-text" ref={textRef}>
        <p>{profile.tagline}</p>
        {profile.about.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>

      <div className="about-lists" ref={listsRef}>
        <h3 className="subheading">Interests</h3>
        <ul className="plain-list">
          {profile.interests.map((interest) => (
            <li key={interest}>{interest}</li>
          ))}
        </ul>
        <h3 className="subheading">Skills</h3>
        <p>{profile.skills.join(', ')}</p>
      </div>
    </section>
  )
}
