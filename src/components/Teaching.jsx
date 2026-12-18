import { teaching } from '../data/content.js'
import FileTab from './FileTab.jsx'

// One university, the role there and a description, then the courses under a tab
// at full width, each with its semester on the right like the dates in other sections.
export default function Teaching() {
  return (
    <section id="teaching" className="section">
      <h2 className="section-title">Teaching</h2>
      <ul className="entries">
        {teaching.map(({ org, role, courses, description }) => (
          <li key={org + role} className="entry">
            <h3 className="entry-title">{org}</h3>
            <p className="entry-org">{role}</p>
            <p className="entry-description">{description}</p>
            <div className="about-details">
              <div>
                <FileTab><h4>Courses</h4></FileTab>
                <ul className="about-interests">
                  {courses.map(({ number, name, semester }) => (
                    <li key={number + name + semester}>
                      {/* A name that wraps lines up under itself, not under the number */}
                      <div className="course">
                        {number && <span className="course-number">{number}</span>}
                        <span className="course-name">{name}</span>
                        {semester && <span className="entry-dates course-semester">{semester}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
