import { useEffect, useRef } from 'react'
import { addCrop } from '../background/pattern.js'

const DOT = 5    // size of one halftone cell, in CSS pixels
const ZOOM = 1.6 // how much the pattern crop is enlarged

function fitToScreen(canvas) {
  canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio, 2))
}

// The photo in the theme's two pattern colours: the lighter the spot, the bigger the dot
function drawHalftone(canvas, photo) {
  fitToScreen(canvas)
  const cells = Math.round(canvas.clientWidth / DOT)
  const small = document.createElement('canvas')
  small.width = small.height = cells
  const reader = small.getContext('2d')
  const side = Math.min(photo.width, photo.height)
  reader.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, cells, cells)
  const pixels = reader.getImageData(0, 0, cells, cells).data

  const styles = getComputedStyle(document.documentElement)
  const pen = canvas.getContext('2d')
  const step = canvas.width / cells
  pen.fillStyle = styles.getPropertyValue('--pattern-blue')
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.fillStyle = styles.getPropertyValue('--pattern-white')
  pen.beginPath()
  for (let i = 0; i < cells * cells; i++) {
    const [r, g, b] = pixels.subarray(i * 4, i * 4 + 3)
    const light = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    const x = ((i % cells) + 0.5) * step
    const y = (Math.floor(i / cells) + 0.5) * step
    const radius = Math.sqrt(light) * step * 0.7
    pen.moveTo(x + radius, y)
    pen.arc(x, y, radius, 0, Math.PI * 2)
  }
  pen.fill()
}

// The square on the ID card. Shows profile.photo as a halftone, or the live pattern without one.
export default function Portrait({ photo, name }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!photo) return addCrop(canvas, ZOOM)

    const image = new Image()
    const draw = () => image.naturalWidth && drawHalftone(canvas, image)
    image.onload = draw
    image.src = photo
    const resizer = new ResizeObserver(draw)
    resizer.observe(canvas)
    const themeWatcher = new MutationObserver(draw)
    themeWatcher.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    return () => {
      image.onload = null
      resizer.disconnect()
      themeWatcher.disconnect()
    }
  }, [photo])

  return (
    <div className="portrait">
      <canvas ref={ref} {...(photo ? { role: 'img', 'aria-label': name } : { 'aria-hidden': true })} />
      <i /><i /><i /><i />
    </div>
  )
}
