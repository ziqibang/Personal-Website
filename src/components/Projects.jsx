import { projects } from '../data/content.js'
import ProjectCard from '../components/ProjectCard.jsx'

export default function Projects({ paused }) {
  return (
    <section id="projects" className="section">
      <h2 className="section-title">Projects</h2>
      <div className="project-grid">
        {projects.map((project) => (
          <ProjectCard key = {project.title} title = {project.title}
          description = {project.description} tags={project.tags} url={project.url} demo={project.demo} paused={paused} />
        ))}
      </div>
    </section>
  )
}
