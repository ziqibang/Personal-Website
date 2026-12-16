// The site's background: Abby's "figure_ground_reversal" sketch, in p5 instance mode.
// The shapes, rotation and transitions are the original ones. What changed is around them:
// progress comes from elapsed time instead of frameCount, the canvas fills its container,
// the two colours come from the theme, and the save-a-GIF key is gone.

// How long one full loop takes. This is the only speed setting.
export const LOOP_SECONDS = 20

// Reads the two colours set in styles/background.css
function readColors(p) {
  const styles = getComputedStyle(document.documentElement)
  const read = (name) => p.color(styles.getPropertyValue(name).trim())
  return { blue: read('--pattern-blue'), white: read('--pattern-white') }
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
      p.frameRate(60)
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

      let spacing = 80
      let bgColor, squareColor, offset
      let currentRotation, xShift = 0, holeSize = 0
      let sOdd, sEven

      if (progress < 0.5) {
        // --- BRANCH A: 0% to 50% ---
        bgColor = colors.white
        squareColor = colors.blue
        offset = 0

        let tFirst = progress * 2
        let virtualTime = progress * 5000   // sets the angle, not the speed
        currentRotation = virtualTime / 18.5

        sOdd = p.lerp(30, 70, tFirst)
        sEven = p.lerp(110, 70, tFirst)
      } else {
        // --- BRANCH B: 50% to 100% ---
        bgColor = colors.blue
        squareColor = colors.white
        offset = spacing / 2

        let t = p.map(progress, 0.5, 1, 0, 1)

        currentRotation = p.lerp(135.1, 0, t)
        xShift = p.lerp(0, -20, t)
        holeSize = p.lerp(0, 30, t)
      }

      p.background(bgColor)

      let rowIndex = 0
      for (let row = -spacing; row < p.height + spacing; row += spacing) {
        let colIndex = 0
        for (let col = -spacing; col < p.width + spacing; col += spacing) {
          p.push()
          if (progress < 0.5) {
            let isOdd = (rowIndex + colIndex) % 2 === 1
            let size = isOdd ? sOdd : sEven
            let radius = isOdd ? 15 : 0
            p.translate(col + offset, row + offset)
            p.rotate(currentRotation)
            p.fill(squareColor)
            p.rect(0, 0, size, size, radius)
          } else {
            let t = p.map(progress, 0.5, 1, 0, 1)
            let shouldDisappear = (rowIndex % 2 === 0 && colIndex % 2 === 0) || (rowIndex % 2 !== 0 && colIndex % 2 !== 0)

            let size = shouldDisappear ? p.lerp(45, 0, t) : p.lerp(45, 50, t)

            p.translate(col + offset + xShift + xShift, row + offset + xShift + xShift)
            p.rotate(currentRotation)

            if (size > 0) {
              p.fill(squareColor)
              p.rect(0, 0, size, size)
              if (holeSize > 0) {
                p.fill(bgColor)
                p.rect(0, 0, holeSize, holeSize, holeSize / 2)
              }
            }
          }
          p.pop()
          colIndex++
        }
        rowIndex++
      }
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
      instance.remove()
    },
  }
}
