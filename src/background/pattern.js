// The site's background: Abby's "figure_ground_reversal" sketch, in p5 instance mode.
// The shapes and transitions are the original ones, with each half eased and the colour swap
// at 50% made exact. Around them: progress comes from elapsed time instead of frameCount,
// the canvas fills its container, the two colours come from the theme, and the save-a-GIF key is gone.

// How long one full loop takes. This is the only speed setting.
export const LOOP_SECONDS = 30

// How often it is drawn. The speed comes from elapsed time, so this doesn't change the loop.
const FRAME_RATE = 30

// Reads the two colours set in styles/background.css
function readColors(p) {
  const styles = getComputedStyle(document.documentElement)
  const read = (name) => p.color(styles.getPropertyValue(name).trim())
  return { blue: read('--pattern-blue'), white: read('--pattern-white') }
}

// One frame. `g` is the p5 sketch itself, or a p5 graphics buffer for a crop.
function drawPattern(g, progress, colors, width, height) {
  let spacing = 80
  let bgColor, squareColor, offset
  let currentRotation, xShift = 0, holeSize = 0
  let sOdd, sEven
  let e   // this half's eased progress, 0 to 1

  // Each half eases in and out, so it slows into the swap and into the loop point.
  // Rotation, sizes, shift and hole size all use the same eased value, so they stay in step.
  const ease = (t) => t * t * (3 - 2 * t)   // smoothstep

  // At the end of the first half the blue squares are END_SIZE on the spacing grid, turned
  // to SWAP_ANGLE. The white gaps between them are then diamonds of side spacing·√2 − END_SIZE
  // (≈ 43.14px), centred on the half-grid. The second half starts its white squares at exactly
  // that size and angle, so the colour swap at 50% is seamless.
  const END_SIZE = 70
  const SWAP_ANGLE = 135
  const gapSize = spacing * Math.SQRT2 - END_SIZE

  if (progress < 0.5) {
    // --- BRANCH A: 0% to 50% ---
    bgColor = colors.white
    squareColor = colors.blue
    offset = 0

    e = ease(progress * 2)
    currentRotation = g.lerp(0, SWAP_ANGLE, e)

    sOdd = g.lerp(30, END_SIZE, e)
    sEven = g.lerp(110, END_SIZE, e)
  } else {
    // --- BRANCH B: 50% to 100% ---
    bgColor = colors.blue
    squareColor = colors.white
    offset = spacing / 2

    e = ease(g.map(progress, 0.5, 1, 0, 1))

    currentRotation = g.lerp(SWAP_ANGLE, 0, e)
    xShift = g.lerp(0, -20, e)
    holeSize = g.lerp(0, 30, e)
  }

  g.background(bgColor)

  let rowIndex = 0
  for (let row = -spacing; row < height + spacing; row += spacing) {
    let colIndex = 0
    for (let col = -spacing; col < width + spacing; col += spacing) {
      g.push()
      if (progress < 0.5) {
        let isOdd = (rowIndex + colIndex) % 2 === 1
        let size = isOdd ? sOdd : sEven
        let radius = isOdd ? 15 : 0
        g.translate(col + offset, row + offset)
        g.rotate(currentRotation)
        g.fill(squareColor)
        g.rect(0, 0, size, size, radius)
      } else {
        let shouldDisappear = (rowIndex % 2 === 0 && colIndex % 2 === 0) || (rowIndex % 2 !== 0 && colIndex % 2 !== 0)

        let size = shouldDisappear ? g.lerp(gapSize, 0, e) : g.lerp(gapSize, 50, e)

        g.translate(col + offset + xShift + xShift, row + offset + xShift + xShift)
        g.rotate(currentRotation)

        if (size > 0) {
          g.fill(squareColor)
          g.rect(0, 0, size, size)
          if (holeSize > 0) {
            g.fill(bgColor)
            g.rect(0, 0, holeSize, holeSize, holeSize / 2)
          }
        }
      }
      g.pop()
      colIndex++
    }
    rowIndex++
  }
}

// ---------- Crops: enlarged pieces of the live pattern, shown elsewhere on the page ----------
const crops = new Set()
let redrawStill = () => {}

// Keeps `canvas` showing the live pattern, `zoom` times its normal size.
// Returns a function that stops it.
export function addCrop(canvas, zoom) {
  const crop = { canvas, zoom, buffer: null }
  crops.add(crop)
  redrawStill()
  return () => {
    crops.delete(crop)
    crop.buffer?.remove()
  }
}

function drawCrop(p, crop, progress, colors) {
  const { canvas, zoom } = crop
  const density = Math.min(window.devicePixelRatio, 2)
  const size = Math.round(canvas.clientWidth * density)
  if (crop.buffer?.width !== size) {
    crop.buffer?.remove()
    const buffer = p.createGraphics(size, size)
    buffer.pixelDensity(1)
    buffer.angleMode(p.DEGREES)
    buffer.rectMode(p.CENTER)
    buffer.noStroke()
    crop.buffer = buffer
    canvas.width = canvas.height = size
  }
  const { buffer } = crop
  const scale = density * zoom
  const shown = size / scale   // how much of the pattern fits, in its own pixels
  buffer.push()
  buffer.scale(scale)
  // Centred on (80, 0), one of the squares that is there for the whole loop
  buffer.translate(shown / 2 - 80, shown / 2)
  drawPattern(buffer, progress, colors, shown, shown)
  buffer.pop()
  canvas.getContext('2d').drawImage(buffer.elt, 0, 0)
}

// Starts the pattern inside `container`. It shows one still frame until play() is called.
export function startPattern(p5, container, loopSeconds = LOOP_SECONDS) {
  let colors
  let playing = false
  let elapsed = 0   // milliseconds of animation shown so far
  let lastTime = 0

  const instance = new p5((p) => {
    p.setup = () => {
      p.pixelDensity(1)
      p.createCanvas(container.clientWidth, container.clientHeight)
      p.angleMode(p.DEGREES)
      p.rectMode(p.CENTER)
      p.noStroke()
      p.frameRate(FRAME_RATE)
      colors = readColors(p)
      if (!playing) p.noLoop()
    }

    p.draw = () => {
      if (playing) {
        const now = performance.now()
        elapsed += now - lastTime
        lastTime = now
      }
      const loop = loopSeconds * 1000
      const progress = (elapsed % loop) / loop

      drawPattern(p, progress, colors, p.width, p.height)
      for (const crop of crops) drawCrop(p, crop, progress, colors)
    }
  }, container)

  // Nothing to do before setup has run: it reads the size, colours and `playing` itself
  const ready = () => colors !== undefined

  // Resizing also redraws, so a still frame stays complete
  const resizer = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = container
    if (ready() && (clientWidth !== instance.width || clientHeight !== instance.height)) {
      instance.resizeCanvas(clientWidth, clientHeight)
    }
  })
  resizer.observe(container)

  // Follow the theme toggle
  const themeWatcher = new MutationObserver(() => {
    if (!ready()) return
    colors = readColors(instance)
    if (!playing) instance.redraw()
  })
  themeWatcher.observe(document.documentElement, { attributeFilter: ['data-theme'] })

  redrawStill = () => { if (ready() && !playing) instance.redraw() }

  return {
    play() {
      if (playing) return
      playing = true
      lastTime = performance.now()   // so time spent stopped doesn't count
      if (ready()) instance.loop()
    },
    stop() {
      playing = false
      if (ready()) instance.noLoop()
    },
    remove() {
      resizer.disconnect()
      themeWatcher.disconnect()
      redrawStill = () => {}
      for (const crop of crops) crop.buffer = null   // they belonged to this p5 instance
      instance.remove()
    },
  }
}
