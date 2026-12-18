import { profile } from '../data/content.js'
import FileTab from './FileTab.jsx'
import Highlighted from './Highlighted.jsx'

export default function About() {
  return (
    <section id="about" className="section">
      <h2 className="section-title">About</h2>
      <p>{profile.tagline}</p>
      {profile.about.map((paragraph, i) => (
        <p key={i}><Highlighted text={paragraph} /></p>
      ))}

      {/* Two columns on desktop, one on phones, in this reading order */}
      <div className="about-details">
        <div>
          <FileTab><h3>Interests</h3></FileTab>
          <ol className="about-interests">
            {profile.interests.map((interest) => (
              <li key={interest}><span>{interest}</span></li>
            ))}
          </ol>
        </div>
        <div>
          <FileTab><h3>Languages</h3></FileTab>
          <p>{profile.languages.join(', ')}</p>
          <div className="about-tools">
            <FileTab><h3>Tools</h3></FileTab>
            <p>{profile.tools.join(', ')}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
