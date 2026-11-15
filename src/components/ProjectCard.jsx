export default function ProjectCard({ title, description, tags, url }) {
  return (
    <div className="card">
      <h3>
        {/* Only a link if the project has a url */}
        {url ? <a href={url} target="_blank" rel="noreferrer">{title}</a> : title}
      </h3>
      <p>{description}</p>
      <ul className="tags">
        {tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
    </div>
  )
}
