import { profile } from '../data/content.js'

export default function Hero() {
  return (
    <section id="top" className="hero container">
      <p className="eyebrow">Hi, I'm</p>
      <h1>{profile.name}</h1>
      <h2>{profile.role}</h2>
      <ul className="hero-meta">
        <li>{profile.role_additional}</li>
        <li>{profile.location}</li>
      </ul>
      <p className="tagline">{profile.tagline}</p>
      <div className="hero-actions">
        <a href="#projects" className="button">See my work</a>
        <a href="#contact" className="button button-outline">Get in touch</a>
      </div>
    </section>
  )
}
