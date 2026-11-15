// One position (research job, TA role, ...) shown as:
//   Role                                   Dates
//   Organization · detail
//   Description
export default function Entry({ role, org, detail, dates, description }) {
  return (
    <div className="entry">
      <div className="entry-head">
        <h3>{role}</h3>
        <span className="entry-dates">{dates}</span>
      </div>
      <p className="entry-org">
        {org}
        {detail && <> · {detail}</>}
      </p>
      <p>{description}</p>
    </div>
  )
}
