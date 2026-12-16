import { profile } from '../data/content.js'
import FileTab from './FileTab.jsx'
import Portrait from './Portrait.jsx'

export default function Sidebar() {
  return (
    <aside className="profile">
      <FileTab>
        <a href={profile.school_url} target="_blank" rel="noreferrer">{profile.school}</a>
      </FileTab>

      <div className="profile-card">
        <Portrait photo={profile.photo} name={profile.name} />
        <p className="profile-role">
          {profile.role}
          <br />
          {profile.role_additional}
          <br />
          {profile.minor}
        </p>

        <ul className="profile-details">
          <li><span className="profile-label">Location</span>{profile.location}</li>
          <li>
            <span className="profile-label">Email</span>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
          </li>
          <li className="profile-links">
            {profile.links.map((link) => (
              <a key={link.label} href={link.url} target="_blank" rel="noreferrer">{link.label}</a>
            ))}
          </li>
        </ul>
      </div>
    </aside>
  )
}
