// On narrow screens only the icon shows, but the label is still read aloud
export default function BackgroundToggle({ paused, onToggle }) {
  const label = paused ? 'Play background' : 'Pause background'
  return (
    <button type="button" className="background-toggle" onClick={onToggle} title={label}>
      <svg viewBox="0 0 12 12" aria-hidden="true">
        {paused ? <path d="M2 0 L12 6 L2 12 Z" /> : <path d="M1 0 H4.5 V12 H1 Z M7.5 0 H11 V12 H7.5 Z" />}
      </svg>
      <span className="background-toggle-label">{label}</span>
    </button>
  )
}
