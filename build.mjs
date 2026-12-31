// Joins src/ into single pages, with nothing to install:
//   public/index.html        the landing page
//   public/studio.html       the studio, served at /studio
//   painted-postcards.html   the studio again, to open offline
import fs from 'node:fs';
const r = (f) => fs.readFileSync(new URL('./src/' + f, import.meta.url), 'utf8'), logo = r('logo.svg').trim(), word = r('wordmark.svg').trim();
const notice = '<!--\nBrush marks, colour families and paper shading adapted from Painted World\nhttps://github.com/leojhonson/painted-world\n\n' + fs.readFileSync(new URL('./LICENSE-painted-world.txt', import.meta.url), 'utf8') + '-->\n<html';
const parts = { PLAN: r('plan.js'), RENDER: r('render.js'), APP: r('app.js'), MONTH: r('month.js'), SCENES: r('scenes.js'), LANDING: r('landing.js'), LOGOURI: encodeURIComponent(logo), WORD: word.replace('<svg', '<svg aria-hidden="true"'), LOGO: logo.replace('<svg', '<svg aria-hidden="true"') };
const join = (f) => { let h = r(f); for (const k in parts) h = h.replaceAll(`/*${k}*/`, () => parts[k]); return h.replace('<html', () => notice); };
const save = (f, h) => { fs.writeFileSync(new URL(f, import.meta.url), h); console.log(f, (h.length / 1024).toFixed(0) + ' KB'); };
fs.mkdirSync(new URL('./public/', import.meta.url), { recursive: true });
const app = join('page.html');
save('./public/index.html', join('landing.html'));
save('./public/studio.html', app.replace(/<!--home-->(.*?)<!--\/home-->/s, '<a href="./">$1</a>'));
save('./painted-postcards.html', app);
