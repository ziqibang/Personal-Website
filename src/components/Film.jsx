import { useEffect, useRef, useState } from 'react'
import { film } from '../data/film.js'
import Highlighted from './Highlighted.jsx'

const PLAYER = 'https://www.youtube-nocookie.com'
const PLAYING = 1
const STOPPED = [-1, 0, 2]   // broken off (such as a lost connection), ended, paused

// The rest of the page can listen for these on window, to pause while the film plays:
// 'film-start' when it starts, 'film-stop' when it pauses, ends or is taken away
const announce = (name) => window.dispatchEvent(new CustomEvent(name))

// The YouTube player. It only exists after a click, so nothing loads from YouTube before that.
// `paused` turning true pauses it. Turning false doesn't start it again: that is up to the visitor.
function Player({ paused }) {
  const frameRef = useRef(null)
  const [src] = useState(() => `${PLAYER}/embed/${film.youtubeId}?${new URLSearchParams({
    autoplay: 1,
    playsinline: 1,
    rel: 0,
    enablejsapi: 1,   // lets the player say when it starts and stops
    origin: window.location.origin,
  })}`)

  useEffect(() => {
    let playing = false
    function setPlaying(next) {
      if (next === playing) return
      playing = next
      announce(playing ? 'film-start' : 'film-stop')
    }
    // Buffering and loading also send states. They are ignored, so they don't count as stopping.
    function onMessage(event) {
      if (event.origin !== PLAYER || event.source !== frameRef.current?.contentWindow) return
      let state
      try { state = JSON.parse(event.data).info?.playerState } catch { return }
      if (state === PLAYING) setPlaying(true)
      else if (STOPPED.includes(state)) setPlaying(false)
    }
    window.addEventListener('message', onMessage)
    frameRef.current.focus({ preventScroll: true })
    return () => {
      window.removeEventListener('message', onMessage)
      setPlaying(false)
    }
  }, [])

  useEffect(() => {
    if (paused) frameRef.current.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), PLAYER)
  }, [paused])

  function onLoad() {
    const frame = frameRef.current
    // Asks the player to start reporting its state
    frame.contentWindow.postMessage(JSON.stringify({ event: 'listening' }), PLAYER)
    // Focus from before the player loaded doesn't reach its keyboard shortcuts, so focus it again,
    // unless the visitor has moved on
    if (document.activeElement === frame) {
      frame.blur()
      frame.focus({ preventScroll: true })
    }
  }

  return (
    <iframe
      ref={frameRef}
      src={src}
      onLoad={onLoad}
      title={film.title ? `${film.title} (video player)` : 'Short film (video player)'}
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
      referrerPolicy="strict-origin-when-cross-origin"   // YouTube refuses to play without a referrer
    />
  )
}

export default function Film({ paused }) {
  const [opened, setOpened] = useState(false)
  const credits = film.credits.filter(Boolean)

  return (
    <article className="film">
      <div className="film-screen">
        {opened ? <Player paused={paused} /> : (
          <button type="button" className="film-open" onClick={() => setOpened(true)}>
            {film.still && <img src={film.still} alt="" />}
            <span className="film-play">
              <svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M0 0 12 7 0 14Z" /></svg>
              Play film
              <span className="film-time">{film.duration}</span>
            </span>
          </button>
        )}
      </div>

      {(film.title || film.year) && (
        <div className="film-head">
          {film.title && <h3>{film.title}</h3>}
          {film.year && <span className="film-year">{film.year}</span>}
        </div>
      )}
      {film.role && <p className="film-role">{film.role}</p>}
      {film.description && <p className="film-description"><Highlighted text={film.description} /></p>}
      {credits.length > 0 && (
        <ul className="film-credits">
          {credits.map((credit) => <li key={credit}>{credit}</li>)}
        </ul>
      )}
      <a className="film-link" href={`https://youtu.be/${film.youtubeId}`} target="_blank" rel="noreferrer">
        Watch on YouTube
      </a>
    </article>
  )
}
