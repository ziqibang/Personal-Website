import { useEffect, useRef } from 'react'
import { addCrop } from '../background/pattern.js'

const DOTS = 100 // halftone dots across the photo
const ZOOM = 1.6 // how much the pattern crop is enlarged

function fitToScreen(canvas) {
  canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio, 3))
}

// The photo in the theme's two pattern colours: the lighter the spot, the bigger the dot
function drawHalftone(canvas, photo) {
  fitToScreen(canvas)
  const cells = DOTS
  const small = document.createElement('canvas')
  small.width = small.height = cells
  const reader = small.getContext('2d')
  reader.imageSmoothingQuality = 'high'
  const { naturalWidth: width, naturalHeight: height } = photo
  const side = Math.min(width, height)
  reader.drawImage(photo, (width - side) / 2, (height - side) / 2, side, side, 0, 0, cells, cells)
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

// The framed square on the profile. My photo, with its halftone exactly on top:
// the CSS fades the halftone out on hover, and hides it on touchscreens.
// Without a photo it shows the live pattern.
export default function Portrait({ photo, name }) {
  const canvasRef = useRef(null)
  const photoRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!photo) return addCrop(canvas, ZOOM)

    const image = photoRef.current
    const draw = () => image.naturalWidth && canvas.clientWidth && drawHalftone(canvas, image)
    draw()
    image.addEventListener('load', draw)
    const resizer = new ResizeObserver(draw)
    resizer.observe(canvas)
    const themeWatcher = new MutationObserver(draw)
    themeWatcher.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    return () => {
      image.removeEventListener('load', draw)
      resizer.disconnect()
      themeWatcher.disconnect()
    }
  }, [photo])

  return (
    <div className="portrait">
      {photo && <img ref={photoRef} src={photo} alt={`Portrait of ${name}`} />}
      <canvas ref={canvasRef} className={photo ? 'portrait-halftone' : undefined} aria-hidden="true" />
      <i /><i /><i /><i />
    </div>
  )
}
