# Design: The Working Index

A restyle of my personal website. It keeps the Google Scholar style layout and gives it the character of a well-kept filing system.

**The idea:** a Scholar profile is an index. This site is that index as a physical and digital object: ruled sheets, file tabs, counted dividers, marked-up words.

**The balance:** the structure is professional and the details are experimental. Someone should be able to find my papers, projects and contact details in ten seconds without noticing the experiments. Someone who stays should keep finding them.

## 1. What stays the same

- The current Scholar-like layout: profile information beside a main column of sections, with the same section order and navigation links.
- Research as a scannable list: title, authors, venue, year. Not cards.
- All my existing text, links, dates and credits. The profile photo, if there is one.
- The light/dark toggle.
- The OurHouse demo. Restyle only the frame around it, never the app inside.
- How the sketches run. They stay live on the page with only the canvas visible. (The background in section 6 is a separate copy of one sketch, not part of the Sketches section.)

Use only content that already exists in the repo. Do not invent statistics, skill bars, job titles, clients, testimonials or certifications. If a design element has no real content to fill it, leave it out.

## 2. What each reference contributes

Each reference has one job. Do not blend all four everywhere.

| Reference | Take from it | Where it goes |
|---|---|---|
| Blue and lime developer portfolio | Thin black rules, mono headings, numbered sections, flat blocks of colour | The base system, across the whole site |
| File drawer with tabs | Trapezoid tabs, black divider tabs with a label and a count | Research year dividers, Projects |
| Scattered yellow pixel folders | Draggable desktop folders, with one black folder that matters | The footer only |
| Orange, black and yellow word grid | Words as marked blocks, set in loose columns | Dark theme colours, one word field in About, text highlights |

These are references for mood and structure. Draw everything from scratch. Do not copy their illustrations, logos, icons or text, including the isometric building, the smiling mascot and the passage in the word grid.

## 3. Colour

The two themes are two moods of the same index. Light is cobalt and lime on paper. Dark is orange and yellow on black.

```css
:root {
  --paper: #F4F4F1;
  --surface: #FFFFFF;
  --ink: #0A0A0A;
  --muted: #55554F;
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
  --muted: #A8A299;
  --rule: #6B645B;
  --rule-soft: #35302B;
  --accent: #FF4A12;
  --on-accent: #0A0A0A;
  --signal: #FFE84A;
  --on-signal: #0A0A0A;
}
```

Rules:

- `--accent` is for links, the current nav item and primary buttons.
- `--signal` means "open", "selected" or "marked". It is always a background with `--on-signal` text. Never use it as text on light paper, where it is unreadable (1.1:1).
- In dark mode, never put yellow text on orange (2.7:1). Use black text on orange.
- Inside the sheets, most of the area is surface and ink. Accent and signal together should cover roughly a tenth of a sheet. The footer is the exception.
- The animated background is not limited this way. In light it is `--accent` and white, so it is mostly blue. In dark it is `--paper` and `--accent`, so it is mostly black.
- Text and controls sit on `--surface`, never directly on the background.
- No gradients, transparency effects or extra colours.

All text pairs above have been checked on both `--paper` and `--surface` and are at least 5.5:1. `--rule` on `--surface` is at least 3.1:1.

## 4. Type

Two families, self-hosted:

- **JetBrains Mono** for the name, section headings, navigation, tabs, years, counts, tags and buttons.
- **IBM Plex Sans** for everything people read: bio, paper titles, abstracts, descriptions.

| Use | Font | Size / line height | Weight |
|---|---|---|---|
| Name | Mono | clamp(2rem, 5vw, 3.5rem) / 1.0 | 800 |
| Section heading | Mono | 1.5rem / 1.15 | 700 |
| Paper or project title | Sans | 1.125rem / 1.35 | 600 |
| Body | Sans | 1rem / 1.6 | 400 |
| Authors, venue, captions | Sans | 0.875rem / 1.5 | 400 |
| Tabs, tags, nav, years | Mono | 0.8125rem / 1.3 | 500 |

- Keep text in sentence case. No all-caps paragraphs or letter-spaced labels.
- Keep body lines under about 70 characters.
- Use tabular numbers for years and counts so they line up.

## 5. Shape and spacing

- Spacing comes from a 4px base: 4, 8, 12, 16, 24, 32, 48, 72.
- Main rules are 1px `--rule`. Dividers inside a section are 1px `--rule-soft`.
- Corners are square. The only exception is the shoulder of a file tab, about 6px.
- No drop shadows or blur. Depth comes from overlap and ruled edges.
- The navigation, profile, footer and every section sit on solid, opaque `--surface` sheets with 1px `--rule` borders, so the background never runs behind text.
- Leave 40px between sheets on desktop (32 to 48px is the allowed range), 32px in the one-column tablet layout and 24px on phones. The background shows in these gaps and in the side margins.
- Sheets are plain. Do not put boxes inside them.

**The file tab** is the one signature shape. It is a trapezoid with sloped sides and slightly rounded shoulders, sitting on a rule that runs the full width of the column. Build it once as an inline SVG or CSS component and reuse it. Keep the 1px outline crisp at every width, and don't let the text stretch with the shape.

- Outlined tab: an item.
- Black tab (ink background, paper text): a divider with a count.
- Signal tab: the open item.

## 6. Sections

### Background
My "figure_ground_reversal" p5.js sketch, running as a fixed, full-window canvas behind the whole site.

- The shapes, rotation, transitions and 80px spacing are the original ones. Do not restyle them.
- It runs in p5 instance mode with the self-hosted p5 that the sketches use, loaded after the page content.
- Speed comes from elapsed time, so it is the same on every screen. The loop length is one setting, `LOOP_SECONDS` in `src/background/pattern.js`, default 20 seconds.
- `pixelDensity(1)`, and no drawing while the browser tab is hidden.
- It ignores clicks, is hidden from screen readers, and has no keyboard shortcuts or downloads.
- A small "Pause background" button in the navigation stops it, and the choice is remembered. On narrow screens the button shows only its icon.

### Navigation
A ruled bar with mono links. The current section is a solid accent block. Number the links only if the numbers match the order of sections on the page. Keep it visible while scrolling. It must not cover a heading after a link is clicked.

### Profile
Keep it where it is now. The name is the largest thing on the site. Add a short accent-coloured cursor block after it as the only decoration, and don't make it blink. Contact links stay as plain, labelled links.

### About
My real bio in readable body text, followed by one **word field**: my own research interests and key phrases from my bio, each word on its own block of colour, set in loose columns like the fourth reference. Only a few words are marked with `--signal`.

- Limit it to about 200px tall on desktop. It is a texture, not a section.
- Hovering over a word marks other words from the same phrase.
- It repeats text already on the page, so hide it from screen readers.
- The bio has to make complete sense without it.

### Research
This is the most important section and the most restrained.

- Group by year, newest first. Each year starts with a black divider tab: the year on the left and the number of papers on the right, such as `2026  03`. The count comes from the data.
- Each paper is a Scholar-style row: linked title, then authors with my name in bold, then venue, with the year aligned right.
- On hover or keyboard focus, the title gets a `--signal` highlight that wipes in from the left in about 150ms.
- If a paper has an abstract or links in the data, the row can expand in place to show them.
- If there are only a few papers, keep the dividers but don't pad the section out.

### Teaching and Honors
Plain ruled rows with the year in mono on one side. No tabs or special effects. These sections give the eye a rest.

### Projects
The file drawer. Each project is a sheet with a file tab, and the tabs are staggered left, centre and right so they all stay visible.

- Click a tab to open that file. Its tab turns `--signal` and the others stay as closed tabs.
- OurHouse is open by default.
- Opening a file shows the description, tags, links and preview.
- Keep the OurHouse preview at its current width, with "Reset demo" and "Open full demo".
- Opening and closing files must not reload the demo or lose what the visitor did in it.
- With only two or three projects, use two or three tabs. Never add empty files to fill the drawer.

### Sketches
**Do not edit the sketch files in this session.** Another session is working on them. They will pick up the new colours and fonts through shared variables. After the two branches are merged, style them like this: canvas first at full column width, a mono title and one line of description below, then the credit in small text. No window frame, title bar or border around the canvas.

### Footer: the desktop
The one fully playful place on the site. A short area with a few pixel-style folders that visitors can drag around.

- One folder for each real destination, such as GitHub, email, OpenProcessing and the main sections. No fake or numbered folders.
- The single black folder is the most useful link: my CV if it is in the repo, otherwise email.
- Draw the folders as original pixel-grid SVGs in `--signal` with a 1px outline.
- They start in a loose, slightly overlapping arrangement with every label readable.
- A click opens the link and a drag moves the folder. Dragging must never trigger the link.
- They are real links that work with a keyboard. Dragging is optional.

## 7. Motion

- Tabs, highlights and opening files take 120 to 220ms with an ease-out curve.
- The background is the one looping decoration. Everything else moves only in response to the visitor. No fade-in on scroll, parallax or custom cursor.
- With `prefers-reduced-motion`, changes happen instantly and the background is one still frame.

## 8. Phones

- One column, with the profile first.
- Sheets run edge to edge with narrow gaps between them, so the text keeps its full width.
- Navigation scrolls sideways or collapses, with touch targets at least 44px tall.
- Project tabs stack with a small left/right stagger. Labels are never cut off.
- The word field drops to fewer columns and stays under 160px tall.
- Footer folders sit in a simple grid with no dragging, so they don't interfere with scrolling.
- Nothing scrolls sideways at 360px wide, apart from the navigation.

## 9. Accessibility

- Text contrast is at least 4.5:1, and control outlines that carry meaning are at least 3:1.
- Every interactive element has a visible focus outline: 2px `--accent`, offset by 2px.
- Project tabs and expanding papers are real buttons with `aria-expanded`.
- Colour is never the only sign that something is open or selected.
- Headings stay in order, and the page reads correctly with CSS turned off.

## 10. What to avoid

- Fake window controls, terminals, chatbots, progress bars or stat counters.
- Isometric illustrations, dot grids, plus signs and other filler decoration. The background is the only pattern.
- Cards inside the section sheets, or rounded corners and shadows on the sheets.
- Transparent or blurred sheets over the background.
- Using the tab, word field or folder ideas outside their assigned sections.
- Making anyone solve a puzzle to reach a paper, project or email address.

## 11. Build order

Keep the changes easy to merge with the sketches branch.

1. **Look first.** Read the current components, styles and content, and take screenshots of the existing site in both themes. List anything in this document that doesn't fit what's really there.
2. **Foundation.** Put colours, fonts and spacing in a new `src/styles/tokens.css`. Put new component styles in their own files instead of rewriting `index.css`. Map the existing colour variables to the new ones so untouched sections still work.
3. **First look.** Restyle the navigation, profile and Research section only. **Stop and show me screenshots** in both themes, on desktop and phone.
4. **After I approve:** About, Teaching and Honors, then Projects, then the footer.
5. **Check.** Run a production build. Review at 360, 768, 1280 and 1600px in both themes, and go through the page using only the keyboard. Confirm the OurHouse preview and full demo still work.

It is finished when a professor can find a paper in ten seconds, and a designer remembers the site the next day.