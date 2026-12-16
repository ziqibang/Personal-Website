import { useEffect, useState } from 'react'
import { profile } from '../data/content.js'

const NAME = profile.name
const CHINESE_NAME = '熊子琪'   // its font holds only these three characters (see layout.css)
const TYPING_TIME = 1200      // ms for the whole name
const CHINESE_PAUSE = 150     // ms between the last letter and the Chinese name
const FONT_WAIT = 600         // ms to wait for the font, at most

// When each letter appears, in ms from the start: slightly uneven, with the last one at TYPING_TIME
function letterTimes() {
  const weights = [...NAME].map((letter) => (letter === ' ' ? 1 : 0.6) + Math.random() * 0.8)
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let sum = 0
  return weights.map((weight) => ((sum += weight) / total) * TYPING_TIME)
}

// My name across the top of the page. The end of it runs onto a second block,
// where a copy of the text (in data-text) is painted in the inverted colours.
// It types itself once per page load. The heading always holds both full names, so nothing moves
// and screen readers get them straight away: only the painted copies are typed.
export default function NameBlock() {
  const [typed, setTyped] = useState(() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches ? NAME.length : 0)
  const [done, setDone] = useState(typed === NAME.length)   // the Chinese name is showing too

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer
    let cancelled = false
    const times = letterTimes()

    // Timed from the start, so a busy browser's small delays don't add up, but never two letters at once
    function typeNext(count, start) {
      timer = setTimeout(() => {
        setTyped(count)
        if (count < NAME.length) typeNext(count + 1, start)
        else timer = setTimeout(() => setDone(true), CHINESE_PAUSE)
      }, Math.max(40, start + times[count - 1] - performance.now()))
    }

    const fontReady = document.fonts.load('800 1em "JetBrains Mono"', NAME).catch(() => {})
    const waitedEnough = new Promise((resolve) => setTimeout(resolve, FONT_WAIT))
    Promise.race([fontReady, waitedEnough]).then(() => { if (!cancelled) typeNext(1, performance.now()) })

    return () => { cancelled = true; clearTimeout(timer) }
  }, [])

  // Where the cursor is while typing. It ends after the Chinese name. On phones the second word is on its own line.
  const secondWord = NAME.indexOf(' ') + 1
  const onSecondLine = typed > secondWord
  const cursor = {
    '--column': typed,
    '--phone-column': onSecondLine ? typed - secondWord : typed,
    '--lines-up': onSecondLine ? 0 : 1,
  }
  // The colours swap inside the second to last letter
  const onInverted = typed >= NAME.length - 1
  const cursorClass = done ? 'name-cursor name-cursor-end' : onInverted ? 'name-cursor name-cursor-inverted' : 'name-cursor'

  return (
    <div className="name-block">
      <div className="name-block-inner">
        <h1 className={done ? 'name' : 'name name-typing'} data-text={NAME.slice(0, typed)}>
          {NAME} <span className="name-chinese" lang="zh">{CHINESE_NAME}</span>
          <span className={cursorClass} style={cursor} aria-hidden="true" />
        </h1>
      </div>
    </div>
  )
}
