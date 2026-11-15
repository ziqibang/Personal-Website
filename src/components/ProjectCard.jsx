export default function ProjectCard({ title, description, tags, url }) {
  return (
    <a href={url} className="card" target="_blank" rel="noreferrer">
      <h3>{title}</h3>
      <p>{description}</p>
      <ul className="tags">
        {tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
    </a>
  )
}
