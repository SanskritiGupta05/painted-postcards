# Keepsake

Turns photos into storybook illustrations made of brushstrokes, ready to print as a calendar.

Everything runs in the browser with WebGL2. Photos are never uploaded.

## Use

A short welcome opens on every visit. Pick a calendar type, choose a month, drop in a photo, and adjust the paper, brush, edge and sky. Click any part of a painting to repaint it, rub it out, or restyle it. Undo works for each picture separately. Paper and text can be any colour, and clicking the month, year, weekday names, dates or weekends on the calendar colours just that part; text set to Auto picks one that stays readable.

- **Calendars** come in three types: a wall page, a full picture with the dates on it, or small desk cards. Each month holds its own photo.

Download a 300 dpi PNG, or a PDF of all your painted months, with optional 3 mm bleed. There are no accounts and nothing is saved, so download before you leave the page.

The postcard maker is switched off for now. Its code is still there: set `kind` to `'postcard'` in `src/app.js` to use it.

## Build

Needs Node, and nothing to install:

```
node build.mjs
```

This writes:

- `public/index.html`: the site, which opens straight on the canvas
- `painted-postcards.html`: the same page, to open offline

## How it works

| File | Job |
|---|---|
| `src/plan.js` | reads the photo: colours, direction of shapes, sky, and where each stroke goes |
| `src/render.js` | paints the strokes on paper with WebGL2 |
| `src/month.js` | the dates for the three calendar types |
| `src/app.js`, `src/page.html` | the canvas and its controls |
| `src/scenes.js` | the three example pictures, drawn in code |
| `src/icons.js` | the small hover movements of the icons |
| `src/logo.webp`, `src/icon.png` | the hand-drawn logo and tab icon, from the Figma file |
| `src/wordmark.svg` | the Keepsake wordmark |
| `test/shoot.mjs` | paints a folder of test photos in headless Chrome |

## Credits

Brush marks, colour families and paper shading are adapted from [Painted World](https://github.com/leojhonson/painted-world), MIT licensed. See [LICENSE-painted-world.txt](LICENSE-painted-world.txt).
