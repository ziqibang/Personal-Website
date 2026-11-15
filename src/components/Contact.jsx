import { profile } from '../data/content.js'

export default function Contact() {
  return (
    <section id="contact" className="section container">
      <h2 className="section-title">Contact</h2>
      <p>Have a question or want to work together? My inbox is open.</p>
      <a href={`mailto:${profile.email}`} className="button">Say hello</a>
      <div className="social-links">
        {profile.links.map((link) => (
          <a key={link.label} href={link.url} target="_blank" rel="noreferrer">
            {link.label}
          </a>
        ))}
      </div>
    </section>
  )
}
