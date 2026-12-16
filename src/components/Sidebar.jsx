import { profile } from '../data/content.js'
import { useGrid } from '../layout/grid.js'
import Shape from '../layout/Shape.jsx'
import FileTab from './FileTab.jsx'
import Portrait from './Portrait.jsx'

// The ID card, in grid units. `paper` is the sheet behind it, `card` is the card,
// and `name` is the block that the end of the name runs onto.
const wide = {
  paper: [[0, 0, 9, 2], [-1, 1, 1, 1], [-2, 2, 1, 2], [-1, 5, 1, 8], [-2, 13, 1, 1], [0, 20, 2, 1], [2, 21, 2, 1], [8, 20, 1, 1]],
  card: [[0, 2, 11, 10], [0, 12, 12, 8], [-1, 16, 1, 2]],
  name: [[10, 5, 5, 6]],
}
const mid = {
  paper: [[0, 0, 9, 2], [-1, 1, 1, 1], [-1, 5, 1, 8], [13, 12, 2, 1], [12, 14, 2, 2], [14, 16, 1, 1], [2, 20, 3, 1]],
  card: [[0, 2, 11, 10], [0, 12, 12, 8], [12, 18, 2, 1]],
  name: [[10, 5, 5, 6]],
}
const phone = (cols) => ({
  paper: [[0, 0, 17, 3], [cols - 2, 1, 2, 2], [2, 27, 4, 1], [cols - 7, 27, 3, 1]],
  card: [[0, 3, 14, 11], [0, 14, cols, 13]],
  name: [[11, 7, 7, 6]],
})

export default function Sidebar() {
  const { layout, cols } = useGrid()
  const shapes = layout === 'wide' ? wide : layout === 'mid' ? mid : phone(cols)

  return (
    <aside className="profile">
      <Shape rects={shapes.paper} color="var(--sheet)" />
      <Shape rects={shapes.card} color="var(--accent)" />

      <div className="profile-tab">
        <FileTab>
          <a href={profile.school_url} target="_blank" rel="noreferrer">{profile.school}</a>
        </FileTab>
      </div>

      <Shape rects={shapes.name} color="var(--sheet)" />
      {/* The copy in data-text is the part on the second block, in the inverted colours */}
      <h1 className="profile-name" data-text={profile.name}>{profile.name}</h1>

      <div className="profile-id">
        <Portrait photo={profile.photo} name={profile.name} />
        <p className="profile-role">
          {profile.role}
          <br />
          {profile.role_additional}
          <br />
          {profile.minor}
        </p>
      </div>

      <ul className="profile-details">
        <li><span className="profile-label">Location</span>{profile.location}</li>
        <li>
          <span className="profile-label">Email</span>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
        </li>
        {profile.links.map((link) => (
          <li key={link.label}>
            <a href={link.url} target="_blank" rel="noreferrer">{link.label}</a>
          </li>
        ))}
      </ul>
    </aside>
  )
}
