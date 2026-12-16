# Adding the star cursor after the merge

The cursor is finished but not used anywhere yet. Do this once the redesign (the branches with `design.md`) and this branch are merged. I tried steps 1 and 2 on a scratch copy of `p5-sketches` at 3f7e468: it built, and the cursor worked.

New files:

- `src/components/StarCursor.jsx`: the trail and click ripple, with the settings at the top
- `src/styles/cursor.css`: the star images and where each one shows
- `cursor-test.html`: temporary test page

## 1. Add it to `src/App.jsx`

```jsx
import StarCursor from './components/StarCursor.jsx'
```

Then put it last, right after `<Footer />`:

```jsx
      <Footer />
      <StarCursor />
    </>
```

Nothing to add to `main.jsx`: the component loads `cursor.css` itself. No new packages. It follows the light/dark switch through `data-theme`, which the site already sets.

## 2. Leave the existing `cursor: pointer` rules alone

`cursor.css` already wins over them, wherever it loads.

It also wins over `cursor: grab` and `grabbing` on the footer folders, because they are links. They get the filled star. To bring the hands back, add this at the end of the `@media (hover: hover)` block in `cursor.css`:

```css
  :root a.folder[href] { cursor: grab; }
  :root a.folder-dragging[href] { cursor: grabbing; }
```

## 3. Update `design.md`

In section 7, Motion, replace this line:

> - The background is the one looping decoration. Everything else moves only in response to the visitor. No fade-in on scroll, parallax or custom cursor.

with these:

> - The background is the one looping decoration. Everything else moves only in response to the visitor. No fade-in on scroll or parallax.
> - The cursor is a four-point star, with an ink trail when it moves and a ripple of stars and halftone dots on each click. This is the only custom cursor. It uses only `--ink`, `--signal` and a thin black or white outline, and it fades by shrinking, not by going transparent. The trail is gone within 400ms and the ripple within 600ms.
> - The cursor never gets in the way: it is a real CSS cursor, its canvas ignores clicks, and it draws nothing while the mouse is still. Text fields keep the text cursor. Demos, sketches and videos keep their own. Touchscreens don't get it.

And replace:

> - With `prefers-reduced-motion`, changes happen instantly and the background is one still frame.

with:

> - With `prefers-reduced-motion`, changes happen instantly, the background is one still frame, and the star cursor has no trail or ripple.

## 4. Check it

Run `npm run dev -- --port 5175` and try, in both themes:

- moving fast over the name block, the pattern and the paper sheets
- links, buttons, the theme switch and dragging a footer folder
- moving into and out of each sketch and demo, including one that says "Paused, click to play"
- selecting text in a paragraph
- Safari and Firefox, if you can. Only Chrome has been tested. A browser that can't use SVG cursors shows its normal cursor, still with the trail and ripple.

## 5. Clean up

Delete `cursor-test.html`, and this file when you're done with it. The test page is not part of `npm run build`.

## Keep in step

The colours are written out in `cursor.css`, because cursor images can't read CSS variables. If `--ink` or `--signal` changes in `tokens.css`, change it there too, in both the images and the `--star-` values.
