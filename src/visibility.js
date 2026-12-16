// How much of an element is on screen, from 0 to 1.
// Something taller than the window counts as fully visible when it fills the window.
export function visiblePart(element) {
  const { top, bottom, height } = element.getBoundingClientRect()
  const shown = Math.min(bottom, window.innerHeight) - Math.max(top, 0)
  return Math.max(0, shown) / Math.min(height, window.innerHeight) || 0
}

// Calls `callback` at the start and whenever the page scrolls or changes size, at most once
// per frame. Returns a function that stops it.
export function onPageMove(callback) {
  let frame = 0
  const update = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0
      callback()
    })
  }
  const observer = new ResizeObserver(update)
  observer.observe(document.body)
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('scroll', update)
    window.removeEventListener('resize', update)
  }
}
