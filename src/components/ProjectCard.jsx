import CmuFencePreview from './CmuFencePreview.jsx'
import Highlighted from './Highlighted.jsx'
import OurHousePreview from './OurHousePreview.jsx'

export default function ProjectCard({ title, description, tags, url, demo, paused }) {
  return (
    <div className="card">
      <h3>
        {/* Only a link if the project has a url */}
        {url ? <a href={url} target="_blank" rel="noreferrer">{title}</a> : title}
      </h3>
      <p><Highlighted text={description} /></p>
      <ul className="tags">
        {tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      {demo === 'ourhouse' && <OurHousePreview paused={paused} />}
      {demo === 'cmu-fence' && <CmuFencePreview paused={paused} />}
    </div>
  )
}
