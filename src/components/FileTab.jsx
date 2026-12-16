// The tab shape shared by the research dividers (and later the project files).
// The sloped ends never stretch; only the middle grows with its text.
function End({ side }) {
  return (
    <svg className={`file-tab-end file-tab-end-${side}`} viewBox="0 0 18 32" aria-hidden="true">
      <path d="M0 32 L9.5 4.5 Q11 0 16 0 H18 V32 Z" />
      <path d="M0.5 32 L10 4.7 Q11.4 0.5 16 0.5 H18" />
    </svg>
  )
}

export default function FileTab({ children }) {
  return (
    <div className="file-tab-rule">
      <div className="file-tab">
        <End side="left" />
        <div className="file-tab-label">{children}</div>
        <End side="right" />
      </div>
    </div>
  )
}
