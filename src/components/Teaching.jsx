import { teaching } from '../data/content.js'

// One university, the role there, its courses, then a description.
// It looks like a Research entry, but with a list of courses instead of a date on the right.
export default function Teaching() {
  return (
    <section id="teaching" className="section">
      <h2 className="section-title">Teaching</h2>
      <ul className="entries">
        {teaching.map(({ org, role, courses, description }) => (
          <li key={org + role} className="entry">
            <h3 className="entry-title">{org}</h3>
            <p className="entry-org">{role}</p>
            <ul className="courses">
              {courses.map(({ number, name, semester }) => (
                <li key={number + name + semester}>
                  {number && `${number}: `}{name}
                  {semester && <span className="course-semester"> ({semester})</span>}
                </li>
              ))}
            </ul>
            <p className="entry-description">{description}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
