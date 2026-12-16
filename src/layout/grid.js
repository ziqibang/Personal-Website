import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'

// The page grid. One unit is 40px, half of the pattern's 80px spacing (20px on phones).
//   wide:    30 columns, profile on the left and sections on the right
//   mid:     one column of sheets with the pattern at the sides
//   phone:   one column, edge to edge
// The same numbers are given to CSS as --u, --cols, --grid-left and [data-layout].
function measure() {
  const width = document.documentElement.clientWidth
  if (width >= 1200) return describe('wide', 40, 30, width)
  if (width >= 720) return describe('mid', 40, Math.min(22, Math.floor((width - 80) / 40)), width)
  return { layout: 'phone', u: 20, cols: Math.ceil(width / 20), left: 0 }
}

// The left edge lands on the pattern's own grid lines
function describe(layout, u, cols, width) {
  const spare = width - cols * u
  const left = Math.round(spare / 2 / u) * u
  return { layout, u, cols, left: left > spare ? 0 : left }
}

let grid
const listeners = new Set()
function update() {
  const next = measure()
  if (grid && Object.keys(next).every((key) => next[key] === grid[key])) return
  grid = next
  const page = document.documentElement
  page.dataset.layout = grid.layout
  page.style.setProperty('--u', `${grid.u}px`)
  page.style.setProperty('--cols', grid.cols)
  page.style.setProperty('--grid-left', `${grid.left}px`)
  listeners.forEach((listener) => listener())
}
update()
new ResizeObserver(update).observe(document.documentElement)

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useGrid() {
  return useSyncExternalStore(subscribe, () => grid)
}

// How many whole units tall an element is, rounded up, so shapes can follow its content
export function useRows() {
  const ref = useRef(null)
  const { u } = useGrid()
  const [rows, setRows] = useState(0)
  useLayoutEffect(() => {
    const read = () => setRows(Math.ceil((ref.current.offsetHeight - 1) / u))
    read()
    const observer = new ResizeObserver(read)
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [u])
  return [ref, rows]
}
