# Painted Postcards

Turns a photo into a storybook illustration made of brushstrokes on cream paper, ready to print as a postcard.

Everything runs in the browser with WebGL2. Photos are never uploaded.

## Use

Drop in a photo, adjust the edge, sky, brush and colour, rub out anything you don't want, and download a 300 dpi PNG (6×4, A6, 7×5, square or A4, with optional 3 mm bleed).

## Build

Needs Node, and nothing to install:

```
node build.mjs
```

This writes `public/index.html` (the site) and `painted-postcards.html` (the same page, to open offline).

## How it works

| File | Job |
|---|---|
| `src/plan.js` | reads the photo: colours, direction of shapes, sky, and where each stroke goes |
| `src/render.js` | paints the strokes on paper with WebGL2 |
| `src/app.js`, `src/page.html` | the page and its controls |
| `test/shoot.mjs` | paints a folder of test photos in headless Chrome |

## Credits

Brush marks, colour families and paper shading are adapted from [Painted World](https://github.com/leojhonson/painted-world), MIT licensed. See [LICENSE-painted-world.txt](LICENSE-painted-world.txt).
