import { profile } from '../data/content.js'

export default function About() {
  return (
    <section id="about" className="section">
      <h2 className="section-title">About</h2>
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
    </section>
  )
}
