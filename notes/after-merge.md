# After the merge: add the film

Written against the merged commit `3f7e468` on `p5-sketches`. If a "replace" block isn't found, the file has changed since then, so make the same change by hand.

Wait until the other session has finished.

## 1. Bring over the new files

Copy or merge these into the merged site. They don't overlap with any existing file.

- `src/components/Film.jsx`
- `src/styles/film.css`
- `src/data/film.js`
- `public/film/`, if you have added a still

Don't bring over `film-test.html`.

## 2. Load the styles

In `src/main.jsx`, replace:

```jsx
import './styles/sections.css'
```

with:

```jsx
import './styles/sections.css'
import './styles/film.css'
```

## 3. Rename "Sketches" to "Creative work" and put the film first

This changes the title, the navigation and the link (`#sketches` becomes `#creative-work`). The names `Sketches.jsx`, `sketches` in `content.js` and `public/sketches/` stay, because they really are about the sketches and visitors never see them.

In `src/components/Navbar.jsx`, replace:

```jsx
'projects', 'sketches', 'honors']
```

with:

```jsx
'projects', 'creative-work', 'honors']
```

In `src/components/Navbar.jsx`, replace:

```jsx
                {id[0].toUpperCase() + id.slice(1)}
```

with:

```jsx
                {(id[0].toUpperCase() + id.slice(1)).replace('-', ' ')}
```

In `src/components/Sketches.jsx`, replace:

```jsx
    <section id="sketches" className="section">
      <h2 className="section-title">Sketches</h2>
      <p>Creative coding in p5.js.</p>
```

with:

```jsx
    <section id="creative-work" className="section">
      <h2 className="section-title">Creative work</h2>
      <Film />
      <p>Creative coding in p5.js.</p>
```

In `src/components/Sketches.jsx`, replace:

```jsx
import Sketch from './Sketch.jsx'
```

with:

```jsx
import Film from './Film.jsx'
import Sketch from './Sketch.jsx'
```

In `src/styles/sections.css`, replace:

```css
/* ---------- Sketches ---------- */
/* Only the sheet and its title are restyled here. The sketches keep their own text size. */
#sketches { font-size: 1rem; }
```

with:

```css
/* ---------- Creative work ---------- */
/* Only the sheet and its title are restyled here. The sketches keep their own text size. */
#creative-work { font-size: 1rem; }
```

In `design.md`, replace:

```md
not part of the Sketches section.)
```

with:

```md
not part of the Creative work section.)
```

In `design.md`, replace:

```md
### Sketches
```

with:

```md
### Creative work
The short film comes first, at full column width in 16:9. It loads from YouTube only after a click. The background, sketches and project demos pause while it plays. The p5.js sketches follow below a rule.

```

## 4. Pause everything else while the film plays

`Film.jsx` sends two events on `window`: `film-start` when the film starts, and `film-stop` when it pauses, ends or is removed.

In `src/App.jsx`, replace:

```jsx
import { useState } from 'react'
```

with:

```jsx
import { useEffect, useState } from 'react'
```

In `src/App.jsx`, replace:

```jsx
  const [cameraSketch, setCameraSketch] = useState(null)
```

with:

```jsx
  const [cameraSketch, setCameraSketch] = useState(null)

  // While the film plays, the background, sketches and demos pause. Starting it also turns off the camera.
  const [filmPlaying, setFilmPlaying] = useState(false)
  useEffect(() => {
    const start = () => { setFilmPlaying(true); setCameraSketch(null) }
    const stop = () => setFilmPlaying(false)
    window.addEventListener('film-start', start)
    window.addEventListener('film-stop', stop)
    return () => {
      window.removeEventListener('film-start', start)
      window.removeEventListener('film-stop', stop)
    }
  }, [])
```

In `src/App.jsx`, replace:

```jsx
      <Background playing={!paused && !reducedMotion} />
```

with:

```jsx
      <Background playing={!paused && !reducedMotion && !filmPlaying} />
```

In `src/App.jsx`, replace:

```jsx
          <Projects paused={cameraSketch !== null} />
          <Sketches cameraSketch={cameraSketch}
```

with:

```jsx
          <Projects paused={cameraSketch !== null || filmPlaying} />
          <Sketches filmPlaying={filmPlaying} cameraSketch={cameraSketch}
```

In `src/components/Sketches.jsx`, replace:

```jsx
export default function Sketches({ cameraSketch, setCameraSketch }) {
```

with:

```jsx
export default function Sketches({ filmPlaying, cameraSketch, setCameraSketch }) {
```

In `src/components/Sketches.jsx`, replace:

```jsx
  const running = cameraSketch ?? mostVisible
```

with:

```jsx
  const running = cameraSketch ?? (filmPlaying ? null : mostVisible)
```

OurHouse already pauses through `paused`. CMU Fence doesn't yet, so give it the same treatment: its picture shows while it is paused, and it keeps its state.

In `src/components/ProjectCard.jsx`, replace:

```jsx
<CmuFencePreview />
```

with:

```jsx
<CmuFencePreview paused={paused} />
```

In `src/components/CmuFencePreview.jsx`, replace:

```jsx
export default function CmuFencePreview() {
```

with:

```jsx
export default function CmuFencePreview({ paused }) {
```

In `src/components/CmuFencePreview.jsx`, replace:

```jsx
            style={{ width: APP_WIDTH, height: APP_HEIGHT, transform: `scale(${scale})` }}
```

with:

```jsx
            style={{ width: APP_WIDTH, height: APP_HEIGHT, transform: `scale(${scale})`, display: paused ? 'none' : 'block' }}
```

## 5. Fill in the details

In `src/data/film.js`, add the title, year, role, description and credits. Anything left blank isn't shown. For a still, put a 16:9 picture in `public/film/` (1440 by 810, under about 200 KB) and set `still` to its path, such as `/film/still.jpg`.

## 6. Delete the test page

Delete `film-test.html` from `Personal-Website-2`, and from the merged site if it got there. Then delete this file.

## 7. Check

- The navigation says "05 Creative work" and jumps to the section. On a temporary copy it fit at 1001, 1230 and 1280px wide.
- Play the film: the background stops, the sketches freeze and both demos show their pictures.
- Pause it, then let it play to the end: everything starts again each time, unless the visitor had paused the background.
- Drag the film's progress bar, and try the film on a real phone. Some phones need a second tap to play with sound.
- Run a production build.
