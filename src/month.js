// The calendar half of a card: one month, lettered by hand on the same paper as the painting.
(function () {
  const FACE = 'Grandstander, "Chalkboard SE", "Avenir Next", "Segoe UI", sans-serif';
  const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), contrast = (a, b) => { const p = lum(a) + 0.05, q = lum(b) + 0.05; return p > q ? p / q : q / p; };
  // lettering that reads on any paper: navy, then near black on middling colours, then white on dark ones
  const inkOn = (paper) => ['#1f2647', '#0d1120'].find((c) => contrast(hex(c), paper) >= 4.5) || '#ffffff', softOn = (paper) => (contrast(hex('#6b6b6b'), paper) >= 3.8 ? '#6b6b6b' : inkOn(paper));
  // darkens a colour, or lightens it on dark paper, until it reads clearly
  function fit(c, paper, min = 4.6) { const up = inkOn(paper) === '#ffffff'; for (let i = 0; i < 40 && contrast(c, paper) < min; i++) c = c.map((v) => (up ? v + (1 - v) * 0.08 : v * 0.95)); return `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`; }
  // the weeks of a month as rows of seven, 0 where the square is empty. month is 0 to 11, start is 0 for Sunday or 1 for Monday
  function weeks(year, month, start) { const gap = (new Date(year, month, 1).getDay() - start + 7) % 7, n = new Date(year, month + 1, 0).getDate(), out = []; for (let i = 0; i < gap + n; i++) { if (i % 7 === 0) out.push([0, 0, 0, 0, 0, 0, 0]); if (i >= gap) out[out.length - 1][i % 7] = i - gap + 1; } return out; }
  // the liveliest colour in a painting, adjusted until it reads clearly on the paper
  function accent(plan, paper = [0.945, 0.918, 0.859]) {
    const s = plan.strokes, bins = {}; let all = 0;
    for (let i = 0; i < plan.count; i += 3) { const o = i * 12, r = s[o + 8], g = s[o + 9], b = s[o + 10], hi = Math.max(r, g, b), c = hi - Math.min(r, g, b), a = s[o + 6] * Math.hypot(s[o + 2] - s[o], s[o + 3] - s[o + 1]); all += a; if (c < 0.2) continue; const h = Math.floor(((hi === r ? (g - b) / c + 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4) % 6) * 3), k = bins[h] || (bins[h] = [0, 0, 0, 0, 0]); q = a * c * c * c; k[0] += r * q; k[1] += g * q; k[2] += b * q; k[3] += q; k[4] += a; }
    let best = null, top = 0; for (const h in bins) { const k = bins[h], m = [k[0] / k[3], k[1] / k[3], k[2] / k[3]], c = Math.max(...m) - Math.min(...m), v = c * c * Math.pow(k[4] / all, 0.3) * (h < 1 || h > 16 ? 2.5 : 1); if (k[4] / all > 0.004 && v > top) { top = v; best = m; } }
    let c = best || [0.72, 0.3, 0.24]; { const m = (c[0] + c[1] + c[2]) / 3; c = c.map((v) => Math.min(1, Math.max(0, m + (v - m) * 1.35))); } return fit(c, paper);
  }
  // the lettering has six parts, each with its own colour: title, year, days, dates, weekend, quote.
  // hits, when given, collects the box around each part so it can be clicked
  const writer = (x, c, hits) => (part, t, X, Y, run = 0) => { x.fillStyle = c[part]; x.fillText(t, X, Y); if (!hits) return; const m = x.measureText(t), k = part + run, b = [X - m.actualBoundingBoxLeft, Y - m.actualBoundingBoxAscent, X + m.actualBoundingBoxRight, Y + m.actualBoundingBoxDescent], o = hits[k]; hits[k] = o ? { part, box: [Math.min(o.box[0], b[0]), Math.min(o.box[1], b[1]), Math.max(o.box[2], b[2]), Math.max(o.box[3], b[3])] } : { part, box: b }; };
  // a quote, balanced over as few lines as it needs: at most three, and smaller if even that is not enough
  const ruler = document.createElement('canvas').getContext('2d');
  function saying(quote, px, width) {
    const words = (quote || '').trim().split(/\s+/).filter(Boolean); if (!words.length) return { lines: [], px, step: 0 };
    for (;; px *= 0.94) { ruler.font = `500 ${px}px ${FACE}`; const len = (t) => ruler.measureText(t).width, lay = (max) => { const out = ['']; for (const q of words) { const t = out[out.length - 1], j = t ? t + ' ' + q : q; if (!t || len(j) <= max) out[out.length - 1] = j; else out.push(q); } return out; };
      let lines = lay(width); if ((lines.length > 3 || lines.some((t) => len(t) > width)) && px > 2) continue; for (let max = width * 0.95; max > width * 0.3; max *= 0.95) { const t = lay(max); if (t.length > lines.length || t.some((q) => len(q) > max)) break; lines = t; } return { lines, px, step: px * 1.28 }; }
  }
  function say(put, x, q, X, Y) { x.textAlign = 'center'; x.font = `500 ${q.px}px ${FACE}`; q.lines.forEach((t, k) => put('quote', t, X, Y + q.step * k + q.px * 0.8)); }
  // the quote comes first, right under the painting, then the month and its dates
  function draw(x, X, Y, w, h, { year, month, start = 1, c, hits, quote }) {
    const put = writer(x, c, hits);
    const m = Math.min(w, h) * 0.085, W = w - 2 * m, q = saying(quote, Math.min(W * 0.046, h * 0.055), W * 0.88), room = q.lines.length ? q.step * q.lines.length + q.px * 0.8 : 0, H = h - 2 * m - room, rows = weeks(year, month, start), cw = W / 7, col = (i) => X + m + cw * (i + 0.5), weekend = (i) => (i + start) % 7 === 0 || (i + start) % 7 === 6;
    const font = (px, wt) => { x.font = `${wt} ${px}px ${FACE}`; }; x.save(); x.textBaseline = 'alphabetic';
    let big = Math.min(W * 0.17, H * 0.17); font(big, 700); const yr = 0.5, wide = x.measureText(NAMES[month] + ' ').width + x.measureText(String(year)).width * yr; if (wide > W * 0.94) { big *= W * 0.94 / wide; font(big, 700); }
    const left = X + m + cw * 0.16, small = Math.min(cw * 0.36, H * 0.055), upper = big * 1.22 + small * 1.7, rh = Math.min((H - upper) / rows.length, cw * 1.15), base = Y + m + room + (H - upper - rh * rows.length) / 2 + big * 0.8; x.textAlign = 'left'; put('title', NAMES[month], left, base); x.textAlign = 'right'; font(big * yr, 500); put('year', String(year), X + w - m - cw * 0.16, base);
    const head = base + big * 0.42 + small, top = head + small * 0.7, num = Math.min(cw * 0.5, rh * 0.62); x.textAlign = 'center'; font(small, 500);
    for (let i = 0; i < 7; i++) put(weekend(i) ? 'weekend' : 'days', DAYS[(i + start) % 7], col(i), head, weekend(i) && i > 2 ? 1 : 0);
    font(num, 500); rows.forEach((r, k) => r.forEach((d, i) => { if (!d) return; put(weekend(i) ? 'weekend' : 'dates', d, col(i), top + rh * (k + 0.5) + num * 0.36, weekend(i) && i > 2 ? 1 : 0); })); if (room) say(put, x, q, X + w / 2, Y + m * 0.75); x.restore();
  }
  const weekendAt = (i, start) => (i + start) % 7 === 0 || (i + start) % 7 === 6, face = (x, px, wt) => { x.font = `${wt} ${px}px ${FACE}`; };
  // a small desk card: dates on top, a big month number in the corner
  function desk(x, X, Y, w, h, { year, month, start = 1, c, hits, quote }) {
    const put = writer(x, c, hits), u = Math.min(w / 286, h / 356), cw = (w - 40 * u) / 7, rows = weeks(year, month, start), top = Y + 52 * u, q = saying(quote, 13.5 * u, w - 52 * u), room = q.lines.length ? q.step * q.lines.length + 14 * u : 0, rh = Math.min(33 * u, (h - 52 * u - 92 * u - room) / rows.length), col = (i) => X + 20 * u + cw * (i + 0.5);
    x.save(); x.textBaseline = 'alphabetic'; x.textAlign = 'center'; face(x, 11 * u, 500); for (let i = 0; i < 7; i++) put(weekendAt(i, start) ? 'weekend' : 'days', DAYS[(i + start) % 7], col(i), Y + 42 * u, weekendAt(i, start) && i > 2 ? 1 : 0);
    face(x, 15 * u, 500); rows.forEach((r, k) => r.forEach((d, i) => { if (!d) return; put(weekendAt(i, start) ? 'weekend' : 'dates', d, col(i), top + rh * (k + 0.5) + 5.4 * u, weekendAt(i, start) && i > 2 ? 1 : 0); }));
    if (room) { const free = Y + h - 92 * u - (top + rh * rows.length); say(put, x, q, X + w / 2, top + rh * rows.length + (free - q.step * q.lines.length) / 2 + 2 * u); x.textAlign = 'center'; }
    const no = String(month + 1).padStart(2, '0'), R = X + w - 28 * u, B = Y + h - 34 * u; x.textAlign = 'right'; face(x, 60 * u, 700); put('title', no, R, B, 1); const L = R - x.measureText(no).width - 12 * u; face(x, 20 * u, 700); put('title', NAMES[month], L, B - 22 * u); face(x, 15 * u, 500); put('year', String(year), L, B - 1 * u); x.restore();
  }
  // where the dates sit when the painting fills the page, in page pixels
  function block(w, h, rows, quote) { const u = Math.min(w / 700, h / 700), q = saying(quote, 18 * u, 400 * u), D = (42 + 26 + 30 * rows) * u, H = D + (q.lines.length ? q.step * q.lines.length + 12 * u : 0); return { u, q, skip: H - D, x: w / 2 - 213.5 * u, y: h - H - 42 * u, w: 427 * u, h: H }; }
  // the dates written straight onto the painting. shade is a soft wash of the painting's own colour behind them
  // with a quote, it sits above the month
  function over(x, X, Y, w, h, { year, month, start = 1, c: inks, shade, wash = 0, hits, quote }) {
    const put = writer(x, inks, hits), rows = weeks(year, month, start), b = block(w, h, rows.length, quote), u = b.u, cw = 61 * u, col = (i) => X + b.x + cw * (i + 0.5); x.save();
    if (wash > 0.02) { const t = Y + b.y - 90 * u, g = x.createLinearGradient(0, t, 0, Y + b.y + 40 * u), c = (a) => `rgba(${shade.map((v) => Math.round(v * 255)).join(',')},${a})`; g.addColorStop(0, c(0)); g.addColorStop(1, c(wash)); x.fillStyle = g; x.fillRect(0, t, x.canvas.width, x.canvas.height - t); }
    x.textBaseline = 'alphabetic'; x.textAlign = 'left'; face(x, 34 * u, 700); if (b.skip) { say(put, x, b.q, X + w / 2, Y + b.y); x.textAlign = 'left'; face(x, 34 * u, 700); } Y += b.skip; put('title', NAMES[month], X + b.x + 14 * u, Y + b.y + 26 * u); const n = x.measureText(NAMES[month]).width; face(x, 18 * u, 500); put('year', String(year), X + b.x + n + 24 * u, Y + b.y + 26 * u);
    x.textAlign = 'center'; face(x, 13 * u, 500); for (let i = 0; i < 7; i++) put(weekendAt(i, start) ? 'weekend' : 'days', DAYS[(i + start) % 7], col(i), Y + b.y + 59 * u, weekendAt(i, start) && i > 2 ? 1 : 0);
    face(x, 18 * u, 500); rows.forEach((r, k) => r.forEach((d, i) => { if (!d) return; put(weekendAt(i, start) ? 'weekend' : 'dates', d, col(i), Y + b.y + (68 + 30 * k + 21.5) * u, weekendAt(i, start) && i > 2 ? 1 : 0); })); x.restore();
  }
  const ready = () => (document.fonts ? Promise.race([Promise.all(['500 20px Grandstander', '700 20px Grandstander'].map((f) => document.fonts.load(f, 'January 2027'))), new Promise((r) => setTimeout(r, 2500))]).catch(() => 0) : Promise.resolve());
  const next = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 1); };
  window.Month = { NAMES, FACE, weeks, accent, fit, inkOn, softOn, contrast, lum, draw, desk, block, over, ready, next };
})();
