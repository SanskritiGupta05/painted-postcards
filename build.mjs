// Joins src/ into one page: public/index.html for the site, painted-postcards.html to open offline
import fs from 'node:fs';
const r = (f) => fs.readFileSync(new URL('./src/' + f, import.meta.url), 'utf8');
let h = r('page.html'); for (const [k, f] of [['PLAN', 'plan.js'], ['RENDER', 'render.js'], ['APP', 'app.js']]) h = h.replace(`/*${k}*/`, () => r(f));
h = h.replace('<html', () => '<!--\nBrush marks, colour families and paper shading adapted from Painted World\nhttps://github.com/leojhonson/painted-world\n\n' + fs.readFileSync(new URL('./LICENSE-painted-world.txt', import.meta.url), 'utf8') + '-->\n<html');
fs.mkdirSync(new URL('./public/', import.meta.url), { recursive: true });
for (const f of ['./public/index.html', './painted-postcards.html']) fs.writeFileSync(new URL(f, import.meta.url), h); console.log('painted-postcards.html', (h.length / 1024).toFixed(0) + ' KB');
