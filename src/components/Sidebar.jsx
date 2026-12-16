import { profile } from '../data/content.js'

export default function Sidebar() {
  // Initials shown in the photo spot until you add a photo
  const initials = profile.name
    .split(' ')
    .map((word) => word[0])
    .join('')

  return (
    <aside className="profile">
      {profile.photo ? (
        <img className="profile-photo" src={profile.photo} alt={profile.name} />
      ) : (
        <div className="profile-photo profile-initials" aria-hidden="true">{initials}</div>
      )}

      <h1 className="profile-name">{profile.name}</h1>
      <p className="profile-role">
        {profile.role}
        <br />
        {profile.role_additional}
        <br />
        {profile.minor}
        <br />
        <a href={profile.school_url} target="_blank" rel="noreferrer">{profile.school}</a>
      </p>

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
