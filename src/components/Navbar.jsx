import { useEffect, useRef, useState } from 'react'
import { profile } from '../data/content.js'
import BackgroundToggle from './BackgroundToggle.jsx'
import ThemeToggle from './ThemeToggle.jsx'

// Same order as the sections in App.jsx, because the links are numbered
const sections = ['about', 'research', 'teaching', 'projects', 'creative-work', 'honors']

// A section is current once its top reaches this far below the top of the window
const READING_LINE = 130

// The section being read, or null above the first one (the profile, on phones)
function useCurrentSection() {
  const [current, setCurrent] = useState(null)
  useEffect(() => {
    function update() {
      const page = document.documentElement
      // The last section is too short to reach the top, so the end of the page counts as it
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2
      const passed = sections.filter((id) => document.getElementById(id).getBoundingClientRect().top <= READING_LINE)
      setCurrent((atEnd ? sections.at(-1) : passed.at(-1)) ?? null)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return current
}

// background: { paused, onToggle }, or null when there is nothing to pause
export default function Navbar({ background }) {
  const current = useCurrentSection()
  const scrollRef = useRef(null)

  // When the links don't all fit, keep the current one in view
  useEffect(() => {
    const row = scrollRef.current
    const link = row.querySelector('[aria-current]')
    row.scrollLeft = link ? link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2 : 0
  }, [current])

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <div className="site-nav-scroll" ref={scrollRef}>
          <a href="#top" className="site-nav-name">{profile.name}</a>
          <nav aria-label="Sections">
            {sections.map((id) => (
              <a key={id} href={`#${id}`} aria-current={id === current ? 'location' : undefined}>
                {(id[0].toUpperCase() + id.slice(1)).replace('-', ' ')}
              </a>
            ))}
          </nav>
        </div>
        {background && <BackgroundToggle {...background} />}
        <ThemeToggle />
      </div>
    </header>
  )
}
