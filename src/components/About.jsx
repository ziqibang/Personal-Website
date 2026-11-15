import { profile } from '../data/content.js'

export default function About() {
  return (
    <section id="about" className="section">
      <h2 className="section-title">About</h2>
      <p className="lead">{profile.tagline}</p>
      {profile.about.map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}

      <h3 className="subheading">Interests</h3>
      <ul className="plain-list">
        {profile.interests.map((interest) => (
          <li key={interest}>{interest}</li>
        ))}
      </ul>

      <h3 className="subheading">Skills</h3>
      <p>{profile.skills.join(', ')}</p>
    </section>
  )
}
