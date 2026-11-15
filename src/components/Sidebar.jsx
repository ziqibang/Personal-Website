import { profile } from '../data/content.js'

// Small inline icons (SVG), so we don't need an icon library
const icons = {
  pin: <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />,
  mail: <path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />,
  link: <path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.4-3.4a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0zM8.5 19a4.5 4.5 0 0 1-3.2-7.7l2.1-2.1a1 1 0 0 1 1.4 1.4l-2.1 2.1a2.5 2.5 0 0 0 3.5 3.5l2.1-2.1a1 1 0 1 1 1.4 1.4l-2.1 2.1A4.5 4.5 0 0 1 8.5 19zm7.5-4.8a1 1 0 0 1-.7-1.7l2.1-2.1a2.5 2.5 0 0 0-3.5-3.5L11.8 9a1 1 0 0 1-1.4-1.4l2.1-2.1a4.5 4.5 0 0 1 6.4 6.4l-2.1 2.1a1 1 0 0 1-.8.2z" />,
}

function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {icons[name]}
    </svg>
  )
}

export default function Sidebar() {
  // Initials shown in the photo spot until you add a photo
  const initials = profile.name
    .split(' ')
    .map((word) => word[0])
    .join('')

  return (
    <aside className="sidebar">
      {profile.photo ? (
        <img className="avatar" src={profile.photo} alt={profile.name} />
      ) : (
        <div className="avatar avatar-placeholder">{initials}</div>
      )}

      <h1 className="sidebar-name">{profile.name}</h1>
      <p className="sidebar-role">
        {profile.role}
        <br />
        {profile.role_additional}
        <br />
        {profile.minor}
        <br />
        <a href={profile.school_url} target="_blank" rel="noreferrer">{profile.school}</a>
      </p>

      <ul className="sidebar-details">
        <li><Icon name="pin" />{profile.location}</li>
        <li>
          <Icon name="mail" />
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
        </li>
        {profile.links.map((link) => (
          <li key={link.label}>
            <Icon name="link" />
            <a href={link.url} target="_blank" rel="noreferrer">{link.label}</a>
          </li>
        ))}
      </ul>
    </aside>
  )
}
