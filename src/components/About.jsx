import { profile } from '../data/content.js'

export default function About() {
  return (
    <section id="about" className="section container">
      <h2 className="section-title">About</h2>
      {profile.about.map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}
      <ul className="tags">
        {profile.skills.map((skill) => (
          <li key={skill}>{skill}</li>
        ))}
      </ul>
    </section>
  )
}
