// Connects a sketch to the page it is on (see src/components/Sketch.jsx).
// The page says when to pause; the sketch says when it has started and when it is pressed.
(() => {
  let pause = true // a new sketch only draws its first picture until the page says otherwise
  let started = false
  const tell = (sketch) => parent.postMessage({ sketch }, '*')

  addEventListener('message', (event) => {
    if (event.source === parent && typeof event.data?.pause === 'boolean') pause = event.data.pause
  })
  addEventListener('pointerdown', () => tell('pressed'), true)

  // Switching at most once per frame: p5 runs two draw loops if loop() follows noLoop() too quickly
  function check() {
    if (window.frameCount > 0) {
      if (!started) tell('started')
      started = true
      if (pause === isLooping()) pause ? noLoop() : loop()
    }
    requestAnimationFrame(check)
  }
  if (parent !== window) check()
})()
