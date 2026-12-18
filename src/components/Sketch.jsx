import { useEffect, useRef, useState } from 'react'
import Highlighted from './Highlighted.jsx'

const LICENSE = 'https://creativecommons.org/licenses/by-nc-sa/3.0/'

// One p5.js sketch, running from this site's own copy in public/sketches/<id>/.
// It is laid out at the sketch's own canvas size, then scaled to fit the column,
// so the sketch still gets mouse positions in its own pixels.
export default function Sketch({ id, title, description, width, height, camera, microphone, heavy, loadingNote, credit, paused, waiting, started, onStart, onStop, onPress }) {
  const screenRef = useRef(null)
  const frameRef = useRef(null)
  const [scale, setScale] = useState(0.5)
  const [nearScreen, setNearScreen] = useState(false)
  const [drawing, setDrawing] = useState(false)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / width))
    observer.observe(screenRef.current)
    return () => observer.disconnect()
  }, [width])

  // Load a little before it scrolls into view, and stop once it is well past
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => setNearScreen(entries.at(-1).isIntersecting), { rootMargin: '200px 0px' })
    observer.observe(screenRef.current)
    return () => observer.disconnect()
  }, [])

  // Camera sketches wait for a click, so visitors aren't asked for their camera on page load.
  // Taking the iframe away stops the sketch completely, including the camera and microphone.
  const running = nearScreen && (!camera || started)

  useEffect(() => {
    if (!nearScreen && started) onStop()
  }, [nearScreen, started])

  useEffect(() => {
    if (!running) setDrawing(false)
  }, [running])

  // Messages to and from public/sketches/lib/site.js, which every sketch loads
  const sendPause = () => frameRef.current?.contentWindow.postMessage({ pause: paused }, '*')
  useEffect(sendPause, [paused])
  useEffect(() => {
    function onMessage(event) {
      if (!frameRef.current || event.source !== frameRef.current.contentWindow) return
      if (event.data?.sketch === 'started') setDrawing(true)
      if (event.data?.sketch === 'pressed' && !camera) onPress()
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // The label on a paused sketch. Pressing anywhere else on the canvas does the same, through site.js.
  function play() {
    onPress()
    frameRef.current.focus() // so the sketch's own keys work straight away
  }

  const needs = microphone ? 'camera and microphone' : 'camera'
  const allow = ['fullscreen', camera && 'camera', microphone && 'microphone'].filter(Boolean).join('; ')

  return (
    <article className="sketch">
      <div className="sketch-screen" data-runs={camera ? undefined : id} ref={screenRef} style={{ aspectRatio: `${width} / ${height}` }}>
        {running && (
          <iframe
            ref={frameRef}
            onLoad={sendPause}
            src={`${import.meta.env.BASE_URL}sketches/${id}/index.html`}
            title={`${title} (p5.js sketch)`}
            allow={allow}
            scrolling="no"
            // A sandboxed sketch gets its own browser process, so a slow one can't slow down the page
            sandbox={heavy ? 'allow-scripts' : undefined}
            style={{ width, height, transform: `scale(${scale})` }}
          />
        )}
        {waiting && running && drawing && (
          <div className="sketch-waiting">
            <button type="button" className="sketch-paused" onClick={play} aria-label={`${title}: paused, click to play`}>
              Paused, click to play
            </button>
          </div>
        )}
        {loadingNote && running && !drawing && (
          <div className="sketch-start sketch-loading" role="status"><p>{loadingNote}</p></div>
        )}
        {camera && !started && (
          <div className="sketch-start">
            <button type="button" className="button button-primary" onClick={onStart}>Run sketch</button>
            <p>Uses your {needs}</p>
          </div>
        )}
      </div>
      <div className="sketch-head">
        <h3>{title}</h3>
        {camera && running && (
          <button type="button" className="button" onClick={onStop} title={`Turns off your ${needs}`}>
            Stop
          </button>
        )}
      </div>
      <p><Highlighted text={description} /></p>
      {credit && (
        <p className="sketch-credit">
          Based on {credit.url ? <a href={credit.url} target="_blank" rel="noreferrer">{credit.title}</a> : credit.title}
          {' '}by {credit.author}, <a href={LICENSE} target="_blank" rel="noreferrer">CC BY-NC-SA</a>
        </p>
      )}
    </article>
  )
}
