import { useEffect, useRef, useState } from 'react'

const LICENSE = 'https://creativecommons.org/licenses/by-nc-sa/4.0/'

// One p5.js sketch, running from this site's own copy in public/sketches/<id>/.
// It is laid out at the sketch's own canvas size, then scaled to fit the column,
// so the sketch still gets mouse positions in its own pixels.
export default function Sketch({ id, title, description, width, height, camera, microphone, wide, credit }) {
  const screenRef = useRef(null)
  const [scale, setScale] = useState(0.5)
  const [nearScreen, setNearScreen] = useState(false)
  // Camera sketches wait for a click, so visitors aren't asked for their camera on page load
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / width))
    observer.observe(screenRef.current)
    return () => observer.disconnect()
  }, [width])

  // Load a little before it scrolls into view, and stop once it is well past
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const near = entries.at(-1).isIntersecting
      setNearScreen(near)
      if (!near) setStarted(false)
    }, { rootMargin: '200px 0px' })
    observer.observe(screenRef.current)
    return () => observer.disconnect()
  }, [])

  // Taking the iframe away stops the sketch completely, including the camera and microphone
  const running = nearScreen && (!camera || started)
  const needs = microphone ? 'camera and microphone' : 'camera'
  const allow = ['fullscreen', camera && 'camera', microphone && 'microphone'].filter(Boolean).join('; ')

  return (
    <article className={wide ? 'sketch sketch-wide' : 'sketch'}>
      <div className="sketch-screen" ref={screenRef} style={{ aspectRatio: `${width} / ${height}` }}>
        {running && (
          <iframe
            src={`${import.meta.env.BASE_URL}sketches/${id}/index.html`}
            title={`${title} (p5.js sketch)`}
            allow={allow}
            scrolling="no"
            style={{ width, height, transform: `scale(${scale})` }}
          />
        )}
        {camera && !started && (
          <div className="sketch-start">
            <button type="button" className="button button-primary" onClick={() => setStarted(true)}>Run sketch</button>
            <p>Uses your {needs}</p>
          </div>
        )}
      </div>
      <div className="sketch-head">
        <h3>{title}</h3>
        {camera && running && (
          <button type="button" className="button" onClick={() => setStarted(false)} title={`Turns off your ${needs}`}>
            Stop
          </button>
        )}
      </div>
      <p>{description}</p>
      {credit && (
        <p className="sketch-credit">
          Based on {credit.url ? <a href={credit.url} target="_blank" rel="noreferrer">{credit.title}</a> : credit.title}
          {' '}by {credit.author}, <a href={LICENSE} target="_blank" rel="noreferrer">CC BY-NC-SA</a>
        </p>
      )}
    </article>
  )
}
