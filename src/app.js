// Keepsake, part 3: the studio. Every postcard and every month keeps its own photo, painting, settings and undo steps, all in memory.
(function () {
  const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)], card = $('card'), cv = $('cv'), over = $('over'), ox = over.getContext('2d'), DPI = 300, LONG = 1100, PART = 0.54;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), still = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PAPERS = [['Cream', '#f1eadb'], ['White', '#fbfaf6'], ['Blush', '#f6dfd8'], ['Butter', '#f7e8b9'], ['Sage', '#dce5cd'], ['Sky', '#d6e5ec'], ['Lilac', '#e3deee']], CUSTOM = PAPERS.length;
  // the lettering: Auto follows the paper or the painting, anything else is the maker's own choice
  const TEXTS = [['Auto', ''], ['Navy', '#1f2647'], ['Black', '#161616'], ['White', '#ffffff'], ['Rust', '#b8432e'], ['Forest', '#2f5d3a'], ['Blue', '#4e75b0']],
    WORDS = { title: 'Month name', year: 'Year', days: 'Weekday names', dates: 'Dates', weekend: 'Weekends', quote: 'Quote' }, PARTS = Object.keys(WORDS);
  // name, width, height in mm
  const SIZES = {
    postcard: [['6 × 4 in', 152.4, 101.6], ['A6, 148 × 105 mm', 148, 105], ['7 × 5 in', 177.8, 127], ['Square, 5.5 in', 139.7, 139.7]],
    page: [['A4, 210 × 297 mm', 297, 210], ['Half A4, 148 × 210 mm', 210, 148], ['A3, 297 × 420 mm', 420, 297], ['Letter, 8.5 × 11 in', 279.4, 215.9]],
    desk: [['148 × 85 mm', 148, 85], ['A6, 148 × 105 mm', 148, 105], ['6 × 4 in', 152.4, 101.6]],
  };

  // ---- what is being made ----
  let ids = 0; const item = (title, month) => ({ title, month, photo: null, pid: 0, mask: null, touched: false, rev: 0, name: '', view: { z: 1, x: 0.5, y: 0.5 }, seed: 7, parts: [], plan: null, key: '', edge: 'island', sky: null, size: 1, story: 0.8, paper: 1, tint: '', solo: false, inks: {}, format: 0, upright: false, past: [], ahead: [], thumb: null, quote: '', msg: '', to: ['', '', ''] });
  const first = Month.next(), cards = [item('Postcard 1')], cal = { type: null, paper: 1, tint: '', inks: { title: '', year: '', days: '', dates: '', weekend: '', quote: '' }, ink: '', format: 0, upright: true, start: 1, year: first.getFullYear(), months: Month.NAMES.map((n, i) => item(n, i)) };
  /* calendars only for now: set kind to 'postcard' to bring the postcard maker back */ let kind = 'calendar', tool = 'pan', made = 1; const at = { postcard: 0, calendar: first.getMonth() };
  const isCal = (i = it()) => i.month !== undefined, it = () => (kind === 'calendar' ? cal.months[at.calendar] : cards[at.postcard]), own = (i = it()) => (isCal(i) ? cal : i), type = () => cal.type || 'wall', coat = (i = it()) => (isCal(i) && !i.solo ? cal : i), inkOf = (p, i = it()) => i.inks[p] ?? cal.inks[p], swatch = (i) => (coat(i).paper === CUSTOM ? ['Custom', coat(i).tint] : PAPERS[coat(i).paper]), paper = (i) => rgb(swatch(i)[1]);
  const sizes = (i) => (!isCal(i) ? SIZES.postcard : type() === 'desk' ? SIZES.desk : SIZES.page), filled = (i) => isCal(i) && type() !== 'wall', edgeOf = (i) => (filled(i) ? 'full' : i.edge), skyOf = (i) => i.sky || (filled(i) ? 'painted' : 'paper');
  // the whole sheet, and the part of it that holds the painting: all of a postcard or full picture, a little over half of the others
  const sheet = (i = it()) => { const [, a, b] = sizes(i)[own(i).format]; return own(i).upright && !(isCal(i) && type() === 'desk') ? [b, a] : [a, b]; };
  const split = (i) => isCal(i) && type() !== 'full', stacked = (i = it()) => { const [a, b] = sheet(i); return a <= b; }, mm = (i = it()) => { const [a, b] = sheet(i); return !split(i) ? [a, b] : stacked(i) ? [a, b * PART] : [a * PART, b]; };
  const grid = (i = it()) => { const [a, b] = mm(i), k = LONG / Math.max(a, b); return [Math.round(a * k), Math.round(b * k)]; }, px = (i, bleed) => sheet(i).map((v) => Math.round((v + (bleed ? 6 : 0)) / 25.4 * DPI));
  // where the photo sits in the planning grid
  function place(i, W, H) { const p = i.photo, v = i.view, s = Math.max(W / p.width, H / p.height) * v.z, w = p.width * s, h = p.height * s, hx = W / 2 / w, hy = H / 2 / h; v.x = Math.min(1 - hx, Math.max(hx, v.x)); v.y = Math.min(1 - hy, Math.max(hy, v.y)); return [W / 2 - v.x * w, H / 2 - v.y * h, w, h]; }

  let R, blank, tiny; const say = (t, stop) => { $('busy').hidden = !t; $('busy').textContent = t || ''; $('busy').classList.toggle('stop', !!stop); $('pvSay').textContent = $('peek').open ? t || '' : ''; };
  const bare = (w, h, long, p) => { if (!blank) blank = new PostcardRenderer(document.createElement('canvas')); blank.draw(w, h, { blank: true, long, paper: p }); return blank.cv; };

  // ---- planning, away from the page so it stays smooth ----
  let src = null; function run(msg) {
    let w = null, dead = false; const local = (ok, no) => setTimeout(() => { if (dead) return; try { ok(paintParts(msg)); } catch (e) { no(e); } }, 30);
    const p = new Promise((ok, no) => { try { if (!src) src = URL.createObjectURL(new Blob([planPainting.toString() + ';' + paintParts.toString() + ';onmessage=(e)=>{const p=paintParts(e.data);postMessage(p,[p.strokes.buffer,p.under.buffer]);};'], { type: 'text/javascript' })); w = new Worker(src); w.onmessage = (e) => { w.terminate(); ok(e.data); }; w.onerror = (e) => { e.preventDefault(); w.terminate(); local(ok, no); }; w.postMessage(msg); } catch (e) { local(ok, no); } });
    p.stop = () => { dead = true; if (w) w.terminate(); }; return p;
  }
  function keyOf(i) { const [W, H] = grid(i); place(i, W, H); return JSON.stringify([W, H, i.pid, i.view, i.rev, i.seed, i.parts, edgeOf(i), skyOf(i), i.size, i.story]); }
  function job(i, W, H, opts = {}, parts = true) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), P = place(i, W, H); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(i.photo, ...P); const rgba = x.getImageData(0, 0, W, H).data; let erase = null;
    if (i.touched) { x.clearRect(0, 0, W, H); x.drawImage(i.mask, ...P); const m = x.getImageData(0, 0, W, H).data; erase = new Uint8Array(W * H); for (let k = 0; k < erase.length; k++) if (m[k * 4 + 3] > 100) erase[k] = m[k * 4] > 128 ? 1 : 2; }
    return { W, H, rgba, erase, opts: { seed: i.seed, story: i.story, size: i.size, loose: 1, sky: skyOf(i), edge: edgeOf(i), ...opts }, parts: parts ? i.parts.map((q) => ({ box: [P[0] + q.x * P[2], P[1] + q.y * P[3], P[0] + (q.x + q.w) * P[2], P[1] + (q.y + q.h) * P[3]], opts: { ...(q.mix && { mix: q.mix }), ...(q.loose && { loose: q.loose }), ...(q.story && { story: Math.min(1.5, i.story + q.story) }), ...(q.size && { size: i.size * q.size }) } })) : [] };
  }
  async function planned(i) { const k = keyOf(i); if (i.plan && i.key === k) return i.plan; const p = await run(job(i, ...grid(i))); if (keyOf(i) === k) { i.plan = p; i.key = k; i.at = { size: i.size }; } return p; }

  let timer = 0, slow = 0, now = null, held = false; const NONE = 'Nothing left to paint. Undo, or bring some of the photo back.';
  // quiet repaints at once, soft fades from what is on screen to the new painting, and neither replays the brushstrokes
  function plan(quiet, soft) {
    clearTimeout(timer); if (now) now.stop(); now = null; const i = it(); if (!i.photo) return; const k = keyOf(i); if (i.plan && i.key === k) { say(i.plan.count ? '' : NONE, 1); return show(i, true); } const at = { size: i.size }; clearTimeout(slow);
    if (soft) { say(''); slow = setTimeout(() => now === j && say('Finishing the brushstrokes'), 1500); } else say(quiet ? 'Painting this part' : 'Planning brushstrokes'); const j = (now = run(job(i, ...grid(i))));
    j.then((p) => { if (now !== j) return; now = null; if (soft) melt(); i.plan = p; i.key = k; i.at = at; if (!p.count) { say(NONE, 1); return show(i, true); } say(''); show(i, quiet || soft); if (soft && i === it() && keyOf(i) !== k) { clearTimeout(tileT); plan(false, true); } }, (e) => { if (now === j) { now = null; say('This photo could not be painted: ' + e.message, 1); } });
  }
  const later = (ms = 250, soft = false) => { if (!it().photo) return; clearTimeout(timer); timer = setTimeout(() => plan(false, soft), ms); };

  // ---- drawing on the desk ----
  let anim = 0; const ratio = () => Math.min(2, devicePixelRatio || 1);
  function screen() { const [a, b] = mm(), w = Math.round(Math.min(1800, Math.max(200, $('pic').clientWidth * ratio()))); return [w, Math.round(w * b / a)]; }
  const longSide = () => screen()[0] / mm()[0] * Math.max(...sheet());
  // wide stretches the strokes already on the paper to match the thickness slider, until the exact painting is ready
  function draw(share = 1, live = false) { const i = it(), [w, h] = screen(), ok = i.plan && i.plan.count && i.photo, at = i.at || i; R.draw(w, h, { share, ss: live || share < 1 ? 1 : 2, edge: edgeOf(i), long: longSide(), paper: paper(i), blank: !ok, wide: i.size / at.size }); if (share === 1 && ok && !live) keepThumb(i); }
  let liveF = 0; function live() { const i = it(); clearTimeout(timer); clearTimeout(tileT); tileJob++; if (now) { now.stop(); now = null; say(''); } if (!i.photo || !i.plan || !i.plan.count || liveF) return; cancelAnimationFrame(anim); liveF = requestAnimationFrame(() => { liveF = 0; if (it() === i) draw(1, true); }); }
  // a copy of what is on screen, faded out over the new painting
  function melt() { if (still()) return; const c = $('fade'), x = c.getContext('2d'); c.width = cv.width; c.height = cv.height; x.drawImage(cv, 0, 0); if (over.width) x.drawImage(over, 0, 0, c.width, c.height); c.getAnimations().forEach((a) => a.cancel()); c.animate({ opacity: [1, 0] }, { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' }); }
  function show(i, quick) { cancelAnimationFrame(anim); clearOver(); month(); ready(); if (!i.plan) return; if (i.plan.count) R.load(i.plan); if (quick || still()) draw(); else { const t0 = performance.now(), go = () => { const t = Math.min(1, (performance.now() - t0) / 1900); draw(t < 1 ? 0.01 + 0.99 * t * t : 1); if (t < 1) anim = requestAnimationFrame(go); }; go(); } if (sel) showPick(); clearTimeout(tileT); tileT = setTimeout(tiles, quick ? 400 : 2000); }
  function finishNow() { cancelAnimationFrame(anim); if (R) draw(); } document.addEventListener('visibilitychange', () => { if (document.hidden) finishNow(); });
  function keepThumb(i) { const c = i.thumb || (i.thumb = Object.assign(document.createElement('canvas'), { width: 108, height: 72, className: 'th' })), x = c.getContext('2d'), s = Math.max(108 / cv.width, 72 / cv.height), fresh = !c.isConnected; x.imageSmoothingQuality = 'high'; x.drawImage(cv, (108 - cv.width * s) / 2, (72 - cv.height * s) / 2, cv.width * s, cv.height * s); if (fresh) list(); }

  // ---- the month ----
  // the colours of the lettering: what was picked, or else what Auto suggests
  const inked = (auto, i) => Object.fromEntries(PARTS.map((p) => [p, inkOf(p, i) || auto[p]])), date = (i) => ({ year: cal.year, month: i.month, start: cal.start, quote: i.quote });
  function plain(i) { const p = paper(i), ink = Month.inkOn(p), soft = type() === 'desk' ? Month.softOn(p) : ink, color = i.plan && i.plan.count ? Month.accent(i.plan, p) : Month.fit(rgb('#b8432e'), p, 4); return { c: inked({ title: color, year: soft, days: soft, dates: ink, weekend: color, quote: ink }) }; }
  // reads the painting under the dates and picks light or dark lettering, with a wash behind it if the painting is busy there
  function tone(i, w, h) {
    const pick = inkOf('dates', i), two = (ink, weekend) => ({ c: inked({ title: ink, year: ink, days: ink, dates: ink, weekend, quote: ink }, i) }), pale = two('#fff9e6', '#ffdc85'), p = i.photo && i.plan && i.plan.count ? i.plan : null, dark = { ...two('#1f2647', '#a83a27'), shade: [1, 1, 1], wash: 0 }; if (!p) return Month.inkOn(paper(i)) === '#ffffff' ? { ...dark, ...pale } : dark; const b = Month.block(w, h, Month.weeks(cal.year, i.month, cal.start).length, i.quote), X0 = Math.floor(b.x / w * p.W), X1 = Math.ceil((b.x + b.w) / w * p.W), Y0 = Math.floor(b.y / h * p.H), Y1 = Math.min(p.H, Math.ceil((b.y + b.h) / h * p.H)), m = [0, 0, 0]; let n = 0, s = 0, q = 0;
    for (let y = Y0; y < Y1; y += 4) for (let x = X0; x < X1; x += 4) { const o = (y * p.W + x) * 4, a = p.under[o + 3] > 128, c = [0, 1, 2].map((k) => (a ? p.under[o + k] / 236 : paper(i)[k])), l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; for (let k = 0; k < 3; k++) m[k] += c[k]; s += l; q += l * l; n++; }
    const l = s / n, dev = Math.sqrt(Math.max(0, q / n - l * l)), avg = m.map((v) => v / n), light = pick ? Month.lum(rgb(pick)) > 0.3 : l < 0.72, wash = light ? Math.min(0.8, Math.max(0, (dev - 0.05) * 2.5) + Math.max(0, (l - 0.36) * 2.2)) : Math.min(pick ? 0.85 : 0.6, Math.max(0, (dev - 0.05) * 3) + (pick ? Math.max(0, (0.75 - l) * 1.6) : 0)); return light ? { ...pale, shade: avg.map((v) => v * (pick ? 0.4 : 0.5)), wash } : { ...dark, shade: avg.map((v) => 1 - (1 - v) * 0.25), wash };
  }
  const setMonth = (x, X, Y, w, h, i, hits) => { const o = { ...date(i), ...(type() === 'full' ? tone(i, w, h) : plain(i)), hits }; Month[type() === 'full' ? 'over' : type() === 'desk' ? 'desk' : 'draw'](x, X, Y, w, h, o); return o.c; };
  let seen = {}, spots = [], aim = null;
  function month() { const i = it(), m = $('month'), hits = {}; if (!isCal(i) || !R || !m.clientWidth) return; const w = Math.round(m.clientWidth * ratio()), h = Math.round(m.clientHeight * ratio()), x = m.getContext('2d'); m.width = w; m.height = h; if (type() !== 'full') x.drawImage(bare(w, h, longSide(), paper(i)), 0, 0); if (type() !== 'full' || i.photo) seen = setMonth(x, 0, 0, w, h, i, hits); m.setAttribute('aria-label', `Calendar for ${i.title} ${cal.year}`); words(hits, w, h); }

  // ---- the lettering can be clicked, one part at a time ----
  function words(hits, w, h) {
    const box = $('words'), m = $('month'), pad = 5 * ratio(); Object.assign(box.style, { left: m.offsetLeft + 'px', top: m.offsetTop + 'px', width: m.clientWidth + 'px', height: m.clientHeight + 'px' });
    spots = Object.entries(hits).map(([key, { part, box: [a, b, c, d] }]) => ({ key, part, x: Math.max(0, a - pad) / w, y: Math.max(0, b - pad) / h, r: Math.min(w, c + pad) / w, b: Math.min(h, d + pad) / h }));
    for (const e of [...box.children]) if (!hits[e.dataset.key]) e.remove();
    for (const s of spots) { let e = box.querySelector(`[data-key=${s.key}]`); if (!e) { e = document.createElement('button'); e.type = 'button'; e.dataset.key = s.key; e.dataset.part = s.part; e.title = `Change the colour of the ${WORDS[s.part].toLowerCase()}`; e.setAttribute('aria-label', WORDS[s.part] + ': change colour'); e.onclick = (v) => openInk(s.part, v.detail ? null : e); e.onpointerenter = () => hot(s.part); e.onpointerleave = () => hot(null); box.append(e); } Object.assign(e.style, { left: s.x * 100 + '%', top: s.y * 100 + '%', width: (s.r - s.x) * 100 + '%', height: (s.b - s.y) * 100 + '%', color: seen[s.part] }); }
    if (aim) placeInk();
  }
  const hot = (part) => { for (const e of $('words').children) e.classList.toggle('hot', e.dataset.part === part); }, wordAt = (p) => { if (type() !== 'full' || !isCal()) return null; const u = p[0] / over.width, v = p[1] / over.height, s = spots.find((q) => u > q.x && u < q.r && v > q.y && v < q.b); return s ? s.part : null; };
  let from = null; function openInk(part, key) { closePart(); quoteBox(false); aim = part; from = key; for (const e of $('words').children) e.classList.toggle('on', e.dataset.part === part); inkSync(); $('ink').hidden = true; void $('ink').offsetWidth; $('ink').hidden = false; placeInk(); if (key) ($('oneInk').querySelector(':checked') || $('oneInk').querySelector('input')).focus(); }
  function closeInk() { if (!aim) return; if (dye.at && $('ink').contains(dye.at)) dye.close(); aim = null; $('ink').hidden = true; for (const e of $('words').children) e.classList.remove('on'); if (from && from.isConnected && $('ink').contains(document.activeElement)) from.focus(); from = null; }
  function placeInk() { const q = spots.filter((s) => s.part === aim), m = $('ink'); if (!q.length) return closeInk(); const s = $('stage').getBoundingClientRect(), b = $('month').getBoundingClientRect(), lo = (k) => Math.min(...q.map((e) => e[k])), hi = (k) => Math.max(...q.map((e) => e[k])), x = b.left - s.left + (lo('x') + hi('r')) / 2 * b.width - m.offsetWidth / 2, up = b.top - s.top + lo('y') * b.height - m.offsetHeight - 10, down = b.top - s.top + hi('b') * b.height + 10, above = up >= 8 || down + m.offsetHeight > s.height - 8; m.style.left = Math.max(8, Math.min(s.width - m.offsetWidth - 8, x)) + 'px'; m.style.top = Math.max(8, above ? up : down) + 'px'; m.style.setProperty('--from', above ? 'bottom' : 'top'); }

  // ---- the back of a postcard ----
  const flat = (i) => { const [a, b] = sheet(i); return [Math.max(a, b), Math.min(a, b)]; }, stampArt = new Image(); let stampOk = new Promise((r) => { stampArt.onload = stampArt.onerror = r; }); stampArt.src = document.querySelector('.brand img').src;
  const wrap = (x, t, w) => t.split('\n').flatMap((l) => { const out = []; let c = ''; for (const s of l.match(/\S+\s*|\s+/g) || ['']) { if (c && x.measureText((c + s).trimEnd()).width > w) { out.push(c); c = ''; } let k = s; while (x.measureText(k.trimEnd()).width > w && k.length > 1) { let n = k.length - 1; while (n > 1 && x.measureText(k.slice(0, n)).width > w) n--; out.push(k.slice(0, n)); k = k.slice(n); } c += k; } out.push(c); return out; });
  const probe = document.createElement('canvas').getContext('2d');
  function letters(i) { const [a, b] = flat(i), H = 540 * b / a - 64, W = 540 * 0.53 - 54; for (const s of [22, 19, 16.5, 14]) { probe.font = `500 ${s}px ${Month.FACE}`; const l = wrap(probe, i.msg, W); if (l.length * s * 1.45 <= H) return { s, l }; } return null; }
  function drawBack(x, X, Y, w, h, i, words) {
    const u = w / 540, line = coat(i).paper === 1 ? '#dedede' : '#1f264730'; x.save(); x.translate(X, Y); x.fillStyle = line; x.fillRect(w * 0.53, 32 * u, 1.5 * u, h - 64 * u); for (let n = 0; n < 3; n++) x.fillRect(w * 0.53 + 25 * u, h - (32 + 37.5 * n) * u, w * 0.47 - 57 * u, 1.5 * u);
    const S = 64 * u, c = document.createElement('canvas'); c.width = c.height = Math.ceil(S); const y = c.getContext('2d'); y.fillStyle = '#fff'; y.beginPath(); y.roundRect(0, 0, S, S, 6 * u); y.fill(); y.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 5; k++) for (const [p, q] of [[1, 0], [1, 1], [0, 0], [0, 1]]) { const d = S * (k + 0.5) / 5; y.beginPath(); y.arc(p ? d : q * S, p ? q * S : d, 3.4 * u, 0, 7); y.fill(); }
    x.shadowColor = '#00000026'; x.shadowBlur = 7 * u; x.shadowOffsetY = 1.5 * u; x.drawImage(c, w - 32 * u - S, 32 * u); x.shadowColor = 'transparent'; if (stampArt.naturalWidth) { const H = 46 * u, W = H * 64 / 66; x.drawImage(stampArt, w - 32 * u - S / 2 - W / 2, 32 * u + S / 2 - H / 2, W, H); }
    if (words) { const f = letters(i); x.fillStyle = '#1f2647'; x.textBaseline = 'alphabetic'; if (f) { x.font = `500 ${f.s * u}px ${Month.FACE}`; f.l.forEach((t, n) => x.fillText(t.trimEnd(), 32 * u, (32 + f.s * 1.45 * n + f.s * 1.04) * u)); } x.font = `500 ${17 * u}px ${Month.FACE}`; i.to.forEach((t, n) => x.fillText(t, w * 0.53 + 25 * u, h - (32 + 37.5 * (2 - n) + 11) * u, w * 0.47 - 57 * u)); }
    x.restore();
  }
  function back() { const i = it(), b = $('backcv'); if (isCal(i) || !R || !b.clientWidth) return; const w = Math.round(b.clientWidth * ratio()), h = Math.round(b.clientHeight * ratio()), x = b.getContext('2d'); b.width = w; b.height = h; x.drawImage(bare(w, h, w, paper(i)), 0, 0); drawBack(x, 0, 0, w, h, i); }
  const fitMsg = () => { const f = letters(it()); if (f) $('msg').style.setProperty('--fs', f.s); return !!f; };
  $('msg').oninput = (e) => { const i = it(), was = i.msg; i.msg = e.target.value; if (!fitMsg()) { const n = e.target.selectionStart - (i.msg.length - was.length); i.msg = e.target.value = was; e.target.setSelectionRange(n, n); say('The back is full', 1); setTimeout(() => $('busy').textContent === 'The back is full' && say(''), 1800); } ready(); };
  all('.to').forEach((e, n) => { e.maxLength = 34; e.oninput = () => { it().to[n] = e.value; ready(); }; e.onkeydown = (k) => { if (k.key === 'Enter' && n < 2) all('.to')[n + 1].focus(); }; });

  // ---- putting the current picture and its settings on screen ----
  function fill(el, v) { if (v !== undefined) el.value = v; el.style.setProperty('--f', (el.value - el.min) / (el.max - el.min) * 100 + '%'); }
  const check = (n, v) => { const e = document.querySelector(`input[name=${n}][value="${v}"]`); if (e) e.checked = true; }, TIPS = [0.7, 1, 1.35, 1.8];
  function names() { const i = it(); $('sizeName').textContent = i.size < 0.85 ? 'Fine' : i.size < 1.25 ? 'Medium' : i.size < 1.6 ? 'Broad' : 'Very broad'; $('storyName').textContent = i.story < 0.3 ? 'Natural' : i.story < 0.65 ? 'Warm' : 'Storybook'; $('tipset').value = TIPS.reduce((a, b) => (Math.abs(b - i.size) < Math.abs(a - i.size) ? b : a)); $('brush').style.setProperty('--k', Math.min(1.7, Math.max(0.5, i.size))); $('paperName').textContent = swatch(i)[0]; $('textName').textContent = inkName(PARTS); if (aim) $('inkName').textContent = inkName([aim]); }
  // one colour for a set of parts, or null when they differ
  const same = (parts) => (parts.every((p) => inkOf(p) === inkOf(parts[0])) ? inkOf(parts[0]) : null), faint = (p, i = it()) => inkOf(p, i) && type() !== 'full' && Month.contrast(rgb(inkOf(p, i)), paper(i)) < 2.5;
  const inkName = (parts) => { const v = same(parts); return parts.some((p) => faint(p)) ? 'Hard to read here' : v === null ? 'Mixed' : (TEXTS.find((t) => t[1] === v) || ['Custom'])[0]; };
  function inkSync() { for (const [id, parts] of [['texts', PARTS], ['oneInk', aim ? [aim] : PARTS]]) { const v = same(parts), k = TEXTS.findIndex((t) => t[1] === v); $(id).querySelectorAll('[type=radio]').forEach((r) => { r.checked = v !== null && +r.value === (k < 0 ? TEXTS.length : k); }); const m = $(id).querySelector('.mine'), c = v && k < 0 ? v : cal.ink; m.style.setProperty('--c', c || '#fff'); m.classList.toggle('set', !!c); } if (aim) $('inkPart').textContent = WORDS[aim]; names(); }
  function dress() { const [, c] = swatch(it()); for (const e of ['card', 'back', 'front']) $(e).style.setProperty('--paper', c); card.toggleAttribute('data-dark', Month.inkOn(rgb(c)) === '#ffffff'); /* the chosen month's tab wears its paper; near-white keeps the grey, or the tab would vanish */ const near = rgb(c).every((v) => v > 0.955); $('list').style.setProperty('--tab', near ? 'var(--grey)' : c); $('list').style.setProperty('--tabInk', Month.inkOn(rgb(c))); const m = $('papers').querySelector('.mine'); const mix = coat().tint || cal.tint; m.style.setProperty('--c', mix || '#fff'); m.classList.toggle('set', !!mix); }
  function ready() { const i = it(); $('save').disabled = !(i.photo && i.plan && i.plan.count) && !(!isCal(i) && (i.msg || i.to.join(''))); $('look').disabled = !(i.photo && i.plan && i.plan.count); $('undo').disabled = !i.past.length; $('redo').disabled = !i.ahead.length; const [w, h] = px(i, $('bleed').checked); $('info').textContent = `${w} × ${h} pixels, ${DPI} dpi`; }
  function size() { const i = it(), [a, b] = sheet(i), c = split(i), tracks = `minmax(0,${PART}fr) minmax(0,${1 - PART}fr)`; card.style.gridTemplateRows = c && stacked(i) ? tracks : ''; card.style.gridTemplateColumns = c && !stacked(i) ? tracks : ''; $('month').hidden = !isCal(i); $('front').classList.toggle('wide', a > b); $('tray').style.setProperty('--ar', a / b); document.body.classList.toggle('tall', !isCal(i) && a < b); }
  function sync() {
    const i = it(), c = isCal(i), t = type(); closePart(); closeInk(); files(false); document.body.className = `${kind} ${c ? t : ''}${c && !cal.type ? ' choosing' : ''}`; size(); list();
    check('kind', kind); check('edge', i.edge); check('sky', skyOf(i)); check('paper', coat(i).paper); fill($('size'), i.size); fill($('story'), i.story); fill($('zoom'), i.view.z); scope(); inkSync();
    $('format').replaceChildren(...sizes(i).map(([n], k) => new Option(n, k))); $('format').value = own(i).format; $('typeRow').hidden = $('week').hidden = !c; $('type').value = t; $('start').value = cal.start; $('quoteRow').hidden = !c; quoteSync(); if (!cal.type) quoteBox(false); $('edgeTray').hidden = filled(i); $('turn').disabled = c && t === 'desk';
    $('kindName').hidden = c; $('year').hidden = !c; $('year').value = cal.year; $('docName').textContent = i.title; $('rename').hidden = c; dress();
    $('drop').hidden = $('tries').hidden = !!i.photo; $('view').hidden = !i.photo || tool !== 'pan'; $('msg').value = i.msg; all('.to').forEach((e, n) => (e.value = i.to[n])); if (!c) fitMsg();
    say(''); if (now) now.stop(); now = null; clearTimeout(timer); cancelAnimationFrame(anim); ready(); if (!R || (c && !cal.type)) { if (c && !cal.type) mocks(); return; } clearOver(); month(); back(); if (i.photo) { if (!(i.plan && i.key === keyOf(i))) R.draw(...screen(), { blank: true, long: longSide(), paper: paper(i) }); plan(); } else { draw(); tiles(); }
  }
  const PEN = $('rename').innerHTML, PLUS = '<svg class="i" data-i="plus" viewBox="0 0 24 24"><path d="M12 5.500v13M5.500 12h13"/></svg>';
  function list() {
    if ($('list').querySelector('input')) return; const c = kind === 'calendar', rows = (c ? cal.months : cards).map((i, n) => { const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('b'), on = n === at[kind] && !(c && !cal.type); b.type = 'button'; b.className = 'go'; li.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); t.textContent = i.title; if (i.thumb && i.photo) b.append(i.thumb); else b.insertAdjacentHTML('beforeend', c ? `<span class="th dd" style="--c:${n % 6};--r:${n > 5 ? 1 : 0}"><i></i><i></i></span>` : `<span class="th">${PLUS}</span>`); b.append(t); b.onclick = () => go(n); li.append(b); if (!c && on) { const p = document.createElement('button'); p.type = 'button'; p.className = 'pen'; p.innerHTML = PEN; p.setAttribute('aria-label', 'Rename ' + i.title); p.onclick = rename; li.append(p); } return li; });
    if (!c) { const li = document.createElement('li'); li.innerHTML = `<button class="go" type="button"><span class="th">${PLUS}</span><b>Add postcard</b></button>`; li.firstChild.onclick = () => { const p = item('Postcard ' + ++made); p.paper = it().paper; p.tint = it().tint; p.format = it().format; cards.push(p); go(cards.length - 1); $('list').lastChild.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }; rows.push(li); }
    $('list').replaceChildren(...rows);
  }
  function go(n) { if (kind === 'calendar' && !cal.type) cal.type = 'wall'; at[kind] = n; sync(); const e = $('list').children[n]; if (e) e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  function rename() { const i = it(), li = $('list').children[at.postcard], t = li && li.querySelector('b'); if (isCal(i) || !t) return; const f = document.createElement('input'); f.value = i.title; f.maxLength = 40; f.setAttribute('aria-label', 'Postcard name'); const go = li.firstChild; t.remove(); go.style.flex = 'none'; li.insertBefore(f, go.nextSibling); f.select(); f.focus(); let done = false; const end = (keep) => { if (done) return; done = true; if (keep && f.value.trim()) i.title = f.value.trim(); f.remove(); list(); $('docName').textContent = it().title; }; f.onblur = () => end(true); f.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') end(true); else if (e.key === 'Escape') end(false); }; }
  $('rename').onclick = rename; all('input[name=kind]').forEach((e) => e.addEventListener('change', () => { kind = e.value; sync(); }));
  const pickType = (t) => { if ((cal.type === 'desk') !== (t === 'desk')) cal.format = 0; cal.type = t; sync(); }; all('#types button').forEach((b) => (b.onclick = () => pickType(b.dataset.type))); $('type').onchange = (e) => pickType(e.target.value);

  async function open(file) { if ($('hello').open) $('hello').close();
    if (!file) return; if (kind === 'calendar' && !cal.type) { cal.type = 'wall'; sync(); } const i = it(); say('Opening photo');
    try {
      const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 3000 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
      i.photo = c; i.pid = ++ids; i.mask = document.createElement('canvas'); const q = 1200 / Math.max(c.width, c.height); i.mask.width = Math.round(c.width * q); i.mask.height = Math.round(c.height * q); i.touched = false;
    } catch (e) { say(/heic|heif/i.test(file.name + file.type) ? 'This browser cannot open HEIC. Use Safari, or save the photo as JPEG.' : 'That file could not be opened. Try a JPEG or PNG photo.', 1); return; }
    i.name = (file.name || 'photo').replace(/\.[^.]+$/, ''); i.view = { z: 1, x: 0.5, y: 0.5 }; i.parts = []; i.plan = null; i.past.length = i.ahead.length = 0; if (!isCal(i)) i.upright = i.photo.height > i.photo.width * 1.05; if (i === it()) sync();
  }

  // ---- overlay: the photo while it moves, the marks while rubbing ----
  function clearOver() { over.width = cv.width || 10; over.height = cv.height || 10; if (peek && sel) peekNow(); }
  function ghost(a, pan = tool === 'pan') { const i = it(), [W, H] = grid(), [w, h] = screen(); if (over.width !== w) { over.width = w; over.height = h; } ox.clearRect(0, 0, over.width, over.height); const P = place(i, W, H), f = pan || !(i.plan && i.plan.count) ? [over.width / W, 0, 0] : R.lastFit, D = [P[0] * f[0] + f[1], P[1] * f[0] + f[2], P[2] * f[0], P[3] * f[0]]; ox.globalAlpha = a; ox.drawImage(i.photo, ...D); if (!pan) { ox.globalAlpha = 0.5; ox.drawImage(i.mask, ...D); } ox.globalAlpha = 1; return { P, f }; }
  const spot = (e) => { const r = over.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * over.width, (e.clientY - r.top) / r.height * over.height]; };
  let last = null, moved = false;
  function ring(p) { ox.lineWidth = 2; for (const [c, o] of [['#1f2647', 0], ['#fff', 2]]) { ox.strokeStyle = c; ox.beginPath(); ox.arc(p[0], p[1], $('tip').value * over.width / 2 + o, 0, 7); ox.stroke(); } }
  function rub(a, b) { const i = it(), { P, f } = ghost(0.35), k = i.mask.width / P[2], to = (p) => [((p[0] - f[1]) / f[0] - P[0]) * k, ((p[1] - f[2]) / f[0] - P[1]) * k], m = i.mask.getContext('2d'), A = to(a), B = to(b); m.lineCap = 'round'; m.lineWidth = $('tip').value * over.width / f[0] * k; m.strokeStyle = tool === 'rub' ? '#ff3b30' : '#00b38a'; m.beginPath(); m.moveTo(A[0], A[1]); m.lineTo(B[0] + 0.01, B[1]); m.stroke(); i.touched = true; i.rev = ++ids; ghost(0.35); ring(b); }
  // ---- undo: the rubbing, the restyled parts and where the photo sits ----
  function snap(i) { let m = null; if (i.touched) { m = document.createElement('canvas'); m.width = i.mask.width; m.height = i.mask.height; m.getContext('2d').drawImage(i.mask, 0, 0); } return { m, rev: i.rev, seed: i.seed, view: { ...i.view }, parts: i.parts.map((p) => ({ ...p })) }; }
  function keep() { const i = it(); i.past.push(snap(i)); if (i.past.length > 20) i.past.shift(); i.ahead.length = 0; ready(); }
  function put(s) { const i = it(), x = i.mask.getContext('2d'); x.clearRect(0, 0, i.mask.width, i.mask.height); if (s.m) x.drawImage(s.m, 0, 0); i.touched = !!s.m; i.rev = s.rev; i.seed = s.seed; i.parts = s.parts; i.view = { ...s.view }; fill($('zoom'), i.view.z); }
  const step = (from, to) => { const i = it(); if (!i[from].length || last || pinch) return; clearTimeout(timer); burst = 0; closePart(); i[to].push(snap(i)); put(i[from].pop()); ready(); plan(true); }; $('undo').onclick = () => step('past', 'ahead'); $('redo').onclick = () => step('ahead', 'past');

  // ---- zoom: slider, wheel, and two fingers ----
  let burst = 0, pinch = null; const pts = new Map();
  function zoomTo(z) { const i = it(); if (!i.photo || last) return; closePart(); if (performance.now() - burst > 700) keep(); burst = performance.now(); cancelAnimationFrame(anim); i.view.z = Math.min(4, Math.max(1, z)); fill($('zoom'), i.view.z); ghost(1, true); if (!held) later(400, true); }
  over.addEventListener('wheel', (e) => { if (!it().photo) return; e.preventDefault(); zoomTo(it().view.z * Math.exp(-Math.max(-40, Math.min(40, e.deltaY)) * (e.ctrlKey ? 0.01 : 0.002))); }, { passive: false });
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  function startPinch() { closePart(); if (last && tool !== 'pan') put(it().past.pop()); else if (!moved) keep(); if (tool !== 'pan') keep(); last = null; moved = false; card.classList.remove('drag'); clearTimeout(timer); pinch = { ...two(), z: it().view.z }; }
  function movePinch() { const v = it().view, n = two(), [W, H] = grid(), P = place(it(), W, H), k = W / over.width; v.x -= (n.x - pinch.x) * k / P[2]; v.y -= (n.y - pinch.y) * k / P[3]; v.z = Math.min(4, Math.max(1, pinch.z * n.d / pinch.d)); pinch.x = n.x; pinch.y = n.y; fill($('zoom'), v.z); ghost(1, true); }
  const lift = (e) => { pts.delete(e.pointerId); if (pinch && pts.size < 2) { pinch = null; pts.clear(); plan(true); return true; } return false; };
  over.addEventListener('pointerdown', (e) => { if (!it().photo || e.button) return; finishNow(); over.setPointerCapture(e.pointerId); pts.set(e.pointerId, spot(e)); if (pts.size === 2) return startPinch(); if (pts.size > 2) return; if (tool !== 'pan') keep(); last = spot(e); moved = false; if (tool !== 'pan') { clearTimeout(timer); rub(last, last); } });
  over.addEventListener('pointermove', (e) => { const i = it(); if (!i.photo) return; const p = spot(e); if (pts.has(e.pointerId)) pts.set(e.pointerId, p); if (pinch) return movePinch(); if (!last) { if (tool !== 'pan' && i.plan) { cancelAnimationFrame(anim); ghost(0.35); ring(p); } else if (tool === 'pan') { const g = wordAt(p); hot(g); over.style.cursor = g ? 'pointer' : ''; } return; } if (tool === 'pan') { if (!moved && Math.hypot(p[0] - last[0], p[1] - last[1]) < 6 * ratio()) return; if (!moved) { closePart(); keep(); card.classList.add('drag'); } moved = true; const [W, H] = grid(), P = place(i, W, H), k = W / over.width; i.view.x -= (p[0] - last[0]) * k / P[2]; i.view.y -= (p[1] - last[1]) * k / P[3]; ghost(1); } else rub(last, p); last = p; });
  const up = (e) => { if (lift(e) || !last) return; const p = last; last = null; card.classList.remove('drag'); if (tool !== 'pan') later(450); else if (moved) plan(true); else if (e.type === 'pointerup') { const g = wordAt(p); if (g) openInk(g); else pickAt(p); } }; over.addEventListener('pointerup', up); over.addEventListener('pointercancel', up);
  over.addEventListener('pointerleave', () => { hot(null); over.style.cursor = ''; if (!last && tool !== 'pan' && it().plan) { clearOver(); draw(); } });

  // ---- one part of the painting ----
  let sel = null, peek = false;
  const pane = () => { const i = it(), [W, H] = grid(), P = place(i, W, H), f = R.lastFit; return { k: f[0], x: P[0] * f[0] + f[1], y: P[1] * f[0] + f[2], w: P[2] * f[0], h: P[3] * f[0] }; };
  function pickAt(p) {
    const i = it(); if (!i.plan || !i.plan.count) return; const f = pane(), u = (p[0] - f.x) / f.w, v = (p[1] - f.y) / f.h, old = [...i.parts].reverse().find((q) => u > q.x && u < q.x + q.w && v > q.y && v < q.y + q.h); if (sel && u > sel.x && u < sel.x + sel.w && v > sel.y && v < sel.y + sel.h) return closePart(); closePart(); if (old) sel = { x: old.x, y: old.y, w: old.w, h: old.h };
    else { const w = Math.min(1, cv.width * 0.2 / f.w), h = Math.min(1, cv.height * 0.3 / f.h), lo = (o, s, c) => Math.max(0, -o / s + 0.012 * c / s), hi = (o, s, c) => Math.min(1, (c - o) / s - 0.012 * c / s); sel = { w, h, x: Math.max(lo(f.x, f.w, cv.width), Math.min(hi(f.x, f.w, cv.width) - w, u - w / 2)), y: Math.max(lo(f.y, f.h, cv.height), Math.min(hi(f.y, f.h, cv.height) - h, v - h / 2)) }; }
    showPick(); $('part').hidden = false; placeMenu();
  }
  function showPick() { const f = pane(), b = $('pick').style; b.left = (f.x + sel.x * f.w) / cv.width * 100 + '%'; b.top = (f.y + sel.y * f.h) / cv.height * 100 + '%'; b.width = sel.w * f.w / cv.width * 100 + '%'; b.height = sel.h * f.h / cv.height * 100 + '%'; $('pick').hidden = false; }
  function placeMenu() { const s = $('stage').getBoundingClientRect(), b = $('pick').getBoundingClientRect(), m = $('part'), w = 222, h = m.offsetHeight, left = b.left - s.left - w - 14, right = b.right - s.left + 14, room = right + w < s.width - 8; m.style.left = (left > 8 ? left : room ? right : Math.max(8, s.width - w - 8)) + 'px'; m.style.setProperty('--from', left > 8 ? 'right' : 'left'); m.style.top = Math.max(8, Math.min(s.height - h - 8, b.top - s.top)) + 'px'; }
  function closePart() { const was = peek; sel = null; peek = false; $('pick').hidden = $('part').hidden = true; label(); if (was) clearOver(); }
  const label = () => { const b = document.querySelector('[data-do=peek]'); b.setAttribute('aria-pressed', peek); b.querySelector('em').textContent = peek ? 'Show the painting' : 'Show the photo'; };
  function peekNow() { const f = pane(); ox.save(); ox.beginPath(); ox.roundRect(f.x + sel.x * f.w, f.y + sel.y * f.h, sel.w * f.w, sel.h * f.h, 12 * ratio()); ox.clip(); ox.drawImage(it().photo, f.x, f.y, f.w, f.h); ox.restore(); }
  all('[data-do]').forEach((b) => (b.onclick = () => {
    const i = it(), d = b.dataset.do; if (!sel) return; if (d === 'peek') { peek = !peek; label(); return clearOver(); } peek = false; label(); keep();
    if (d === 'rub') { const m = i.mask.getContext('2d'), W = i.mask.width, H = i.mask.height; m.fillStyle = '#ff3b30'; m.beginPath(); m.roundRect(sel.x * W, sel.y * H, sel.w * W, sel.h * H, Math.min(sel.w * W, sel.h * H) * 0.18); m.fill(); i.touched = true; i.rev = ++ids; closePart(); return plan(true); }
    const near = (a, c) => Math.abs(a - c) < 1e-6; let p = i.parts.find((q) => near(q.x, sel.x) && near(q.y, sel.y) && near(q.w, sel.w) && near(q.h, sel.h)); if (!p) { p = { ...sel }; i.parts.push(p); if (i.parts.length > 8) i.parts.shift(); }
    if (d === 'again') p.mix = 1 + Math.floor(Math.random() * 1e6); if (d === 'loose') { p.loose = Math.min(5, (p.loose || 1) * 1.9); p.size = Math.min(2.4, (p.size || 1) * 1.15); } if (d === 'story') p.story = Math.min(0.9, (p.story || 0) + 0.35); if (d === 'thick') p.size = Math.min(2.4, (p.size || 1) * 1.4); plan(true);
  }));
  { const h = $('pick').firstElementChild; let s = null; h.addEventListener('pointerdown', (e) => { e.stopPropagation(); h.setPointerCapture(e.pointerId); s = true; }); h.addEventListener('pointermove', (e) => { if (!s || !sel) return; const p = spot(e), f = pane(); sel.w = Math.max(0.04 * cv.width / f.w, Math.min(1 - sel.x, (Math.min(p[0], cv.width) - f.x) / f.w - sel.x)); sel.h = Math.max(0.05 * cv.height / f.h, Math.min(1 - sel.y, (Math.min(p[1], cv.height) - f.y) / f.h - sel.y)); showPick(); }); h.addEventListener('pointerup', () => { s = null; if (sel) placeMenu(); }); h.addEventListener('keydown', (e) => { const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (!d || !sel) return; e.preventDefault(); sel.w = Math.max(0.03, Math.min(1 - sel.x, sel.w + d[0] * 0.01)); sel.h = Math.max(0.03, Math.min(1 - sel.y, sel.h + d[1] * 0.01)); showPick(); }); }
  document.addEventListener('pointerdown', (e) => { if (aim && !e.target.closest('#ink,#dye')) closeInk(); if (sel && !e.target.closest('#card,#part')) closePart(); if (!e.target.closest('.save')) files(false); });

  // ---- little paintings: the edge and sky choices, and the three calendars ----
  let tileT = 0, tileJob = 0, demo = null; const scene = (id) => { const s = SCENES.find((q) => q.id === id), c = s.draw(); return { ...item(''), photo: c, pid: -1 }; };
  function little(p, edge, to, pap) { if (!tiny) tiny = new PostcardRenderer(document.createElement('canvas')); tiny.load(p); tiny.draw(to.width, to.height, { edge, paper: pap }); to.getContext('2d').drawImage(tiny.cv, 0, 0); }
  async function tiles() {
    const id = ++tileJob, i = it(); if (!R || document.body.classList.contains('choosing')) return; const q = i.photo ? i : demo || (demo = scene('lake')), base = JSON.stringify([q.pid, q.view, q.rev, i.size, i.story]), memo = q.memo && q.memo.base === base ? q.memo : (q.memo = { base }), cur = [edgeOf(i), skyOf(i)];
    for (const [n, edge, sky] of [['island', 'island', cur[1]], ['torn', 'torn', cur[1]], ['full', 'full', cur[1]], ['paper', cur[0], 'paper'], ['painted', cur[0], 'painted']]) {
      const c = document.querySelector(`[data-tile=${n}]`); if (!c.clientWidth) continue; const wide = c.clientWidth > 120, k = [edge, sky, wide].join(); if (!memo[k]) { const v = { ...q.view }, msg = job(q, wide ? 330 : 280, wide ? 120 : 150, { edge, sky, size: i.size, story: i.story }, false); q.view = v; const p = await run(msg); if (id !== tileJob) return; memo[k] = p; }
      c.width = c.clientWidth * 2; c.height = c.clientHeight * 2; if (memo[k].count) little(memo[k], edge, c, paper(i));
    }
  }
  // each card gets its own sparkles, every one on its own beat, so they twinkle one by one
  all('.mk-stars').forEach((v) => { let n = 0; v.innerHTML = [...v.querySelectorAll('use')].map((u) => document.querySelector(u.getAttribute('href')).innerHTML).join('').replace(/<use href="#mkStar" transform="([^"]+)"[^>]*>(<\/use>)?/g, (_, at) => { n++; return `<g transform="${at}"><use href="#mkStar" class="tw" style="--t:${(2.8 + (n * 0.37) % 1.8).toFixed(2)}s;--at:-${((n * 1.13) % 4.6).toFixed(2)}s"/></g>`; }); });
  // while a card is pointed at, its picture goes back to blank paper and is painted stroke by stroke. Leaving brings the finished picture back
  const finished = new Map(); let hand1 = null, turnNo = 0, busyCard = null;
  function settle(c) { const f = finished.get(c), x = c.getContext('2d'), t0 = performance.now(), go = () => { if (busyCard === c) return; const t = Math.min(1, (performance.now() - t0) / 180); x.globalAlpha = t < 1 ? 0.3 : 1; x.drawImage(f.done, 0, 0); x.globalAlpha = 1; if (t < 1) requestAnimationFrame(go); }; go(); }
  function repaint(c) {
    const f = finished.get(c); if (!f || still() || busyCard === c) return; if (busyCard) unpaint(busyCard); const id = ++turnNo, x = c.getContext('2d'), pap = rgb(PAPERS[1][1]), t0 = performance.now(); busyCard = c;
    try { if (!hand1) hand1 = new PostcardRenderer(document.createElement('canvas')); hand1.load(f.p); } catch (e) { busyCard = null; return; }
    const go = () => { if (id !== turnNo) return; const t = performance.now() - t0, s = Math.min(1, Math.max(0, t - 220) / 2300);
      if (t < 220) { x.globalAlpha = 0.3; x.fillStyle = PAPERS[1][1]; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1; }
      else if (s < 1) { hand1.draw(c.width, c.height, { edge: f.edge, share: 0.002 * Math.pow(500, s), ss: 1, paper: pap, under: false }); x.drawImage(hand1.cv, 0, 0); }
      else { busyCard = null; return settle(c); } requestAnimationFrame(go); }; go();
  }
  function unpaint(c) { if (busyCard !== c) return; turnNo++; busyCard = null; settle(c); }
  all('#types button').forEach((b) => { const c = b.querySelector('canvas'); b.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && repaint(c)); b.addEventListener('pointerleave', () => unpaint(c)); b.addEventListener('focus', () => b.matches(':focus-visible') && repaint(c)); b.addEventListener('blur', () => unpaint(c)); });
  let mocked = false; async function mocks() { if (mocked) return; mocked = true; try { for (const c of all('[data-mock]')) { const n = c.dataset.mock, q = scene(n), full = n !== 'lake', k = 420 / Math.max(c.width, c.height); if (n === 'hill') q.view = { z: 1, x: 1, y: 0.5 }; if (n === 'harbour') q.view = { z: 1, x: 0.4, y: 0.5 }; const edge = full ? 'full' : 'island', p = await run(job(q, Math.round(c.width * k), Math.round(c.height * k), { edge, sky: full ? 'painted' : 'paper', size: 1 }, false)); little(p, edge, c, rgb(PAPERS[1][1])); const done = document.createElement('canvas'); done.width = c.width; done.height = c.height; done.getContext('2d').drawImage(c, 0, 0); finished.set(c, { p, edge, done }); c.classList.add('in'); } } catch (e) { mocked = false; } }

  // ---- quotes: one for a month, the same for all, or a different one each month ----
  const QUOTES = ['Start where you are.', 'Small steps still move you forward.', 'Do it with heart.', 'Make room for joy.', 'Bloom at your own pace.', 'Let the light in.', 'Rest is part of the work.', 'Collect moments, not things.', 'Progress, not perfection.', 'Be kind to yourself today.', 'Keep going, you are closer than you think.', 'Look how far you have come.'].map((q) => `“${q}”`);
  const LIMIT = 90; function quoteSync(typed) { const i = it(), q = i.quote || ''; $('quoteSays').textContent = q || 'Add a quote'; $('quoteFor').textContent = !q ? '' : cal.months.every((m) => m.quote === q) ? 'Every month' : i.title; $('quoteGo').classList.toggle('set', !!q); if (!typed) $('quoteText').value = q; $('quoteLeft').textContent = `${$('quoteText').value.length}/${LIMIT}`; $('quoteT').textContent = `Quote for ${$('quoteAll').checked ? 'every month' : i.title}`; $('quoteOff').disabled = !q; [...$('quotes').children].forEach((b) => b.setAttribute('aria-pressed', b.textContent === q)); }
  function quoteSet(q, typed) { q = q.replace(/\s+/g, ' ').slice(0, LIMIT); if (/^[\s"“”]*$/.test(q)) q = ''; for (const i of $('quoteAll').checked ? cal.months : [it()]) i.quote = q.trim(); quoteSync(typed); month(); }
  function quoteBox(on) { if (on === !$('quoteBox').hidden) return; $('quoteBox').hidden = !on; $('quoteGo').setAttribute('aria-expanded', on); if (on) { closeInk(); closePart(); files(false); quoteSync(); } }
  $('quotes').append(...QUOTES.map((q) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = q; b.onclick = () => quoteSet(q); return b; }));
  $('quoteGo').onclick = () => quoteBox($('quoteBox').hidden); $('quoteX').onclick = () => { quoteBox(false); $('quoteGo').focus(); }; $('quoteText').maxLength = LIMIT; 
  // a new quote gets its double quotes as soon as it is started. They are ordinary text, so they can be edited out
  let fresh = true; $('quoteText').onfocus = (e) => { fresh = !e.target.value; }; const penned = (e) => { const t = e.target; if (!e.isComposing) { if (fresh && t.value.trim() && !/["“”]/.test(t.value)) { t.value = `“${t.value.trimStart()}”`; t.setSelectionRange(t.value.length - 1, t.value.length - 1); } fresh = !t.value; } quoteSet(t.value, true); }; $('quoteText').oninput = penned; $('quoteText').addEventListener('compositionend', penned);
  $('quoteText').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('quoteX').click(); } }; $('quoteAll').onchange = (e) => { if (e.target.checked && it().quote) quoteSet(it().quote); else quoteSync(); }; $('quoteOff').onclick = () => quoteSet('');
  $('quoteMix').onclick = () => { $('quoteAll').checked = false; cal.months.forEach((i, n) => (i.quote = QUOTES[n])); quoteSync(); month(); };

  // ---- controls ----
  const choose = () => $('file').click(); $('drop').onclick = choose; $('new').onclick = choose; $('file').onchange = (e) => { open(e.target.files[0]); e.target.value = ''; };
  for (const n of ['edge', 'sky']) all(`input[name=${n}]`).forEach((e) => e.addEventListener('change', () => { closePart(); it()[n] = e.value; plan(); if (!it().photo) tiles(); }));
  // while a slider is held the painting follows it: thickness on every frame, colour as fast as it can be repainted.
  // The exact version is planned on release, or shortly after a key press
  for (const n of ['size', 'story']) { const s = $(n); s.addEventListener('pointerdown', () => { held = true; }); s.oninput = () => { fill(s); it()[n] = +s.value; names(); $('brush').classList.add('live'); if (n === 'size') { live(); if (!held) later(300, true); } else if (!now) plan(false, true); }; s.onchange = () => { $('brush').classList.remove('live'); if (held) later(0, true); held = false; }; }
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (held) setTimeout(() => { if (held) { held = false; $('brush').classList.remove('live'); later(0, true); } }); }); $('tipset').onchange = (e) => { it().size = +e.target.value; fill($('size'), it().size); names(); live(); later(60, true); }; $('tip').oninput = (e) => fill(e.target);
  $('again').onclick = () => { const i = it(); if (!i.photo) return; closePart(); keep(); i.seed = (i.seed * 31 + 17) % 9973; plan(); }; $('zoom').addEventListener('pointerdown', () => { held = !!it().photo; }); $('zoom').oninput = (e) => zoomTo(+e.target.value); $('zoom').onchange = () => { if (held) later(0, true); held = false; }; all('#view [data-by]').forEach((b) => (b.onclick = () => zoomTo(it().view.z + +b.dataset.by)));
  all('input[name=tool]').forEach((e) => e.addEventListener('change', () => { tool = e.value; closePart(); card.className = tool === 'pan' ? 'pan' : 'brush'; $('view').hidden = tool !== 'pan' || !it().photo; $('paint').hidden = tool !== 'pan'; $('rubbing').hidden = tool === 'pan'; if (it().plan) { clearOver(); finishNow(); } }));
  $('clear').onclick = () => { const i = it(); if (!i.touched) return; keep(); i.mask.getContext('2d').clearRect(0, 0, i.mask.width, i.mask.height); i.touched = false; i.rev = ++ids; plan(true); };
  for (let y = first.getFullYear() - 1; y < first.getFullYear() + 6; y++) $('year').add(new Option('Calendar ' + y, y));
  $('year').onchange = (e) => { cal.year = +e.target.value; month(); }; $('start').onchange = (e) => { cal.start = +e.target.value; month(); }; $('format').onchange = (e) => { own().format = +e.target.value; sync(); }; $('turn').onclick = () => { own().upright = !own().upright; sync(); }; $('bleed').onchange = () => { ready(); if (!$('files').hidden) files(true); };
  PAPERS.forEach(([n, c], k) => { const l = document.createElement('label'); if (k === 1) l.className = 'w'; l.title = n; l.style.setProperty('--c', c); l.innerHTML = `<input type="radio" name="paper" value="${k}" aria-label="${n}"><span></span>`; l.firstChild.addEventListener('click', () => { wear(k); repaper(); }); $('papers').append(l); });
  // colours go to the whole calendar, or only to the month on screen. Choosing for all months replaces what single months had
  let alone = false; const whom = () => (!isCal() || alone ? [it()] : cal.months);
  function wear(k, tint) { const i = it(), to = isCal(i) && !alone ? cal : i; to.paper = k; if (tint) to.tint = tint; if (isCal(i)) for (const m of whom()) m.solo = alone; }
  function letter(parts, v) { const i = it(); for (const p of parts) { if (alone) i.inks[p] = v; else { cal.inks[p] = v; for (const m of cal.months) { delete m.inks[p]; if (m !== i && m.solo && faint(p, m)) m.inks[p] = ''; } } } }
  function scope() { const i = it(); all('.scope').forEach((s) => { s.hidden = !isCal(i); s.querySelector('b').textContent = i.title + ' only'; s.querySelectorAll('input').forEach((e) => { e.checked = (e.value === 'one') === alone; }); }); }
  all('.scope input').forEach((e) => e.addEventListener('change', () => { alone = e.value === 'one'; scope(); }));
  // the little pictures in the month list follow a new paper too, one at a time so nothing stutters
  let rows = 0; function rethumb() { clearTimeout(rows); const left = cal.months.filter((m) => m !== it() && m.thumb && m.plan && m.plan.count), next = () => { const m = left.shift(); if (!m || !R) return; const [w, h] = screen(), k = 240 / Math.max(w, h), c = m.thumb, s = [w * k, h * k].map(Math.round), z = Math.max(c.width / s[0], c.height / s[1]), x = c.getContext('2d'); if (!tiny) tiny = new PostcardRenderer(document.createElement('canvas')); tiny.load(m.plan); tiny.draw(...s, { edge: edgeOf(m), long: longSide() * k, paper: paper(m), wide: m.size / (m.at || m).size }); x.imageSmoothingQuality = 'high'; x.drawImage(tiny.cv, (c.width - s[0] * z) / 2, (c.height - s[1] * z) / 2, s[0] * z, s[1] * z); rows = setTimeout(next, 30); }; rows = setTimeout(next, 200); }
  /* a new paper that hides the chosen lettering hands it back to Auto */ function repaper() { for (const m of whom()) for (const p of PARTS) if (faint(p, m)) m.inks[p] = ''; dress(); inkSync(); month(); back(); if (R) finishNow(); tiles(); if (isCal() && !alone) rethumb(); }
  // ---- the colour picker: one for the whole app. The page follows the colour while it is dragged ----
  const dye = (() => {
    const box = $('dye'), sq = $('dyeSq'), hue = $('dyeHue'), as = $('dyeAs'), to = $('dyeIn'), clamp = (v, hi = 1) => Math.min(hi, Math.max(0, v)); let at = null, ask = null, h = 0, s = 0, v = 0;
    const toRgb = () => [5, 3, 1].map((n) => { const k = (n + h / 60) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))); });
    const hex = () => '#' + toRgb().map((c) => c.toString(16).padStart(2, '0')).join('');
    const from = (q) => { const [r, g, b] = rgb(q), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b); if (d) h = (60 * (hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) + 360) % 360; if (hi) s = d / hi; v = hi; };
    const codes = () => (as.value === 'Hex' ? [hex().slice(1).toUpperCase()] : as.value === 'RGB' ? toRgb() : [Math.round(h), Math.round(s * 100), Math.round(v * 100)]);
    const show = (typed) => { box.style.setProperty('--h', h); box.style.setProperty('--now', hex()); const p = sq.firstElementChild; p.style.left = s * 100 + '%'; p.style.top = (1 - v) * 100 + '%'; sq.setAttribute('aria-valuenow', Math.round(s * 100)); sq.setAttribute('aria-valuetext', `Strength ${Math.round(s * 100)}%, brightness ${Math.round(v * 100)}%`); if (document.activeElement !== hue || !typed) hue.value = h; if (typed !== 'code') codes().forEach((c, k) => { to.children[k].value = c; }); };
    const fields = () => { const names = { Hex: ['Hex code'], RGB: ['Red', 'Green', 'Blue'], HSB: ['Hue', 'Saturation', 'Brightness'] }[as.value]; to.replaceChildren(...names.map((n) => { const e = document.createElement('input'); e.type = 'text'; e.spellcheck = false; e.autocomplete = 'off'; e.setAttribute('aria-label', n); if (names.length > 1) e.inputMode = 'numeric'; e.onfocus = () => e.select(); e.oninput = read; e.onchange = () => { show(); ask.done(); }; return e; })); };
    const send = (typed) => { show(typed); ask.on(hex()); };
    function read() {
      const t = [...to.children].map((e) => e.value.trim());
      if (as.value === 'Hex') { let q = t[0].replace(/^#/, ''); if (/^[\da-f]{3}$/i.test(q)) q = q.replace(/./g, '$&$&'); if (!/^[\da-f]{6}$/i.test(q)) return; from('#' + q); }
      else { if (t.some((n) => !/^\d{1,3}$/.test(n))) return; const n = t.map(Number); if (as.value === 'RGB') from('#' + n.map((c) => clamp(c, 255).toString(16).padStart(2, '0')).join('')); else { h = clamp(n[0], 360) % 360; s = clamp(n[1] / 100); v = clamp(n[2] / 100); } }
      send('code');
    }
    // the main colours of the photo, each clearly different from the others
    function found(i) {
      if (!i.photo) return []; if (i.dyes && i.dyes.pid === i.pid) return i.dyes; const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i.photo, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data, sum = new Map(), out = [];
      for (let k = 0; k < d.length; k += 4) { const id = (d[k] >> 5) * 64 + (d[k + 1] >> 5) * 8 + (d[k + 2] >> 5), q = sum.get(id) || [0, 0, 0, 0]; q[0] += d[k]; q[1] += d[k + 1]; q[2] += d[k + 2]; q[3]++; sum.set(id, q); }
      const list = [...sum.values()].sort((p, q) => q[3] - p[3]).map((q) => [0, 1, 2].map((k) => Math.round(q[k] / q[3])));
      for (const far of [70, 45, 25]) for (const q of list) if (out.length < 7 && out.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) > far)) out.push(q);
      i.dyes = out.map((q) => '#' + q.map((n) => n.toString(16).padStart(2, '0')).join('')); i.dyes.pid = i.pid; return i.dyes;
    }
    // over the side panel, so the whole calendar stays in view; next to the small menu when it was opened from there
    function place() {
      const b = at.getBoundingClientRect(), m = at.closest('#ink'), w = box.offsetWidth, t = box.offsetHeight; let x = b.right - w + 4, y = b.bottom + 10, o = 'top right';
      if (m) { const q = m.getBoundingClientRect(), right = q.right + 10 + w < innerWidth - 10; x = right ? q.right + 10 : q.left - 10 - w; y = q.top; o = right ? 'top left' : 'top right'; }
      box.style.left = clamp(x, innerWidth - w - 10) + 'px'; box.style.top = Math.max(10, Math.min(innerHeight - t - 10, y)) + 'px'; box.style.setProperty('--from', o);
    }
    function close(back) { if (!at) return; const b = at; at = null; if (box.contains(document.activeElement) && back) b.focus(); box.hidden = true; b.setAttribute('aria-expanded', false); }
    function open(b, q) { if (at === b) return close(true); close(); at = b; ask = q; $('dyeT').textContent = q.title; from(q.value); const f = found(it()), row = $('dyePic'); row.hidden = !f.length; row.lastElementChild.replaceChildren(...f.map((c) => { const e = document.createElement('button'); e.type = 'button'; e.style.setProperty('--c', c); e.setAttribute('aria-label', 'Use ' + c); e.onclick = () => { from(c); send(); ask.done(); }; return e; })); show(); box.hidden = false; b.setAttribute('aria-expanded', true); place(); sq.focus({ preventScroll: true }); }
    const drag = (e) => { const b = sq.getBoundingClientRect(); s = clamp((e.clientX - b.left) / b.width); v = 1 - clamp((e.clientY - b.top) / b.height); send(); };
    sq.addEventListener('pointerdown', (e) => { if (e.button) return; sq.setPointerCapture(e.pointerId); drag(e); }); sq.addEventListener('pointermove', (e) => { if (sq.hasPointerCapture(e.pointerId)) drag(e); }); sq.addEventListener('lostpointercapture', () => ask.done());
    sq.addEventListener('keydown', (e) => { const g = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!g) return; e.preventDefault(); const n = e.shiftKey ? 0.1 : 0.01; s = clamp(s + g[0] * n); v = clamp(v + g[1] * n); send(); ask.done(); });
    // a white, grey or black has no hue to change, so the strip gives it a little colour first
    hue.oninput = () => { h = +hue.value % 360; if (s < 0.06) { s = 0.35; v = Math.max(v, 0.6); } send('hue'); }; hue.onchange = () => ask.done();
    as.onchange = () => { fields(); show(); }; fields(); $('dyeX').onclick = () => close(true);
    if (window.EyeDropper) { $('dyeDrop').hidden = false; $('dyeDrop').onclick = async () => { const was = ask; try { const c = await new EyeDropper().open(); if (!at || ask !== was) return; from(c.sRGBHex); send(); ask.done(); } catch (e) { /* they changed their mind */ } }; }
    document.addEventListener('pointerdown', (e) => { if (at && !box.contains(e.target) && !at.contains(e.target)) close(); }, true); addEventListener('resize', () => { if (at) { if (at.offsetWidth) place(); else close(); } });
    addEventListener('keydown', (e) => { if (at && e.key === 'Escape') { e.stopImmediatePropagation(); close(true); } }, true);
    return { open, close, get at() { return at; } };
  })();
  // any colour at all, through the picker above
  function mine(box, name, value, what, { get, now, use, live, done }) {
    const l = document.createElement('label'); let f = 0; l.className = 'mine'; l.title = 'Pick your own colour'; l.innerHTML = `<input type="radio" name="${name}" value="${value}" aria-label="Your own ${what}"><span></span><button type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="Pick your own ${what}"></button>`; box.append(l); const [r, , c] = l.children, take = (v) => { use(v); r.checked = true; };
    r.addEventListener('click', () => { take(get() || now()); done(); });
    c.addEventListener('click', () => { if (get()) { take(get()); done(); } dye.open(c, { title: what[0].toUpperCase() + what.slice(1), value: get() || now(), on: (v) => { take(v); if (!f) f = requestAnimationFrame(() => { f = 0; live(); }); }, done: () => { cancelAnimationFrame(f); f = 0; done(); } }); });
  }
  mine($('papers'), 'paper', CUSTOM, 'paper colour', { get: () => coat().tint || cal.tint, now: () => swatch(it())[1], use: (v) => wear(CUSTOM, v), done: repaper, live: () => { dress(); names(); month(); back(); if (R) { cancelAnimationFrame(anim); draw(1, true); } } });
  // the same colours twice: for all the text in the panel, and for one part beside the calendar
  function inkRow(box, name, parts) {
    const set = (v) => letter(parts(), v), done = () => { inkSync(); month(); };
    TEXTS.forEach(([n, c], k) => { const l = document.createElement('label'); if (!c) l.className = 'auto'; else if (n === 'White') l.className = 'w'; l.title = c ? n : 'Auto: picks a colour that reads well on the paper'; if (c) l.style.setProperty('--c', c); l.innerHTML = `<input type="radio" name="${name}" value="${k}" aria-label="${n}"><span>${c ? '' : 'A'}</span>`; l.firstChild.addEventListener('click', () => { set(c); done(); }); box.append(l); });
    mine(box, name, TEXTS.length, 'text colour', { get: () => { const v = same(parts()); return v && !TEXTS.some((t) => t[1] === v) ? v : cal.ink; }, now: () => { ox.save(); ox.fillStyle = seen[parts()[0]] || '#1f2647'; const v = ox.fillStyle; ox.restore(); return v; }, use: (v) => { cal.ink = v; set(v); }, done, live: done });
  }
  inkRow($('texts'), 'text', () => PARTS); inkRow($('oneInk'), 'ink', () => (aim ? [aim] : []));
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !/^(radio|checkbox|range)$/.test(e.target.type);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { files(false); if (!$('quoteBox').hidden) $('quoteX').click(); closeInk(); return closePart(); } if ($('keep').open || typing(e) || document.body.classList.contains('choosing')) return; const k = e.key.toLowerCase(); if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); return $(e.shiftKey ? 'redo' : 'undo').click(); } if (!it().photo || e.metaKey || e.ctrlKey || e.altKey) return; const t = { v: 'pan', e: 'rub', b: 'back' }[k]; if (t) document.querySelector(`input[name=tool][value=${t}]`).click(); else if (k === '[' || k === ']') { $('tip').value = +$('tip').value + (k === ']' ? 0.01 : -0.01); fill($('tip')); } });
  let depth = 0; addEventListener('dragenter', (e) => { e.preventDefault(); depth++; document.body.classList.add('over'); }); addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; document.body.classList.remove('over'); } }); addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => { e.preventDefault(); depth = 0; document.body.classList.remove('over'); open([...e.dataTransfer.files].find((f) => f.type.startsWith('image/')) || e.dataTransfer.files[0]); });
  addEventListener('paste', (e) => { const f = [...e.clipboardData.files].find((f) => f.type.startsWith('image/')); if (f) { e.preventDefault(); open(f); } });
  // the tools fade at an edge only while there is more to scroll to
  const edges = () => { const e = $('side'), t = e.scrollTop; e.classList.toggle('up', t > 2); e.classList.toggle('more', t + e.clientHeight < e.scrollHeight - 2); }; $('side').addEventListener('scroll', edges, { passive: true }); { const w = new ResizeObserver(edges); w.observe($('side')); for (const t of $('side').children) w.observe(t); }
  let rs = 0; new ResizeObserver(() => { clearTimeout(rs); rs = setTimeout(() => { if (!R || document.body.classList.contains('choosing')) return; month(); back(); clearOver(); finishNow(); if (sel) { showPick(); placeMenu(); } }, 120); }).observe($('stage'));

  // ---- downloads ----
  // a PNG that knows its printed size
  async function stamp(blob) { const b = new Uint8Array(await blob.arrayBuffer()), c = new Uint8Array(21), v = new DataView(c.buffer), ppm = Math.round(DPI / 0.0254); v.setUint32(0, 9); c.set([112, 72, 89, 115], 4); v.setUint32(8, ppm); v.setUint32(12, ppm); c[16] = 1; let r = -1; for (let i = 4; i < 17; i++) { r ^= c[i]; for (let k = 0; k < 8; k++) r = (r >>> 1) ^ (r & 1 ? 0xedb88320 : 0); } v.setUint32(17, ~r >>> 0); return new Blob([b.subarray(0, 33), c, b.subarray(33)], { type: 'image/png' }); }
  const blobOf = async (c, t, q) => { const b = await new Promise((f) => c.toBlob(f, t, q)); if (!b) throw new Error('the picture was too large for this browser'); return b; };
  // one finished sheet. B is the bleed, which runs round the outside but not between the painting and the dates
  async function front(i, bleed) {
    const p = await planned(i); if (!p.count) throw new Error('there is nothing painted in ' + i.title); if (isCal(i)) await Month.ready(); const [w, h] = px(i, bleed), B = bleed ? Math.round(3 / 25.4 * DPI) : 0, c = document.createElement('canvas'), x = c.getContext('2d'), r = new PostcardRenderer(document.createElement('canvas')); c.width = w; c.height = h;
    try {
      r.load(p); const o = { edge: edgeOf(i), bleed: B, paper: paper(i), long: Math.max(w, h) - 2 * B }; if (!split(i)) { r.draw(w, h, o); x.drawImage(r.cv, 0, 0); if (isCal(i)) setMonth(x, B, B, w - 2 * B, h - 2 * B, i); return c; }
      const top = stacked(i), pw = top ? w - 2 * B : Math.round((w - 2 * B) * PART), ph = top ? Math.round((h - 2 * B) * PART) : h - 2 * B; r.draw(pw + 2 * B, ph + 2 * B, o); x.drawImage(r.cv, 0, 0); const X = top ? 0 : B + pw, Y = top ? B + ph : 0; r.draw(w - X, h - Y, { blank: true, long: o.long, paper: o.paper }); x.drawImage(r.cv, X, Y); setMonth(x, top ? B : X, top ? Y : B, w - B - (top ? B : X), h - B - (top ? Y : B), i); return c;
    } finally { r.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  }
  async function reverse(i, bleed) { await Promise.all([Month.ready(), stampOk]); const [a, b] = px(i, bleed), w = Math.max(a, b), h = Math.min(a, b), B = bleed ? Math.round(3 / 25.4 * DPI) : 0, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.drawImage(bare(w, h, w - 2 * B, paper(i)), 0, 0); drawBack(x, B, B, w - 2 * B, h - 2 * B, i, true); return c; }
  // a small PDF writer: one picture to a page, at its printed size
  async function pdf(makers, bleed) {
    const enc = new TextEncoder(), out = [], at = []; let n = 0; const add = (b) => { b = typeof b === 'string' ? enc.encode(b) : b; out.push(b); n += b.length; }, obj = (k, ...b) => { at[k] = n; add(`${k} 0 obj\n`); b.forEach(add); add('\nendobj\n'); }, kids = []; add('%PDF-1.4\n%\u00e2\u00e3\n'); let k = 3; const m = bleed ? 3 / 25.4 * 72 : 0;
    for (let q = 0; q < makers.length; q++) { say(`Painting page ${q + 1} of ${makers.length} at print size`); const c = await makers[q](), j = new Uint8Array(await (await blobOf(c, 'image/jpeg', 0.94)).arrayBuffer()), w = +(c.width / DPI * 72).toFixed(2), h = +(c.height / DPI * 72).toFixed(2), s = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`; obj(k, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`, j, '\nendstream'); obj(k + 1, `<</Length ${s.length}>>\nstream\n${s}\nendstream`); obj(k + 2, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/TrimBox[${[m, m, w - m, h - m].map((v) => +v.toFixed(2)).join(' ')}]/Resources<</XObject<</I ${k} 0 R>>>>/Contents ${k + 1} 0 R>>`); kids.push(k + 2 + ' 0 R'); c.width = c.height = 1; k += 3; }
    obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Kids[${kids.join(' ')}]/Count ${kids.length}>>`); const x = n; add(`xref\n0 ${k}\n0000000000 65535 f \n`); for (let q = 1; q < k; q++) add(String(at[q]).padStart(10, '0') + ' 00000 n \n'); add(`trailer\n<</Size ${k}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(out, { type: 'application/pdf' });
  }
  // two half A4 calendars on one A4 sheet: side by side when they are upright, one above the other when they are turned.
  // Each has soft corners and a dotted line to cut along, with scissors between the two, 5 mm in from the edge so a home printer does not lose it
  const halfA4 = (i) => { const [, a, b] = sizes(i)[own(i).format]; return isCal(i) && a === 210 && b === 148; };
  const mates = () => { const m = cal.months.filter((q) => q.photo); return m.length === 1 ? [[m[0], m[0]]] : m.flatMap((q, k) => (k % 2 ? [] : [[q, m[k + 1]]])); };
  async function pair(i, j) {
    const up = stacked(i), dots = (v) => v / 25.4 * DPI, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(dots(up ? 297 : 210)); c.height = Math.round(dots(up ? 210 : 297)); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
    const W = up ? c.width / 2 : c.width, H = up ? c.height : c.height / 2, lay = (p, n) => { const s = Math.min((W - dots(10)) / p.width, (H - dots(10)) / p.height), w = p.width * s, h = p.height * s, X = (up ? n * W : 0) + (W - w) / 2, Y = (up ? 0 : n * H) + (H - h) / 2; x.save(); x.beginPath(); x.roundRect(X, Y, w, h, dots(3)); x.save(); x.clip(); x.drawImage(p, X, Y, w, h); x.restore(); x.lineWidth = dots(0.4); x.lineCap = 'round'; x.setLineDash([dots(0.9), dots(1.5)]); x.strokeStyle = '#e0e3eb'; x.stroke(); x.restore(); };
    const a = await front(i, false); lay(a, 0); if (j === i) lay(a, 1); else if (j) { const b = await front(j, false); lay(b, 1); b.width = b.height = 1; } a.width = a.height = 1;
    x.translate(c.width / 2, c.height / 2); if (up) x.rotate(Math.PI / 2); const k = dots(8) / 24; x.scale(k, k); x.translate(-12, -12); x.lineWidth = 1.7; x.lineCap = 'round'; x.strokeStyle = '#8d96ae'; x.stroke(new Path2D('M9 6a3 3 0 1 1-6 0a3 3 0 1 1 6 0M9 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0M20 4 8.100 15.900M14.500 14.500 20 20M8.100 8.100 12 12')); return c;
  }
  const one = (i, b) => [`${i.title} page`, 'PNG', `${slug(i.title)}-${cal.year}.png`, async () => png(await front(i, b))];
  const png = async (c) => stamp(await blobOf(c, 'image/png')), slug = (t) => t.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'postcard';
  function choices() {
    const i = it(), b = $('bleed').checked, painted = i.photo && i.plan && i.plan.count, o = []; if (isCal(i)) { const m = cal.months.filter((q) => q.photo); o.push(one(i, b)); if (m.length > 1) o.push([`All ${m.length} painted months`, 'PDF', `calendar-${cal.year}.pdf`, () => pdf(m.map((q) => () => front(q, b)), b)]);
      if (halfA4(i) && !b) { o.push(['Two copies on one A4', 'PDF', `${slug(i.title)}-${cal.year}-two-on-a4.pdf`, () => pdf([() => pair(i, i)], false)]); if (m.length > 1) o.push([`All ${m.length}, two on each A4`, 'PDF', `calendar-${cal.year}-two-on-a4.pdf`, () => pdf(mates().map((q) => () => pair(...q)), false)]); } return o; }
    if (painted) o.push(['Front', 'PNG', slug(i.title) + '-front.png', async () => png(await front(i, b))]); o.push(['Back', 'PNG', slug(i.title) + '-back.png', async () => png(await reverse(i, b))]); if (painted) o.push(['Front and back', 'PDF', slug(i.title) + '.pdf', () => pdf([() => front(i, b), () => reverse(i, b)], b)]);
    const m = cards.filter((q) => q.photo); if (m.length > 1) o.push([`All ${m.length} postcards`, 'PDF', 'postcards.pdf', () => pdf(m.flatMap((q) => [() => front(q, b), () => reverse(q, b)]), b)]); return o;
  }
  function files(on) { $('files').hidden = !on; $('save').setAttribute('aria-expanded', !!on); if (on) $('opts').replaceChildren(...choices().map(([t, k], n) => { const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.textContent = t; s.textContent = k; b.append(s); b.onclick = () => give(choices()[n]); return b; })); }
  $('save').onclick = () => files($('files').hidden);
  // On claude.ai plain downloads are blocked. Use its own save where offered, otherwise show the picture to save by hand.
  const hosted = !!(window.claude && window.claude.use), saver = hosted ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : null; let shown = '';
  async function hand(blob, filename) {
    const d = await Promise.race([saver, new Promise((r) => setTimeout(r, 4000, null))]); if (d) try { await d.save({ filename, data: blob }); return; } catch (e) { if (/declin|cancel|denied|abort/i.test((e.code || '') + ' ' + (e.name || '') + ' ' + e.message)) return; }
    if (blob.type !== 'image/png') throw new Error('PDFs cannot be saved from here. Choose a PNG instead.'); if (shown) URL.revokeObjectURL(shown); shown = URL.createObjectURL(blob); $('keepImg').src = shown; $('keep').showModal();
  }
  $('keepX').onclick = () => $('keep').close();
  // ---- the preview: made by the same code as the download, page by page, and only shrunk to fit the screen ----
  { const d = $('peek'), c = $('pvCv'); let leaves = [], two = false, n = 0, made = new Map(), turn = 0, work = Promise.resolve(), down = null;
    const make = (k) => { if (!made.has(k)) { const q = leaves[k], b = $('bleed').checked, at = turn; made.set(k, (work = work.catch(() => 0).then(async () => { if (at !== turn) return null; const f = await (two ? pair(...two[k]) : front(q, b)), s = Math.min(1, 1700 / Math.max(f.width, f.height)), o = document.createElement('canvas'), x = o.getContext('2d'); o.width = Math.round(f.width * s); o.height = Math.round(f.height * s); x.imageSmoothingQuality = 'high'; x.drawImage(f, 0, 0, o.width, o.height); f.width = f.height = 1; return o; }))); } return made.get(k); };
    async function turnTo(k) {
      n = k; const q = leaves[k], at = turn, [, w, h] = [0, ...sheet(q)], b = $('bleed').checked; $('pvInfo').textContent = two ? `${two[k][1] === q ? `${q.title}, twice` : two[k].filter(Boolean).map((e) => e.title).join(' and ')}${leaves.length > 1 ? `, sheet ${k + 1} of ${leaves.length}` : ''}. Two on one A4, cut along the dotted lines` : `${q.title} ${cal.year}${leaves.length > 1 ? `, page ${k + 1} of ${leaves.length}` : ''}. ${sizes(q)[own(q).format][0]}${b ? '. Cut along the dashed line' : ''}`; $('pvPrev').disabled = !k; $('pvNext').disabled = k === leaves.length - 1; $('pvPrev').hidden = $('pvNext').hidden = leaves.length < 2; $('pvOne').textContent = two ? 'Download this sheet' : leaves.length > 1 ? `Download ${q.title}` : 'Download';
      let o = null; const slow = setTimeout(() => { if (at === turn && n === k) { $('pvWait').hidden = false; $('pvWait').textContent = 'Painting at print size'; $('sheet').style.opacity = 0.35; } }, 120);
      try { o = await make(k); } catch (e) { made.delete(k); if (at === turn && n === k) { $('pvWait').textContent = 'Could not make this page: ' + e.message; $('pvWait').hidden = false; } clearTimeout(slow); return; }
      clearTimeout(slow); if (!o || at !== turn || n !== k || !d.open) return; $('pvWait').hidden = true; c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); c.setAttribute('aria-label', `${q.title} ${cal.year}, as it will download`); const s = $('sheet'), t = s.querySelector('i'); s.style.opacity = ''; s.style.setProperty('--r', o.width / o.height); s.style.setProperty('--tx', 300 / (w + 6) + '%'); s.style.setProperty('--ty', 300 / (h + 6) + '%'); t.hidden = !b; s.hidden = false; if (leaves[k + 1]) make(k + 1).catch(() => 0);
    }
    $('look').onclick = () => { files(false); closePart(); closeInk(); leaves = cal.months.filter((q) => q.photo); if (!leaves.length) return; const here = Math.max(0, leaves.indexOf(it())); two = halfA4(it()) && !$('bleed').checked && mates(); if (two) leaves = two.map((q) => q[0]); turn++; made = new Map(); $('sheet').hidden = true; $('pvSay').textContent = ''; $('pvAll').hidden = leaves.length < 2; $('pvAll').textContent = two ? `Download all ${leaves.length} sheets` : `Download all ${leaves.length}`; d.showModal(); turnTo(two ? here >> 1 : here); };
    const step = (k) => { if (leaves[n + k]) turnTo(n + k); }, take = async (what) => { const B = [$('pvOne'), $('pvAll')]; B.forEach((e) => (e.disabled = true)); try { await give(what); } finally { B.forEach((e) => (e.disabled = false)); } };
    $('pvPrev').onclick = () => step(-1); $('pvNext').onclick = () => step(1); $('pvX').onclick = () => d.close(); d.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); e.stopPropagation(); }); d.addEventListener('close', () => { turn++; made = new Map(); });
    $('pvOne').onclick = () => { const q = two && two[n]; take(q ? ['', 'PDF', `${slug(q[0].title)}-${cal.year}-two-on-a4.pdf`, () => pdf([() => pair(...q)], false)] : one(leaves[n], $('bleed').checked)); }; $('pvAll').onclick = () => take(choices().filter((q) => q[1] === 'PDF' && (!two || /^All.*A4$/.test(q[0])))[0]);
    d.addEventListener('pointerdown', (e) => { down = e.target; }); d.addEventListener('click', (e) => { if (e.target !== d || down !== d) return; const b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); });
  }
  async function give([, , name, make]) { files(false); $('save').disabled = true; say('Painting at print size'); await new Promise((r) => setTimeout(r, 40)); try { const blob = await make(); if (hosted) await hand(blob, name); else { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20000); } say(''); } catch (e) { say('Could not save: ' + e.message, 1); } ready(); }

  fill($('tip'));
  setTimeout(() => SCENES.forEach((s) => { const src = s.draw(), b = document.createElement('button'), c = document.createElement('canvas'); c.width = 162; c.height = 108; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, 162, 108); b.type = 'button'; b.setAttribute('aria-label', 'Try the picture: ' + s.name); b.append(c); b.onclick = () => src.toBlob((f) => open(new File([f], s.name.toLowerCase().replace(/ /g, '-') + '.png', { type: 'image/png' }))); $('tries').append(b); }), 60);
  try { R = new PostcardRenderer(cv); } catch (e) { say(e.message, 1); $('drop').disabled = true; }
  sync(); Month.ready().then(() => { month(); if (kind === 'postcard') fitMsg(); }); stampOk.then(back);
  window.keepsake = { open, front, reverse, pdf, cards, cal, it, choices };

  // ---- the tour, led by the snowman. It can be skipped at any step, and doing the thing moves it on ----
  function tour() {
    const box = $('tour'), g = $('guide'), hole = $('hole'), root = document.documentElement, choosing = () => document.body.classList.contains('choosing');
    const STEPS = [
      { at: () => $('types'), t: 'Hi, I’m your guide!', p: 'First, pick the kind of calendar you’d like.', done: () => !choosing(), pause: 250, leave: () => { if (choosing()) $('types').querySelector('button').click(); } },
      { at: () => $('pic'), t: 'Now give me a photo', p: 'Drop one in, or borrow a sample, and I’ll paint it.', done: () => { const i = it(); return !!(i.photo && i.plan && i.plan.count); }, pause: 2600 },
      { at: () => $('papers').closest('.tray'), t: 'Pick a paper colour', p: 'Go on, try a bright one. It changes the whole mood.' },
      { at: () => ($('quoteBox').hidden ? $('quoteRow') : $('quoteBox')), t: 'Add a few kind words', p: 'Choose a quote or write your own for the page.', leave: () => quoteBox(false) },
      { at: () => $('list'), t: 'One photo for every month', p: 'Twelve little paintings make a whole year.' },
      { at: () => $('look').parentNode, t: 'All set!', p: 'Preview your calendar, download it and hang it up.', last: true }];
    let n = -1, timer = 0, had = false, soon = 0, was = '';
    const dots = STEPS.map(() => document.createElement('i')); $('tourDots').replaceChildren(...dots);
    const end = (snow) => { clearInterval(timer); clearTimeout(soon); removeEventListener('keydown', key, true); box.hidden = true; root.classList.remove('touring'); all('.teller').forEach((t) => { t.classList.add('up'); const s = t.firstElementChild; s.classList.add('hop'); if (snow && s.offsetWidth) setTimeout(() => s.click(), 700); }); };
    // keeps the light on the thing and the snowman beside it, wherever it moves
    const place = () => {
      const s = STEPS[n], W = innerWidth, H = innerHeight, b = s.at().getBoundingClientRect(), pad = 7, x0 = Math.max(5, b.left - pad), y0 = Math.max(5, b.top - pad), x1 = Math.min(W - 5, b.right + pad), y1 = Math.min(H - 5, b.bottom + pad), w = g.offsetWidth, h = g.offsetHeight, k = [x0, y0, x1, y1, w, h, W, H].map(Math.round).join();
      if (k !== was) { was = k; hole.style.width = Math.max(0, x1 - x0) + 'px'; hole.style.height = Math.max(0, y1 - y0) + 'px'; hole.style.transform = `translate(${x0}px,${y0}px)`;
        const gap = 16, mid = (v, size, max) => Math.min(max - size - 10, Math.max(10, v - size / 2)), cx = mid((x0 + x1) / 2, w, W), cy = mid((y0 + y1) / 2, h, H);
        const spot = [[x1 + gap, cy], [x0 - gap - w, cy], [cx, y1 + gap], [cx, y0 - gap - h]].find(([x, y]) => x >= 10 && y >= 10 && x + w <= W - 10 && y + h <= H - 10) || [cx, (y0 + y1) / 2 > H / 2 ? 10 : H - h - 10]; g.style.transform = `translate(${spot[0]}px,${spot[1]}px)`; }
      if (s.done && !had && s.done()) { had = true; soon = setTimeout(go, s.pause); }
    };
    const go = () => {
      clearTimeout(soon); if (n >= 0 && STEPS[n].leave) STEPS[n].leave(); if (++n >= STEPS.length) return end(true);
      const s = STEPS[n]; had = !!(s.done && s.done()); $('tourT').textContent = s.t; $('tourP').textContent = s.p; $('tourNext').textContent = s.last ? 'Start creating' : 'Next'; dots.forEach((d, i) => d.classList.toggle('on', i === n));
      s.at().scrollIntoView({ block: 'nearest', inline: 'nearest' }); was = ''; place(); if (n) { g.classList.remove('go'); void g.offsetWidth; g.classList.add('go'); } $('tourNext').focus({ preventScroll: true });
    };
    const key = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]') && $('quoteBox').hidden && $('dye').hidden) { e.stopPropagation(); end(); } };
    $('tourNext').onclick = go; $('tourSkip').onclick = () => end(); addEventListener('keydown', key, true);
    root.classList.add('touring'); box.hidden = false; g.style.transition = hole.style.transition = 'none'; go(); g.querySelector('.snow').classList.add('hop'); requestAnimationFrame(() => requestAnimationFrame(() => { g.style.transition = hole.style.transition = ''; })); timer = setInterval(place, 120);
  }

  // ---- the snowman ----
  // around New Year his bubble takes turns: a wish, then who made this. It waits while someone is on the link
  { const now = new Date(), season = (now.getMonth() === 11 && now.getDate() >= 25) || now.getMonth() === 0; if (season) all('.teller').forEach((t) => { let n = 0; t.classList.add('wishing'); setInterval(() => { if (document.hidden || !t.matches('.up') || !t.offsetWidth || getComputedStyle(t).visibility === 'hidden' || t.querySelector('.says:hover,a:focus')) return; if (++n % 5 === 0) t.classList.toggle('wishing'); }, 1000); }); }
  // left alone, he sways, waves every few seconds, and every third time tosses a little snow
  all('.snow').forEach((b) => { let busy = 0, turn = 0; const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, clear = () => { clearTimeout(busy); b.classList.remove('puff', 'sq', 'greet', 'hop'); };
    const snow = (many) => { const W = b.offsetWidth, H = b.offsetHeight; if (calm() || b.querySelectorAll('.ball').length > 60) return;
      for (let n = 0; n < many; n++) { const e = document.createElement('i'), s = W * (0.07 + Math.random() * 0.1), left = n % 4 === 0, x0 = W * (left ? 0.1 : 0.9), y0 = H * 0.42, vx = (left ? -0.5 : 1) * W * (0.3 + Math.random() * 2.4), vy = -H * (1.3 + Math.random() * 1.5), g = H * 4.6, T = (-vy + Math.sqrt(vy * vy + 2 * g * H * 0.5)) / g, K = []; e.className = 'ball'; e.style.width = s + 'px';
        for (let k = 0; k <= 14; k++) { const t = T * k / 14; K.push({ transform: `translate(${x0 + vx * t - s / 2}px,${y0 + vy * t + g * t * t / 2 - s / 2}px)`, opacity: k > 12 ? (14 - k) / 2 : 1 }); } b.append(e); e.animate(K, { duration: T * 1000 }).onfinish = () => e.remove(); } };
    const toss = (many) => { clear(); b.classList.add('sq'); busy = setTimeout(() => { b.classList.replace('sq', 'puff'); snow(many); busy = setTimeout(clear, 800); }, 110); };
    b.onclick = () => toss(14);
    const free = () => !document.hidden && !calm() && b.offsetWidth && getComputedStyle(b).visibility === 'visible' && !b.matches(':hover,:focus-visible,.sq,.puff') && (b.closest('dialog') || !document.querySelector('dialog[open]'));
    const next = (ms) => setTimeout(() => { if (!free()) return next(1500); { if (++turn % 3) { clear(); b.classList.add('greet'); busy = setTimeout(clear, 2800); } else toss(9); } next(5200 + Math.random() * 1800); }, ms); next(2600); });

  // ---- the welcome: a photo is dropped in, a brush paints it, it is pasted into January, and two more months peek out ----
  { const d = $('hello'), c = $('taleArt'), tale = $('tale'), bye = () => d.close(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let down = null;
    $('mark1').append(...[...document.querySelector('h1').children].map((e) => e.cloneNode(true)));
    const fit = () => { const small = innerWidth < 700; d.style.zoom = small ? '' : Math.min(1, (innerWidth - 40) / 960, (innerHeight - 40) / 520); tale.style.transform = small ? `scale(${d.clientWidth / 600})` : ''; };
    $('helloGo').onclick = bye; d.addEventListener('pointerdown', (e) => { down = e.target; }); d.addEventListener('click', (e) => { if (e.target === d && down === d) { const b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) bye(); } });
    // the calendar pages: paper and dates now, their paintings when they are ready
    const tint = [2, 1, 5].map((i) => PAPERS[i][1]), leaf = (id, month, title) => { const e = $(id), w = e.width = 740, h = e.height = 1018, x = e.getContext('2d'); if (month) { x.fillStyle = tint[month === 1 ? 0 : 2]; x.fillRect(0, 0, w, h); } Month.draw(x, 0, h * PART, w, h * (1 - PART), { year: cal.year, month, start: 1, c: { title, weekend: title, year: '#1f2647', days: '#1f2647', dates: '#1f2647' } }); return x; };
    const pages = () => [leaf('leaf1', 1, '#b8432e'), leaf('leaf2', 0, '#b8432e'), leaf('leaf3', 2, '#b8432e')]; let L = pages(), side = []; Month.ready().then(() => { L = pages(); side.forEach((f) => f()); });
    const steps = (e, list) => { const A = e.animate(list.map(([t, transform, easing = 'cubic-bezier(.5,0,.2,1)']) => ({ offset: t / 2900, transform, easing })), { duration: 2900, fill: 'backwards' }); A.pause(); return A; };
    const acts = calm ? [] : [steps(c, [[0, 'translate(0px,0px) scale(.9) rotate(0deg)'], [800, 'translate(17px,-116px) scale(.69) rotate(-4deg)'], [1400, 'translate(6px,-85px) scale(.453) rotate(0deg)'], [1500, 'translate(6px,-85px) scale(.453) rotate(0deg)'], [2200, 'translate(6px,-81px) scale(.617) rotate(0deg)'], [2900, 'translate(6px,-81px) scale(.617) rotate(0deg)']]),
      steps($('leaf2'), [[0, 'translate(0px,470px) scale(.703)'], [800, 'translate(0px,147px) scale(.703)'], [1400, 'translate(0px,-34px) scale(.735)'], [1500, 'translate(0px,-34px) scale(.735)'], [2200, 'translate(0px,0px) scale(1)'], [2900, 'translate(0px,0px) scale(1)']]),
      ...[['leaf1', 88, -9], ['leaf3', -88, 9]].map(([id, x, r]) => steps($(id), [[0, `translate(${x}px,500px) scale(.7) rotate(0deg)`], [800, `translate(${x}px,140px) scale(.7) rotate(0deg)`], [1400, `translate(${x}px,-50px) scale(.72) rotate(0deg)`], [2200, `translate(${x}px,-14px) scale(.95) rotate(0deg)`, 'cubic-bezier(.3,1.2,.5,1)'], [2900, `translate(0px,0px) scale(1) rotate(${r}deg)`]]))];
    // January tries on a few papers once it has landed, so it is clear the colour is yours to pick
    const dots = [1, 4, 6, 3].map((i) => { const e = document.createElement('i'); e.style.background = PAPERS[i][1]; e.dataset.c = PAPERS[i][1]; $('tints').append(e); return e; }), wear = (e) => { dots.forEach((q) => q.classList.toggle('on', q === e)); $('leaf2').style.backgroundColor = e.dataset.c; }; wear(dots[0]);
    c.width = 1200; c.height = 900; if (!calm) c.style.opacity = 0;
    d.showModal(); fit(); addEventListener('resize', fit); d.addEventListener('close', tour, { once: true });
    (async () => {
      const x = c.getContext('2d'), wait = (ms) => new Promise((r) => setTimeout(r, ms)), plan = (q, W, H, size = 1) => run(job(q, W, H, { edge: 'torn', sky: 'paper', size }, false)), view = (photo, v, mask = null) => ({ ...item(''), photo, pid: -1, mask, touched: !!mask, view: { z: 1, x: 0.5, y: 0.5, ...v } });
      const frames = (ms, f) => new Promise((ok) => { const t0 = performance.now(), go = () => { const s = Math.min(1, (performance.now() - t0) / ms); f(s); if (s < 1 && d.open) requestAnimationFrame(go); else ok(); }; go(); });
      let P = null, photo = null, lay = () => {};
      try {
        photo = await createImageBitmap(await (await fetch($('mine').src)).blob()); const H = Math.round(800 * photo.height / photo.width);
        // what the painting covers is centred on the page, so the photo is laid at exactly the same place
        const ready = plan(view(photo, { y: 0 }), 800, H - 38, 1.6); lay = (g, [x0, y0, x1, y1] = [11, 74, 788, 606]) => g.drawImage(photo, 600 - (x0 + x1) * 0.75 - 6, 450 - (y0 + y1) * 0.75 - 6, 1212, H * 1.5 + 12);
        const others = ready.then(async () => { for (const [k, q] of [[0, view(WELCOME.february(), { x: 0 })], [2, view(WELCOME.march(), { x: 0.6 }, WELCOME.keep())]]) { const p = await plan(q, 620, 460); if (!d.open) return; const o = document.createElement('canvas'); o.width = 740; o.height = 550; little(p, 'torn', o, rgb(tint[k])); side.push(() => L[k].drawImage(o, 0, 0)); side[side.length - 1](); } }).catch(() => 0);
        let drop = null;
        if (!calm) { // the photo is carried in and let go over the dashed spot
          lay(x); c.classList.add('photo'); c.style.opacity = ''; const spot = $('spot'), ease = 'cubic-bezier(.3,0,.2,1)', away = 'translate(330px,300px) scale(.26) rotate(9deg)', over = 'translate(20px,14px) scale(.3) rotate(5deg)', put = 'translate(0px,0px) scale(.9) rotate(0deg)';
          spot.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 1500 });
          $('grab').animate([{ transform: 'translate(660px,590px)', opacity: 1, easing: ease }, { transform: 'translate(350px,300px)', opacity: 1, offset: 0.72 }, { transform: 'translate(350px,300px)', opacity: 1, offset: 0.82 }, { transform: 'translate(372px,330px)', opacity: 0 }], { duration: 1050, delay: 150, fill: 'backwards' });
          drop = c.animate([{ transform: away, easing: ease }, { transform: over, offset: 0.58 }, { transform: over, offset: 0.68, easing: 'cubic-bezier(.3,1.25,.5,1)' }, { transform: put }], { duration: 1300, delay: 150, fill: 'both' });
        }
        const hero = await ready; P = new PostcardRenderer(document.createElement('canvas')); P.load(hero); P.draw(1200, 900, { ss: 2, edge: 'torn', paper: [1, 1, 1] });
        const art = document.createElement('canvas'); art.width = 1200; art.height = 900; art.getContext('2d').drawImage(P.cv, 0, 0);
        if (drop) { await Promise.race([drop.finished, wait(2000)]); lay(x, hero.box); await wait(200);
          // a loaded brush goes back and forth: bristles open up the painting over the photo
          const m = document.createElement('canvas'), g = m.getContext('2d'); m.width = 1200; m.height = 900; g.lineCap = 'round'; const rows = 6, hairs = Array.from({ length: rows * 30 }, (_, i) => ({ r: i % rows, y: (Math.floor(i / rows) + Math.random()) / 30, w: 5 + Math.random() * 9, lag: Math.random() * 0.16 }));
          const stroke = (s) => { g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1200, 900); for (const q of hairs) { const f = Math.min(1, s * rows - q.r - q.lag + 0.08); if (f <= 0) continue; const y = q.r * 148 - 12 + q.y * 190, back = q.r % 2, X = (v) => (back ? 1230 - v : v - 30); g.lineWidth = q.w; g.beginPath(); g.moveTo(X(0), y + 26); g.quadraticCurveTo(X(630 * f), y - 14, X(1260 * f), y - 20 * f); g.stroke(); } g.globalCompositeOperation = 'source-in'; g.drawImage(art, 0, 0); };
          await frames(1500, (s) => { lay(x, hero.box); stroke(s * 1.04); x.drawImage(m, 0, 0); });
          c.classList.add('done'); await frames(250, (s) => { lay(x, hero.box); x.drawImage(m, 0, 0); x.globalAlpha = s; x.drawImage(art, 0, 0); x.globalAlpha = 1; }); c.classList.remove('photo', 'done'); drop.cancel(); }
        x.drawImage(art, 0, 0); await Promise.race([others, wait(2500)]);
      } catch (e) { c.classList.remove('photo'); c.style.opacity = ''; if (photo) lay(x); }
      finally { const g = P && P.cv.getContext('webgl2'), l = g && g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); }
      if (!d.open) return; if (calm) { d.classList.add('grown'); $('tints').classList.add('on'); return wear(dots[3]); }
      await wait(100); acts.forEach((m) => { m.playbackRate = 1.45; m.play(); }); await Promise.race([Promise.all(acts.map((m) => m.finished)).catch(() => {}), wait(4000)]); d.classList.add('grown'); await wait(500); $('tints').classList.add('on'); await wait(450); for (const e of dots.slice(1)) { if (!d.open) return; wear(e); await wait(800); }
    })();
  }
})();
