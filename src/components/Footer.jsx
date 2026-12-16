import { useEffect, useRef, useState } from 'react'
import { profile } from '../data/content.js'

// A drag starts after the pointer has moved this far, so a slightly shaky click is still a click
const DRAG_DISTANCE = 5
const PHONE = '(max-width: 720px)'   // on phones the folders stay in a row

let topLayer = 0   // the last folder moved goes on top

// Email is the one that stands out
const folders = [
  ...profile.links,
  { label: 'Email', url: `mailto:${profile.email}`, main: true },
]

// Drawn on a 16 by 13 grid of 4px pixels
function FolderIcon() {
  return (
    <svg viewBox="0 0 65 53" width="65" height="53" aria-hidden="true">
      <g transform="translate(0.5 0.5)">
        <path className="folder-shape" d="M4 4H8V0H24V4H28V8H60V12H64V48H60V52H4V48H0V8H4Z" />
        <path className="folder-line" d="M4 16H28V12H56" />
      </g>
    </svg>
  )
}

// A real link that can also be dragged around the desktop
function Folder({ label, url, main, desktopRef }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [layer, setLayer] = useState(0)
  const [dragging, setDragging] = useState(false)
  const drag = useRef(null)
  const justDragged = useRef(false)

  // Back to the starting arrangement if the window changes size, so no folder gets lost
  useEffect(() => {
    const reset = () => setOffset({ x: 0, y: 0 })
    window.addEventListener('resize', reset)
    return () => window.removeEventListener('resize', reset)
  }, [])

  function onPointerDown(event) {
    justDragged.current = false
    if (event.button !== 0 || window.matchMedia(PHONE).matches) return
    event.currentTarget.setPointerCapture(event.pointerId)   // so a fast drag can't outrun the folder
    const folder = event.currentTarget.getBoundingClientRect()
    const desktop = desktopRef.current.getBoundingClientRect()
    drag.current = {
      startX: event.clientX,
      startY: event.clientY,
      from: offset,
      // How far it can go before it leaves the desktop
      left: desktop.left - folder.left,
      right: desktop.right - folder.right,
      top: desktop.top - folder.top,
      bottom: desktop.bottom - folder.bottom,
    }
  }

  function onPointerMove(event) {
    const current = drag.current
    if (!current) return
    const x = event.clientX - current.startX
    const y = event.clientY - current.startY
    if (!dragging) {
      if (Math.hypot(x, y) < DRAG_DISTANCE) return
      justDragged.current = true
      setDragging(true)
      setLayer(++topLayer)
    }
    setOffset({
      x: current.from.x + Math.min(Math.max(x, current.left), current.right),
      y: current.from.y + Math.min(Math.max(y, current.top), current.bottom),
    })
  }

  function endDrag() {
    drag.current = null
    setDragging(false)
  }

  // The browser sends a click when a drag ends. (Pressing Enter sends one too, with detail 0.)
  function onClick(event) {
    if (justDragged.current && event.detail !== 0) event.preventDefault()
    justDragged.current = false
  }

  const external = !url.startsWith('mailto:')
  return (
    <li>
      <a
        className={`folder${main ? ' folder-main' : ''}${dragging ? ' folder-dragging' : ''}`}
        href={url}
        {...(external && { target: '_blank', rel: 'noreferrer' })}
        style={{ transform: `translate(${offset.x}px, ${offset.y}px)`, zIndex: layer }}
        draggable="false"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={onClick}
      >
        <FolderIcon />
        {label}
      </a>
    </li>
  )
}

export default function Footer() {
  const desktopRef = useRef(null)
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p>© {new Date().getFullYear()} {profile.name}</p>
        <ul className="desktop" ref={desktopRef} aria-label="Links">
          {folders.map((folder) => (
            <Folder key={folder.label} {...folder} desktopRef={desktopRef} />
          ))}
        </ul>
      </div>
    </footer>
  )
}
