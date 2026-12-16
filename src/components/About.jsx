import { profile } from '../data/content.js'
import Sheet from './Sheet.jsx'

export default function About() {
  return (
    <Sheet id="about" title="About" corner="top">
      <p>{profile.tagline}</p>
      {profile.about.map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}

      <div className="about-lists">
        <div>
          <h3>Interests</h3>
          <ul>
            {profile.interests.map((interest) => (
              <li key={interest}>{interest}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Skills</h3>
          <p>{profile.skills.join(', ')}</p>
        </div>
      </div>
    </Sheet>
  )
}
