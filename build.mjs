// Joins src/ into one page, with nothing to install:
//   public/index.html        the site, which opens straight on the canvas
//   painted-postcards.html   the same page, to open offline
import fs from 'node:fs';
const r = (f) => fs.readFileSync(new URL('./src/' + f, import.meta.url), 'utf8'), data = (f, type) => `data:image/${type};base64,` + fs.readFileSync(new URL('./src/' + f, import.meta.url)).toString('base64'), word = r('wordmark.svg').trim();
const notice = '<!--\nBrush marks, colour families and paper shading adapted from Painted World\nhttps://github.com/leojhonson/painted-world\n\n' + fs.readFileSync(new URL('./LICENSE-painted-world.txt', import.meta.url), 'utf8') + '-->\n<html';
const parts = { PLAN: r('plan.js'), RENDER: r('render.js'), APP: r('app.js'), MONTH: r('month.js'), SCENES: r('scenes.js'), ICONS: r('icons.js'), ICON: data('icon.png', 'png'), SNOWMAN: data('snowman.webp', 'webp'), MONTHS: data('months.webp', 'webp'), PAINTED: data('icons.webp', 'webp'), MEADOW: data('meadow.webp', 'webp'), GRASS: data('grass.webp', 'webp'), PHOTO: data('photo.webp', 'webp'), WORD: word.replace('<svg', '<svg aria-hidden="true"'), LOGO: `<img src="${data('logo.webp', 'webp')}" width="203" height="216" alt="">` };
const join = (f) => { let h = r(f); for (const k in parts) h = h.replaceAll(`/*${k}*/`, () => parts[k]); return h.replace('<html', () => notice); };
const save = (f, h) => { fs.writeFileSync(new URL(f, import.meta.url), h); console.log(f, (h.length / 1024).toFixed(0) + ' KB'); };
fs.mkdirSync(new URL('./public/', import.meta.url), { recursive: true });
const app = join('page.html');
save('./public/index.html', app);
fs.copyFileSync(new URL('./src/og.jpg', import.meta.url), new URL('./public/og.jpg', import.meta.url)); // the picture shown when the link is shared
save('./painted-postcards.html', app);
