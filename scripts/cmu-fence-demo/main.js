// Starts CMU Fence with everything the demo adds around it: sample rooms, simulated painters
// and touch. The app itself ("cmu-fence/...") is the repo's own source, unmodified.
import 'cmu-fence/index.css' // first, as in the app, so its styles keep their order
import { createRooms } from 'cmu-fence/room.js'
import { change, getDatabase, peek, replaceAll } from './firebase.js'
import { PAINTERS, drawing } from './drawing.js'

const ROOM = 'hackcmu'
const BOARD_SIZE = 200

// ---------- Sample data ----------
function reset() {
  createRooms(getDatabase(), BOARD_SIZE) // the app's own list of rooms
  const rooms = {}
  for (const [code, { info }] of Object.entries(peek('rooms'))) {
    // "hi" is what the app's createRoom puts in an empty room
    rooms[code] = { info: { ...info, pixels: code === ROOM ? drawing() : { hi: 1 } } }
  }
  rooms[ROOM].users = Object.fromEntries(PAINTERS.map(({ name, cells }) => {
    const [x, y] = cells[0][0].split(',').map(Number)
    return [name, { username: name, coords: { x, y } }]
  }))
  replaceAll({ rooms })
}
if (!peek(`rooms/${ROOM}/info`)) reset()
window.CmuFenceDemo = { reset }

// The portfolio's preview opens index.html?board to skip the join page. The app gets the name
// the way its join page would pass it.
if (new URLSearchParams(location.search).has('board')) {
  const username = `Guest ${100 + Math.floor(Math.random() * 900)}`
  history.replaceState({ usr: { username }, key: 'demo', idx: 0 }, '', `#/draw/${ROOM}`)
}

// ---------- Simulated painters ----------
const PAINT_EVERY = 1400 // ms for each painter
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let onScreen = false
let stopPainting = null

function startPainting() {
  let timer
  let turn = 0
  function step() {
    const { name, cells } = PAINTERS[turn++ % PAINTERS.length]
    // Only empty cells, so they never paint over the visitor
    const pixels = peek(`rooms/${ROOM}/info/pixels`) || {}
    const next = cells.find(([cell]) => !(cell in pixels))
    if (next) {
      const [x, y] = next[0].split(',').map(Number)
      change(`rooms/${ROOM}/info/pixels/${next[0]}`, next[1])
      // The app wipes the names whenever a pixel changes and redraws them when someone moves,
      // so move just after painting
      setTimeout(() => change(`rooms/${ROOM}/users/${name}/coords`, { x, y }), 30)
    }
    timer = setTimeout(step, PAINT_EVERY / PAINTERS.length)
  }
  timer = setTimeout(step, PAINT_EVERY)
  return () => clearTimeout(timer)
}

function updatePainters() {
  const shouldPaint = onScreen && !document.hidden && !reducedMotion.matches && location.hash === `#/draw/${ROOM}`
  if (!shouldPaint) {
    stopPainting?.()
    stopPainting = null
  } else if (!stopPainting) {
    if (!navigator.locks) {
      stopPainting = startPainting()
      return
    }
    // With several tabs open, only one of them does the painting
    const waiting = new AbortController()
    let stop = () => waiting.abort()
    stopPainting = () => stop()
    navigator.locks.request('cmu-fence-painters', { signal: waiting.signal }, () => new Promise((release) => {
      const stopTimer = startPainting()
      stop = () => { stopTimer(); release() }
    })).catch(() => { /* stopped while waiting */ })
  }
}
// Inside the preview, this notices when the portfolio page has scrolled it out of view
new IntersectionObserver((entries) => {
  onScreen = entries.at(-1).isIntersecting
  updatePainters()
}).observe(document.getElementById('root'))
document.addEventListener('visibilitychange', updatePainters)
reducedMotion.addEventListener('change', updatePainters)
// The app changes pages with pushState, which has no event, so check now and then
setInterval(updatePainters, 500)

// ---------- Touch ----------
// The app only listens for the mouse. One finger becomes the mouse; two fingers move the board,
// which is bigger than a phone.
const touchOptions = { capture: true, passive: false }
let touch = null // { mode: 'waiting' | 'painting' | 'moving', x, y }

const mouse = (type, { x, y }) =>
  document.getElementById('board')?.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }))
function middle(touches) {
  const list = [...touches].slice(0, 2)
  return {
    x: list.reduce((sum, t) => sum + t.clientX, 0) / list.length,
    y: list.reduce((sum, t) => sum + t.clientY, 0) / list.length,
  }
}
function onBoard(event) {
  if (event.target.id !== 'board') return false
  event.preventDefault() // no scrolling, and no second, made-up mouse click
  return true
}

document.addEventListener('touchstart', (event) => {
  if (!onBoard(event)) return
  if (touch?.mode === 'painting') mouse('mouseup', touch)
  // Wait for the finger to move or lift, in case a second one is coming
  touch = { mode: event.touches.length > 1 ? 'moving' : 'waiting', ...middle(event.touches) }
}, touchOptions)

document.addEventListener('touchmove', (event) => {
  if (!onBoard(event) || !touch) return
  const point = middle(event.touches)
  if (touch.mode === 'moving') {
    if (event.touches.length > 1) {
      window.scrollBy({ left: touch.x - point.x, top: touch.y - point.y, behavior: 'instant' })
      touch = { mode: 'moving', ...point }
    }
    return
  }
  if (touch.mode === 'waiting') mouse('mousedown', touch)
  mouse('mousemove', point)
  touch = { mode: 'painting', ...point }
}, touchOptions)

function endTouch(event) {
  if (!onBoard(event) || !touch || event.touches.length) return
  if (touch.mode === 'waiting' && event.type === 'touchend') mouse('mousedown', touch)
  if (touch.mode !== 'moving') mouse('mouseup', touch)
  touch = null
}
document.addEventListener('touchend', endTouch, touchOptions)
document.addEventListener('touchcancel', endTouch, touchOptions)

// ---------- The app ----------
import('cmu-fence/index.js')
