import { useEffect, useRef, useState } from 'react'

// Runs a project demo in its iframe, and can stop it completely without closing it: animation
// frames, timers and CSS animations all wait, and carry on from the same place afterwards.
// Hiding an iframe isn't enough, because browsers keep running hidden pages from the same site.
// It all works from out here, so the demos' own files stay as they are.

const NEAR = '300px 0px'      // a demo loads when it gets this close to the screen
const SETTLE_TIME = 1000      // ms a newly opened page may run for, so it can draw its first picture
const CONTROLS = Symbol('controls')

// Replaces the timing functions of one page (`w` is its window) with ones that can wait
function addControls(w) {
  const nativeFrame = w.requestAnimationFrame.bind(w)
  const nativeCancel = w.cancelAnimationFrame.bind(w)
  const nativeTimeout = w.setTimeout.bind(w)
  const nativeInterval = w.setInterval.bind(w)
  const nativeClear = w.clearTimeout.bind(w)   // works for both kinds of timer
  const waiting = new Map()     // callbacks that came due while frozen
  const intervals = new Map()   // id -> { start, running }
  let animations = []
  let frozen = false

  const runOrWait = (key, run, time) => (frozen ? waiting.set(key, run) : run(time))

  w.requestAnimationFrame = (callback) => {
    const id = nativeFrame((time) => runOrWait(`frame ${id}`, callback, time))
    return id
  }
  w.cancelAnimationFrame = (id) => {
    waiting.delete(`frame ${id}`)
    nativeCancel(id)
  }
  w.setTimeout = (callback, delay, ...values) => {
    if (typeof callback !== 'function') return nativeTimeout(callback, delay)
    const id = nativeTimeout(() => runOrWait(`timer ${id}`, () => callback(...values)), delay)
    return id
  }
  w.setInterval = (callback, delay, ...values) => {
    const start = () => nativeInterval(callback, delay, ...values)
    const id = start()
    intervals.set(id, { start, running: id })
    if (frozen) nativeClear(id)
    return id
  }
  w.clearTimeout = w.clearInterval = (id) => {
    waiting.delete(`timer ${id}`)
    nativeClear(intervals.get(id)?.running ?? id)
    intervals.delete(id)
  }

  return {
    setFrozen(next) {
      if (next === frozen) return
      frozen = next
      if (frozen) {
        for (const interval of intervals.values()) nativeClear(interval.running)
        animations = w.document.getAnimations().filter((animation) => animation.playState === 'running')
        for (const animation of animations) animation.pause()
        return
      }
      for (const interval of intervals.values()) interval.running = interval.start()
      for (const animation of animations) animation.play()
      animations = []
      for (const [key, run] of waiting) {
        // Frozen again already, or cancelled in the meantime: leave it
        nativeFrame((time) => { if (!frozen && waiting.get(key) === run) { waiting.delete(key); run(time) } })
      }
    },
  }
}

// Stops (frozen) or restarts one page that is already open and drawn, for a preview that opens each
// page in its own iframe (OurHousePreview). While frozen, onUse is called when the visitor moves the
// mouse over it, taps it or types in it. Returns a function that undoes it, leaving the page running.
export function holdPage(w, frozen, onUse) {
  try {
    w[CONTROLS] ??= addControls(w)
  } catch {
    return () => {}   // the page has gone already
  }
  w[CONTROLS].setFrozen(frozen)
  const names = ['pointermove', 'pointerdown', 'keydown']
  const options = { capture: true, passive: true }
  if (frozen) for (const name of names) w.addEventListener(name, onUse, options)
  return () => {
    for (const name of names) w.removeEventListener(name, onUse, options)
    w[CONTROLS].setFrozen(false)
  }
}

// Opens `src` in the iframe and keeps control of every page it goes to.
// onUse: called when the visitor moves the mouse over it, taps it or types in it while it is stopped.
function controlFrame(frame, src, onUse) {
  let running = false
  let settled = false
  let settleTimer = 0
  const update = () => frame.contentWindow?.[CONTROLS]?.setFrozen(settled && !running)
  const use = () => { if (!running) onUse() }

  function leaving() {
    settled = false
    clearTimeout(settleTimer)
    setTimeout(takeControl)   // by then the next page has begun, but its scripts haven't
  }
  function takeControl() {
    const w = frame.contentWindow
    if (!w) return
    w[CONTROLS] ??= addControls(w)
    // Adding the same listener twice does nothing
    for (const name of ['pointermove', 'pointerdown', 'keydown']) w.addEventListener(name, use, { capture: true, passive: true })
    w.addEventListener('pagehide', leaving)
    update()
  }
  function loaded() {
    if (frame.contentWindow.location.href === 'about:blank') return
    takeControl()
    clearTimeout(settleTimer)
    settleTimer = setTimeout(() => { settled = true; update() }, SETTLE_TIME)
  }

  frame.addEventListener('load', loaded)
  takeControl()   // the empty page's window is kept for the first real page
  frame.src = src

  return {
    setRunning(next) { running = next; update() },
    remove() {
      clearTimeout(settleTimer)
      frame.removeEventListener('load', loaded)
    },
  }
}

// For the preview components. Put `frameRef` on an iframe without a src, once `near` is true.
export default function useDemoFrame({ screenRef, src, running, onUse }) {
  const frameRef = useRef(null)
  const control = useRef(null)
  const latest = useRef(null)
  latest.current = { running, onUse }
  const [near, setNear] = useState(false)

  // Once loaded it stays, so nothing the visitor did in it is lost
  useEffect(() => {
    if (near) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.at(-1).isIntersecting) setNear(true)
    }, { rootMargin: NEAR })
    observer.observe(screenRef.current)
    return () => observer.disconnect()
  }, [near])

  // The iframe also comes and goes when the window changes between small and large
  useEffect(() => {
    const frame = frameRef.current
    if (control.current?.frame !== frame) {
      control.current?.remove()
      control.current = frame && { frame, ...controlFrame(frame, src, () => latest.current.onUse()) }
    }
    control.current?.setRunning(running)
  })
  useEffect(() => () => {
    control.current?.remove()
    control.current = null
  }, [])

  return { frameRef, near }
}
