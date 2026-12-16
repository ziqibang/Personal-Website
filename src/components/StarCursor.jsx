import { useEffect, useRef, useState } from 'react'
import '../styles/cursor.css'

// The star itself is a CSS cursor image (see cursor.css), so it never lags.
// This draws what follows it: an ink trail, and a ripple on each click.

// ---------- Settings ----------
const TRAIL_STARS = 8        // 6 to 10 looks right
const TRAIL_LENGTH = 320     // the longest the trail can stretch, in px
const TRAIL_TIME = 350       // ms for the trail to catch up with the mouse (keep under 400)
const TRAIL_STAR_SIZE = 11   // centre to tip of the biggest trail star, in px
const RIPPLE_STARS = 12      // alternating long and short, so keep it even
const RIPPLE_SIZE = 90       // nothing is drawn further than this from the click, in px
const RIPPLE_TIME = 550      // ms (keep under 600)
const RIPPLE_RINGS = 3       // rings of halftone dots
const MAX_RIPPLES = 3        // at once

const REAL_MOUSE = '(hover: hover) and (pointer: fine)'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const OWN_CURSOR = 'iframe, video, embed, object'   // these keep their own cursors
const STEP = 4      // px between the points the trail is drawn through
const PINCH = 0.08  // how far out the star's sides bulge. The same shape as in cursor.css.

const clamp = (value) => Math.min(Math.max(value, 0), 1)
const mix = (a, b, t) => a + (b - a) * t
const easeOut = (t) => 1 - (1 - t) ** 3

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

// A four-point star. (ux, uy) and (vx, vy) go from the centre to two neighbouring tips.
function starPath(x, y, ux, uy, vx, vy) {
  const path = new Path2D()
  const tips = [[ux, uy], [vx, vy], [-ux, -uy], [-vx, -vy]]
  path.moveTo(x + ux, y + uy)
  tips.forEach(([ax, ay], i) => {
    const [bx, by] = tips[(i + 1) % 4]
    const cx = x + (ax + bx) * PINCH
    const cy = y + (ay + by) * PINCH
    path.bezierCurveTo(cx, cy, cx, cy, x + bx, y + by)
  })
  path.closePath()
  return path
}

// Solid shapes with a 1px edge, so they show on any background.
// All the edges go first, so shapes that touch join up.
function drawShapes(ctx, paths, fill, edge) {
  ctx.strokeStyle = edge
  ctx.fillStyle = fill
  paths.forEach((path) => ctx.stroke(path))
  paths.forEach((path) => ctx.fill(path))
}

// Evenly spaced points back along the mouse's path, newest first, with the corners smoothed
function samplePath(points) {
  const most = Math.round(TRAIL_LENGTH / STEP)
  const samples = [{ ...points.at(-1) }]
  let next = STEP
  for (let i = points.length - 1; i > 0 && samples.length <= most; i--) {
    const a = points[i]
    const b = points[i - 1]
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    for (; next <= length && samples.length <= most; next += STEP) {
      const t = next / length
      samples.push({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), time: mix(a.time, b.time, t) })
    }
    next -= length
  }
  for (let pass = 0; pass < 3; pass++) {
    let { x, y } = samples[0]
    for (let i = 1; i < samples.length - 1; i++) {
      const here = samples[i]
      const after = samples[i + 1]
      const smoothX = (x + 2 * here.x + after.x) / 4
      const smoothY = (y + 2 * here.y + after.y) / 4
      x = here.x
      y = here.y
      here.x = smoothX
      here.y = smoothY
    }
  }
  return samples
}

// A point part-way between two samples
function pointAt(samples, index) {
  const i = Math.min(Math.floor(index), samples.length - 1)
  const a = samples[i]
  const b = samples[Math.min(i + 1, samples.length - 1)]
  return { x: mix(a.x, b.x, index - i), y: mix(a.y, b.y, index - i) }
}

// Where the mouse was `age` ms ago, as an index into the samples. 0 is where it is now.
function indexAtAge(samples, now, age) {
  const after = samples.findIndex((sample) => now - sample.time >= age)
  if (after === 0) return 0
  if (after === -1) return samples.length - 1
  const newer = now - samples[after - 1].time
  const older = now - samples[after].time
  return after - 1 + (age - newer) / (older - newer)
}

// Ink stretched between two stars: widest at the ends, thinner in the middle the longer it is
function linkPath(samples, from, to, startWidth, endWidth) {
  const pull = Math.min(0.8, ((to - from) * STEP) / 50)
  const steps = Math.max(2, Math.ceil(to - from))
  const left = []
  const right = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const index = mix(from, to, t)
    const { x, y } = pointAt(samples, index)
    const a = pointAt(samples, Math.max(index - 1, 0))
    const b = pointAt(samples, Math.min(index + 1, samples.length - 1))
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const width = mix(startWidth, endWidth, t) * (1 - pull * Math.sin(Math.PI * t))
    const nx = (-(b.y - a.y) / length) * width
    const ny = ((b.x - a.x) / length) * width
    left.push([x + nx, y + ny])
    right.unshift([x - nx, y - ny])
  }
  const path = new Path2D()
  const outline = [...left, ...right]
  outline.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
  path.closePath()
  return path
}

// Each star sits where the mouse was a moment ago. So a faster mouse stretches the trail,
// and when the mouse stops the stars catch up with it and are gone.
function drawTrail(ctx, points, now, colours) {
  const samples = samplePath(points)
  const links = []
  const stars = []
  let last = 0
  let lastWidth = TRAIL_STAR_SIZE * 0.2
  for (let i = 1; i <= TRAIL_STARS; i++) {
    const part = i / TRAIL_STARS
    const index = Math.min(indexAtAge(samples, now, part * TRAIL_TIME), part * (TRAIL_LENGTH / STEP))
    const gap = (index - last) * STEP
    const fullSize = TRAIL_STAR_SIZE * (1 - 0.8 * ((i - 1) / (TRAIL_STARS - 1)))
    // Stars too close to the cursor or to each other shrink away, so they never pile up
    const size = fullSize * clamp((index * STEP - 8) / 16) * clamp(gap / (fullSize * 1.3))
    const width = size * 0.2
    if (gap > 1) links.push(linkPath(samples, last, index, lastWidth, width))
    if (size > 0.5) {
      const { x, y } = pointAt(samples, index)
      const a = pointAt(samples, Math.max(index - 2, 0))
      const b = pointAt(samples, Math.min(index + 2, samples.length - 1))
      const length = Math.hypot(a.x - b.x, a.y - b.y) || 1
      const dx = (a.x - b.x) / length
      const dy = (a.y - b.y) / length
      const stretch = Math.min(0.7, gap / 60)
      // An upright star, pulled along the direction of movement
      stars.push(starPath(x, y,
        size * stretch * dx * dy, size * (1 + stretch * dy * dy),
        size * (1 + stretch * dx * dx), size * stretch * dx * dy))
    }
    last = index
    lastWidth = width
  }
  drawShapes(ctx, [...links, ...stars], colours.ink, colours.edge)
}

function drawRipple(ctx, { x, y, time }, now, colours) {
  const t = clamp((now - time) / RIPPLE_TIME)

  // The dots: each ring sets off a little after the one outside it, and all stay behind the stars
  const dots = new Path2D()
  for (let ring = 0; ring < RIPPLE_RINGS; ring++) {
    const delay = 0.1 + ring * 0.1
    const ringTime = clamp((t - delay) / (1 - delay))
    const dotSize = (2.6 - ring * 0.4) * Math.sin(Math.PI * Math.sqrt(ringTime))
    if (dotSize < 0.2) continue
    const radius = RIPPLE_SIZE * mix(0.12, 0.54 - ring * 0.13, easeOut(ringTime))
    const count = 24 - ring * 6
    for (let i = 0; i < count; i++) {
      const angle = ((i + (ring % 2) / 2) / count) * 2 * Math.PI
      const dotX = x + Math.cos(angle) * radius
      const dotY = y + Math.sin(angle) * radius
      dots.moveTo(dotX + dotSize, dotY)
      dots.arc(dotX, dotY, dotSize, 0, 2 * Math.PI)
    }
  }
  drawShapes(ctx, [dots], colours.ink, colours.edge)

  // The stars: long ones in ink, short ones in the highlight colour
  const long = []
  const short = []
  const size = Math.min(1, t * 6) * (1 - t ** 3)
  if (size < 0.03) return
  for (let i = 0; i < RIPPLE_STARS; i++) {
    const isLong = i % 2 === 0
    const along = RIPPLE_SIZE * (isLong ? 0.2 : 0.11) * size
    const across = RIPPLE_SIZE * (isLong ? 0.07 : 0.08) * size
    // The outer tip, plus its 1px edge, stops at RIPPLE_SIZE
    const end = isLong ? RIPPLE_SIZE - 1 - RIPPLE_SIZE * 0.2 : RIPPLE_SIZE * 0.68
    const distance = mix(RIPPLE_SIZE * 0.2, end, easeOut(t))
    const angle = (i / RIPPLE_STARS) * 2 * Math.PI - Math.PI / 2
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const star = starPath(x + cos * distance, y + sin * distance,
      cos * along, sin * along, -sin * across, cos * across)
    if (isLong) long.push(star)
    else short.push(star)
  }
  drawShapes(ctx, long, colours.ink, colours.edge)
  drawShapes(ctx, short, colours.signal, colours.signalEdge)
}

// Runs the canvas. Returns a function that stops it.
function startDrawing(canvas) {
  const ctx = canvas.getContext('2d')
  const root = document.documentElement
  let points = []       // where the mouse has been, oldest first
  let ripples = []
  let frame = 0
  let ended = false     // the mouse left the page, so its next move starts a new trail
  let colours
  let theme

  function resize() {
    const scale = Math.min(window.devicePixelRatio, 2)
    canvas.width = Math.round(window.innerWidth * scale)
    canvas.height = Math.round(window.innerHeight * scale)
    canvas.style.width = `${canvas.width / scale}px`
    canvas.style.height = `${canvas.height / scale}px`
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.lineWidth = 2   // half of it is under the fill, so the edge is 1px
    ctx.lineJoin = 'round'
  }

  function readColours() {
    theme = root.dataset.theme
    const style = getComputedStyle(root)
    const read = (name) => style.getPropertyValue(name).trim()
    colours = {
      ink: read('--star-ink'),
      edge: read('--star-edge'),
      signal: read('--star-signal'),
      signalEdge: read('--star-signal-edge'),
    }
  }

  function draw(now) {
    frame = 0
    if (!colours || theme !== root.dataset.theme) readColours()
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

    ripples = ripples.filter((ripple) => now - ripple.time < RIPPLE_TIME)
    if (points.length && now - points.at(-1).time >= TRAIL_TIME) points = []
    // Keep one older point, so the end of the trail slides instead of jumping
    while (points.length > 1 && now - points[1].time > TRAIL_TIME) points.shift()

    ripples.forEach((ripple) => drawRipple(ctx, ripple, now, colours))
    if (points.length > 1) drawTrail(ctx, points, now, colours)

    // Nothing left: the canvas is clear, and no more frames until the mouse does something
    if (points.length || ripples.length) wake()
  }
  function wake() {
    frame ||= requestAnimationFrame(draw)
  }

  function onMove(event) {
    if (event.pointerType !== 'mouse') return
    if (event.target.matches?.(OWN_CURSOR)) {
      ended = true
      return
    }
    if (ended) points = []
    ended = false
    // Fast mice report several positions per frame, which makes a smoother path
    const moves = event.getCoalescedEvents?.() ?? []
    for (const move of moves.length ? moves : [event]) {
      points.push({ x: move.clientX, y: move.clientY, time: move.timeStamp })
    }
    wake()
  }

  // Into an iframe, a video or out of the window. What's left of the trail finishes by itself.
  function onOut(event) {
    if (!event.relatedTarget || event.relatedTarget.matches?.(OWN_CURSOR)) ended = true
  }

  function onDown(event) {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.matches?.(OWN_CURSOR)) return
    ripples = [...ripples, { x: event.clientX, y: event.clientY, time: event.timeStamp }].slice(-MAX_RIPPLES)
    wake()
  }

  // Passive, so these can never hold up the page. Capture, so they still run if something
  // on the page stops the event.
  const options = { passive: true, capture: true }
  const listeners = { pointermove: onMove, pointerout: onOut, pointerdown: onDown, resize }
  resize()
  for (const [name, listener] of Object.entries(listeners)) window.addEventListener(name, listener, options)
  return () => {
    cancelAnimationFrame(frame)
    for (const [name, listener] of Object.entries(listeners)) window.removeEventListener(name, listener, options)
  }
}

export default function StarCursor() {
  const canvasRef = useRef(null)
  const realMouse = useMediaQuery(REAL_MOUSE)
  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  const animated = realMouse && !reducedMotion

  useEffect(() => {
    if (animated) return startDrawing(canvasRef.current)
  }, [animated])

  return animated ? <canvas ref={canvasRef} className="star-canvas" aria-hidden="true" /> : null
}
