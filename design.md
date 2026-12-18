# Design: The Working Index

A restyle of my personal website. It keeps the Google Scholar style layout and gives it the character of a well-kept filing system.

**The idea:** a Scholar profile is an index. This site is that index as a physical and digital object: ruled sheets, file tabs, counted dividers, marked-up words.

**The balance:** the structure is professional and the details are experimental. Someone should be able to find my papers, projects and contact details in ten seconds without noticing the experiments. Someone who stays should keep finding them.

**The rule:** one loud moment, which is my name. Everything below it is calm, and text always wins over pattern.

## 1. What stays the same

- The reading order of the Scholar-like layout: profile on the left, a main column of sections on the right, with the same section order and navigation links.
- Research as a scannable list: title, authors, venue, year. Not cards.
- All my existing text, links, dates and credits. The profile photo, if there is one.
- The light/dark toggle.
- The OurHouse demo. Restyle only the frame around it, never the app inside.
- How the sketches run. They stay live on the page with only the canvas visible. (The background in section 6 is a separate copy of one sketch, not part of the Creative work section.)

Use only content that already exists in the repo. Do not invent statistics, skill bars, job titles, clients, testimonials or certifications. If a design element has no real content to fill it, leave it out.

## 2. What each reference contributes

Each reference has one job. Do not blend all four everywhere.

| Reference | Take from it | Where it goes |
|---|---|---|
| Blue and lime developer portfolio | Thin black rules, mono headings, numbered sections, flat blocks of colour | The base system, across the whole site |
| File drawer with tabs | Trapezoid tabs, black divider tabs with a label and a count | Research year dividers, the profile card |
| Scattered yellow pixel folders | Draggable desktop folders, with one black folder that matters | The footer only |
| Orange, black and yellow word grid | Words as marked blocks, set in loose columns | Dark theme colours, text highlights |

These are references for mood and structure. Draw everything from scratch. Do not copy their illustrations, logos, icons or text, including the isometric building, the smiling mascot and the passage in the word grid.

A second set of four collage and poster references gave the inverted name block, the stepped corners, and the framed crop with corner handles. Nothing else is taken from them.

## 3. Colour

The two themes are two moods of the same index. Light is cobalt and lime on paper. Dark is orange and yellow on black.

```css
:root {
  --paper: #F4F4F1;
  --surface: #FFFFFF;
  --ink: #0A0A0A;
  --muted: #3D3D38;
  --rule: #0A0A0A;
  --rule-soft: #C9C9C2;
  --accent: #0B2BF0;
  --on-accent: #FFFFFF;
  --signal: #D6F53F;
  --on-signal: #0A0A0A;
}

/* Use the selector the existing theme toggle already sets */
[data-theme='dark'] {
  --paper: #0A0A0A;
  --surface: #151311;
  --ink: #F3EFE6;
  --muted: #C9C3B8;
  --rule: #F3EFE6;
  --rule-soft: #35302B;
  --accent: #FF4A12;
  --on-accent: #0A0A0A;
  --signal: #FFE84A;
  --on-signal: #0A0A0A;
}
```

Rules:

- `--accent` is for links, the current nav item, primary buttons, the name block and the profile card.
- `--sheet` is the colour of every section sheet, the same as `--surface`.
- Section titles are `--sheet` text on an `--ink` block.
- `--signal` means "open", "selected" or "marked". It is always a background with `--on-signal` text. Never use it as text on light paper, where it is unreadable (1.1:1).
- Key phrases in the About text and in project, sketch and film descriptions are marked with `--signal`. Use one or two highlights per piece, a few words each, for what makes it special or how to use it. They are flat and still, with no bold, animation or hover effect, so they aren't mistaken for links.
- In dark mode, never put yellow text on orange (2.7:1). Use black text on orange.
- Behind body text there is only `--sheet`, or `--accent` on the profile card.
- The animated background is not limited this way. In light it is `--accent` and white, so it is mostly blue. In dark it is `--paper` and `--accent`, so it is mostly black.
- Text and controls sit on a solid colour, never directly on the background.
- No gradients, transparency effects or extra colours. The one exception is the star, as the cursor and the favicon: it has a white-to-blue gradient, or white-to-orange in dark mode (see section 7). The favicon stays blue.

All text pairs above have been checked on `--paper` and `--surface` and are at least 5.5:1. Secondary text (`--muted`) is at least 10:1.

## 4. Type

Two families, self-hosted:

- **JetBrains Mono** for the name, section headings, navigation, tabs, years, counts, tags and buttons.
- **IBM Plex Sans** for everything people read: bio, paper titles, abstracts, descriptions.

The one addition is **Noto Sans SC Bold**, self-hosted with only the three characters 熊子琪 and used only in the name block.

| Use | Font | Size / line height | Weight |
|---|---|---|---|
| Name | Mono | about 155px on one line, about 100px on two lines on phones | 800 |
| Chinese name | Noto Sans SC | 28% of the name | 700 |
| Section title | Mono | 44px (32px on phones) / 1.0 | 800 |
| Paper, position or project title | Sans | 1.25rem / 1.35 | 600 |
| Body | Sans | 17px / 1.6 | 400 |
| Authors, lab names, venue | Sans | 16px / 1.5 | 400 |
| Dates | Mono | 15px / 1.3 | 500 |
| Nav | Mono | 14px / 1.3 | 500 |
| Tabs, tags, small labels | Mono | 13px / 1.3 | 500 |

- Keep text in sentence case. No all-caps paragraphs or letter-spaced labels.
- Keep body lines to about 70 characters at most (`--measure`).
- Use tabular numbers for years and counts so they line up.

## 5. Shape and spacing

- Spacing comes from a 4px base: 4, 8, 12, 16, 24, 32, 48, 72.
- Rules inside a section are 1px, `--rule` or `--rule-soft`.
- Corners are square. The only exception is the shoulder of a file tab, about 6px.
- No drop shadows or blur.

**Layout**

- The name block runs across the top. Below it are two columns: a narrow profile (320px) on the left that stays visible while scrolling, and the sections on the right. Everything shares the same left and right edges, at most 1160px wide.
- The background shows only in the side margins and the gaps: 40px on desktop, 20px on phones.

**Sheets**

- Each section is a solid `--sheet` rectangle with straight sides and a thin `--rule` outline: 1px in light, 2px in dark, where black sits on black.
- The top right corner of each sheet breaks into a few 20px squares, away from text. Always the same corner, so two never meet in a gap. No other jagged edges.
- At least 32px of padding on every side of the text (40px on desktop).
- Titles are horizontal, in one colour on one solid block, attached to the top left corner of the sheet. No vertical, cropped or inverted titles. Only my name inverts.
- The test: in a blurred screenshot, every sheet's outline and title block should still be obvious.

**The file tab** is the one signature shape. It is a trapezoid with sloped sides and slightly rounded shoulders, sitting on a rule that runs the full width of the column. Build it once as an inline SVG or CSS component and reuse it. Keep the 1px outline crisp at every width, and don't let the text stretch with the shape.

- Outlined tab: an item.
- Black tab (ink background, paper text): a divider with a count.
- Signal tab: the open item.

## 6. Sections

### Background
My "figure_ground_reversal" p5.js sketch, running as a fixed, full-window canvas behind the whole site.

- The shapes, rotation, transitions and 80px spacing are the original ones. Do not restyle them.
- It runs in p5 instance mode with the self-hosted p5 that the sketches use, loaded after the page content.
- Speed comes from elapsed time, so it is the same on every screen. The loop length is one setting, `LOOP_SECONDS` in `src/background/pattern.js`, 30 seconds.
- `pixelDensity(1)`, and no drawing while the browser tab is hidden.
- It ignores clicks, is hidden from screen readers, and has no keyboard shortcuts or downloads.
- A small "Pause background" button in the navigation stops it, and the choice is remembered. On narrow screens the button shows only its icon.

### Navigation
A solid `--sheet` bar with a `--rule` line under it and mono links. The current section is a solid accent block. Number the links only if the numbers match the order of sections on the page. Keep it visible while scrolling. It must not cover a heading after a link is clicked.

### Name
The one loud moment. A large `--accent` block across the top with my name on one line (two on phones).

- The end of the name runs onto a second solid block, where its colours swap exactly at the edge, inside the "n".
- The name types itself once per page load, in about 1.2 seconds, with a short cursor block moving along. Then 熊子琪 appears after it on the same baseline, at 28% of its size, or below the name on phones. The cursor ends after 熊子琪, blinks three times, then stays solid. The space is reserved from the start.
- 熊子琪 is part of the page's one main heading and marked `lang="zh"`. Screen readers get both full names straight away, not letter by letter.
- An 8px `--paper` border and an outline separate it from the pattern.

### Profile
A solid `--accent` card with `--on-accent` text and the same 8px `--paper` border. Its folder tab holds the school link.

- It stays visible while scrolling on desktop, so my email is always on screen. It must fit in a 1280 by 600 window without scrolling, so the name gets smaller on short screens.
- The framed square holds my photo, about 160px wide on desktop and smaller on short screens and phones. It shows as a two-colour halftone and crossfades to the plain photo on hover, in 200ms and without moving. Touchscreens (`hover: none`) always show the plain photo. The halftone must be fine enough to recognize my face. Without a photo, the square shows a live crop of the pattern.
- Contact details are plain, labelled links.

### About
My real bio in readable body text, then two columns: Interests on the left, Languages and then Tools on the right, each under a small black file tab. On phones they stack in that order. Interests are a list with small square `--accent` bullets. No word field, windows or connecting lines.

### Research
This is the most important section and the most restrained.

- One list, newest first, with no year dividers.
- Each paper is a Scholar-style row: linked title, then authors with my name in bold, then venue, with the year aligned right.
- On hover or keyboard focus, the title gets a `--signal` highlight that wipes in from the left in about 150ms.
- If a paper has an abstract or links in the data, the row can expand in place to show them.
- If there are only a few papers, don't pad the section out.

### Teaching and Honors
Plain ruled rows with the year in mono on one side. No tabs or special effects. These sections give the eye a rest.

### Projects
Plain stacked projects, separated by a rule. Each has a title, description, tags and, where there is one, a live preview in a thin square frame at full column width.

- Two or more projects with large previews stack cleanly.
- The styling is CSS only, because another session is changing the markup.
- Skip the file tabs for now.

### Creative work
The short film comes first, at full column width in 16:9. It loads from YouTube only after a click. The background, sketches and project demos pause while it plays. The p5.js sketches follow below a rule.

**Do not edit the sketch files in this session.** Another session is working on them. They will pick up the new colours and fonts through shared variables. After the two branches are merged, style them like this: canvas first at full column width, a mono title and one line of description below, then the credit in small text. No window frame, title bar or border around the canvas.

### Footer: the desktop
A short, calm area on a solid `--sheet` background, with one draggable pixel folder for each real link: GitHub, OpenProcessing and email.

- Email is the one that stands out: black in light, cream in dark. The others are `--signal`.
- They start loosely arranged and not overlapping, with every label readable.
- A click opens the link and a drag only moves the folder. It can't leave the footer.
- They are real links that work with a keyboard. Dragging is optional.

### Theme
The first visit follows the system setting. After that the visitor's choice is remembered. A small script in `index.html` sets it before anything is drawn, so the wrong theme never flashes.

## 7. Motion

- Tabs, highlights and opening files take 120 to 220ms with an ease-out curve.
- The background is the one looping decoration. The name types itself once per page load, or shows finished straight away with `prefers-reduced-motion`. Everything else moves only in response to the visitor. No fade-in on scroll or parallax.
- The cursor is a 48px four-point star: a white-to-`--accent` gradient (white in the centre, `--accent` at the points), an `--accent` inner outline and a white outer outline, so it is blue in light and orange in dark. Near the edge of the window it switches to a 32px copy. This is the only custom cursor.
- Over links and buttons, the star keeps its size and outlines, but its fill is solid `--signal`, so that colour follows the theme.
- An ink trail follows the star when it moves, and each click makes a ripple of stars and halftone dots. Both are solid `--accent` with a thin white edge. They fade by shrinking, not by going transparent. The trail is gone within 400ms and the ripple within 600ms.
- The favicon (`public/favicon.svg`) is the light theme's star. Its colours, and the ones in `cursor.css`, are written out by hand, so change them there too if either theme's `--accent` or `--signal` changes.
- The cursor never gets in the way: it is a real CSS cursor, its canvas ignores clicks, and it draws nothing while the mouse is still. Text fields keep the text cursor. Demos, sketches and videos keep their own. Touchscreens don't get it.
- With `prefers-reduced-motion`, changes happen instantly, the background is one still frame, and the star cursor has no trail or ripple.

## 8. Phones

- One column: the name, the profile, then the sections.
- Sheets keep an 8px margin so their outlines show at the sides, with 20px gaps and 32px of padding.
- Section titles are 32px.
- Navigation scrolls sideways or collapses, with touch targets at least 44px tall.
- Footer folders sit in a simple grid with no dragging, so they don't interfere with scrolling.
- Nothing scrolls sideways at 360px wide, apart from the navigation.

## 9. Accessibility

- Text contrast is at least 4.5:1, and control outlines that carry meaning are at least 3:1.
- Every interactive element has a visible focus outline: 2px `--accent`, offset by 2px.
- Expanding papers are real buttons with `aria-expanded`.
- Colour is never the only sign that something is open or selected.
- Headings stay in order, and the page reads correctly with CSS turned off.

## 10. What to avoid

- Fake window controls, terminals, chatbots, progress bars or stat counters.
- Barcodes, stickers and filler text. Every word is real content.
- Isometric illustrations, dot grids, plus signs and other filler decoration. The background is the only pattern.
- Cards inside the section sheets, or rounded corners and shadows on the sheets.
- Jagged sheet sides, and vertical, cropped or inverted section titles.
- Transparent or blurred sheets over the background.
- Using the tab or folder ideas outside their assigned sections.
- Making anyone solve a puzzle to reach a paper, project or email address.

## 11. Build order

Keep the changes easy to merge with the sketches branch.

1. **Look first.** Read the current components, styles and content, and take screenshots of the existing site in both themes. List anything in this document that doesn't fit what's really there.
2. **Foundation.** Put colours, fonts and spacing in a new `src/styles/tokens.css`. Put new component styles in their own files instead of rewriting `index.css`. Map the existing colour variables to the new ones so untouched sections still work.
3. **First look.** Restyle the navigation, profile and Research section only. **Stop and show me screenshots** in both themes, on desktop and phone.
4. **After I approve:** About, Teaching and Honors, then Projects, then the footer.
5. **Check.** Run a production build. Review at 360, 768, 1280 and 1600px in both themes, and go through the page using only the keyboard. Confirm the OurHouse preview and full demo still work.

It is finished when someone can find my email and current research role in five seconds, and a designer remembers the site the next day.