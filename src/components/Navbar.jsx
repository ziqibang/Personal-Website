import { profile } from '../data/content.js'

const sections = ['about', 'projects', 'contact']

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#top" className="logo">{profile.name}</a>
        <nav>
          {sections.map((id) => (
            <a key={id} href={`#${id}`}>
              {id[0].toUpperCase() + id.slice(1)}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}
