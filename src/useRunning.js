import { useEffect, useRef, useState } from 'react'
import { onPageMove, visiblePart } from './visibility.js'

const percentVisible = (element) => Math.round(visiblePart(element) * 100)
function fromMiddle(element) {
  const { top, bottom } = element.getBoundingClientRect()
  return Math.abs((top + bottom) / 2 - window.innerHeight / 2)
}

// Chooses the one demo or sketch that may run. Both are found by their data-runs="<id>".
// Between sketches it is the most visible one; between demos, or a demo and a sketch, the one
// nearer the middle of the screen. Using a stopped one (see `use`) runs that one instead, until
// it is mostly scrolled away.
// Camera sketches aren't in this: they only run after a click (see App.jsx).
export default function useRunning() {
  const used = useRef(null)   // { id, least }: it keeps running while at least this much of it is visible
  const [chosen, setChosen] = useState(null)
  const [anyOnScreen, setAnyOnScreen] = useState(false)   // any demo, sketch or film, running or not

  function choose() {
    const inView = (selector) => [...document.querySelectorAll(selector)]
      .map((element) => ({ id: element.dataset.runs, visible: percentVisible(element), fromMiddle: fromMiddle(element) }))
      .filter(({ visible }) => visible > 0)
    const demos = inView('.preview-screen[data-runs]').sort((a, b) => a.fromMiddle - b.fromMiddle)
    // When two sketches are equally visible, the one nearer the middle runs
    const sketches = inView('.sketch-screen[data-runs]').sort((a, b) => b.visible - a.visible || a.fromMiddle - b.fromMiddle)

    const keep = [...demos, ...sketches].find(({ id, visible }) => id === used.current?.id && visible >= used.current.least)
    if (!keep) used.current = null
    const [best] = [demos[0], sketches[0]].filter(Boolean).sort((a, b) => a.fromMiddle - b.fromMiddle)
    setChosen((keep ?? best)?.id ?? null)

    const heavy = [...document.querySelectorAll('.preview-screen, .sketch-screen, .film-screen')]
    setAnyOnScreen(heavy.some((element) => visiblePart(element) > 0))
  }
  useEffect(() => onPageMove(choose), [])

  function use(id) {
    const element = document.querySelector(`[data-runs="${id}"]`)
    used.current = { id: String(id), least: Math.min(50, percentVisible(element)) }
    choose()
  }

  return { chosen, anyOnScreen, use }
}
