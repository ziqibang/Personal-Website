import { useLayoutEffect, useRef, useState } from 'react'

const STEP = 20   // size of the corner squares: a quarter of the pattern's spacing

// The outline of a w by h sheet whose corner breaks up into squares.
// It is worked out for the top right corner; `bottom` flips it.
function outline(w, h, bottom) {
  const point = (x, y) => `${x} ${bottom ? h - y : y}`
  const shape = (points) => `M${points.map(([x, y]) => point(x, y)).join('L')}Z`
  const square = (x, y) => shape([[x, y], [x + STEP, y], [x + STEP, y + STEP], [x, y + STEP]])
  return (
    shape([[0, 0], [w - 2 * STEP, 0], [w - 2 * STEP, STEP], [w - STEP, STEP], [w - STEP, 2 * STEP], [w, 2 * STEP], [w, h], [0, h]])
    + square(w - STEP, 0)
    + square(w - 2 * STEP, -STEP)
  )
}

// A section: a solid sheet with a thin outline, its title on a block in the top left corner,
// and one stepped corner on the right ('top' or 'bottom'). The steps stay inside the padding.
export default function Sheet({ id, title, corner, children }) {
  const ref = useRef(null)
  const [size, setSize] = useState(null)

  useLayoutEffect(() => {
    const read = () => {
      const { offsetWidth: w, offsetHeight: h } = ref.current
      setSize((old) => (old?.w === w && old.h === h ? old : { w, h }))
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <section id={id} className="sheet" ref={ref}>
      {size && (
        <svg className="sheet-shape" width={size.w} height={size.h} aria-hidden="true">
          <path transform="translate(0.5 0.5)" d={outline(size.w - 1, size.h - 1, corner === 'bottom')} />
        </svg>
      )}
      <h2 className="sheet-title">{title}</h2>
      <div className="sheet-body">{children}</div>
    </section>
  )
}
