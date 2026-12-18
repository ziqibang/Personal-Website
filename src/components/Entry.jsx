// One position (research job, TA role, ...) shown as:
//   Role                                   Dates
//   Organization · detail
//   Description
// `heading` is the heading level that fits where the list is.
export default function Entry({ heading: Heading = 'h3', role, org, detail, dates, description, url }) {
  return (
    <li className="entry">
      <Heading className="entry-title">
        {/* Only a link if the entry has a url */}
        {url ? <a href={url} target="_blank" rel="noreferrer">{role}</a> : <span>{role}</span>}
      </Heading>
      <span className="entry-dates">{dates}</span>
      <p className="entry-org">
        {org}
        {detail && <> · {detail}</>}
      </p>
      {description && <p className="entry-description">{description}</p>}
    </li>
  )
}
