import { useGrid } from './grid.js'

// A flat shape made of grid squares, drawn behind the content it belongs to.
// rects and windows are lists of [x, y, width, height] in grid units.
// Each window is a real hole: the live pattern shows through it.
// Rects must not overlap where there is a window, or the hole fills in.
const solid = ([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`
const hole = ([x, y, w, h]) => `M${x} ${y}v${h}h${w}v${-h}z`

const FRAME = 0.25    // how far the outline sits outside the hole
const HANDLE = 0.2

function Frame({ window: [x, y, w, h] }) {
  const line = 1 / useGrid().u   // one pixel
  const [left, top, right, bottom] = [x - FRAME, y - FRAME, x + w + FRAME, y + h + FRAME]
  return (
    <>
      <path className="shape-frame" d={solid([left, top, right - left, bottom - top]) + hole([left + line, top + line, right - left - 2 * line, bottom - top - 2 * line])} />
      {[[left, top], [right, top], [left, bottom], [right, bottom]].map(([cx, cy]) => (
        <rect key={`${cx} ${cy}`} className="shape-handle" x={cx - HANDLE / 2} y={cy - HANDLE / 2} width={HANDLE} height={HANDLE} />
      ))}
    </>
  )
}

export default function Shape({ rects, windows = [], color }) {
  return (
    <svg className="shape" viewBox="0 0 1 1" aria-hidden="true" style={{ color }}>
      <path d={rects.map(solid).join('') + windows.map(hole).join('')} />
      {windows.map((item) => <Frame key={item.join()} window={item} />)}
    </svg>
  )
}
