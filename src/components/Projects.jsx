import { projects } from '../data/content.js'

export default function Projects() {
  return (
    <section id="projects" className="section container">
      <h2 className="section-title">Projects</h2>
      <div className="project-grid">
        {projects.map((project) => (
          <a key={project.title} href={project.url} className="card" target="_blank" rel="noreferrer">
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            <ul className="tags">
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </a>
        ))}
      </div>
    </section>
  )
}
