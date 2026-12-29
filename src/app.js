// Painted Postcards, part 3: the page.
(function () {
  const $ = (id) => document.getElementById(id), card = $('card'), cv = $('cv'), over = $('over'), ox = over.getContext('2d'), side = $('side'), DPI = 300, LONG = 1100;
  const FORMATS = [['6 × 4 in postcard', 152.4, 101.6], ['A6 postcard, 148 × 105 mm', 148, 105], ['7 × 5 in card', 177.8, 127], ['Square, 5.5 in', 139.7, 139.7], ['A4 print', 297, 210]];
  FORMATS.forEach(([n], i) => $('format').add(new Option(n, i)));
  const st = { photo: null, mask: null, name: 'photo', upright: false, view: { z: 1, x: 0.5, y: 0.5 }, seed: 7, tool: 'pan', plan: null }; let R, job = 0, worker = null, anim = 0, timer = 0;
  const pickOf = (n) => document.querySelector(`input[name=${n}]:checked`).value;
  const say = (t) => { $('busy').hidden = !t; $('busy').textContent = t || ''; };
  const mm = () => { const [, a, b] = FORMATS[$('format').value]; return st.upright ? [b, a] : [a, b]; };
  const grid = () => { const [a, b] = mm(), k = LONG / Math.max(a, b); return [Math.round(a * k), Math.round(b * k)]; };
  const px = (bleed) => mm().map((v) => Math.round((v + (bleed ? 6 : 0)) / 25.4 * DPI));

  // where the photo sits in the planning grid
  function place(W, H) { const p = st.photo, v = st.view, s = Math.max(W / p.width, H / p.height) * v.z, w = p.width * s, h = p.height * s, hx = W / 2 / w, hy = H / 2 / h; v.x = Math.min(1 - hx, Math.max(hx, v.x)); v.y = Math.min(1 - hy, Math.max(hy, v.y)); return [W / 2 - v.x * w, H / 2 - v.y * h, w, h, s]; }
  function size() { const [a, b] = mm(); card.style.aspectRatio = a + '/' + b; card.style.setProperty('--ar', a / b); const [w, h] = px($('bleed').checked); $('info').textContent = `PNG, ${w} × ${h} pixels, ${DPI} dpi`; }
  function screen() { const [a, b] = mm(), w = Math.round(Math.min(1800, Math.max(500, card.clientWidth * Math.min(2, devicePixelRatio || 1)))); return [w, Math.round(w * b / a)]; }

  function plan() {
    clearTimeout(timer); if (!st.photo) return; const [W, H] = grid(), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), P = place(W, H);
    x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(st.photo, P[0], P[1], P[2], P[3]); const rgba = x.getImageData(0, 0, W, H).data; let erase = null;
    if (st.touched) { x.clearRect(0, 0, W, H); x.drawImage(st.mask, P[0], P[1], P[2], P[3]); const m = x.getImageData(0, 0, W, H).data; erase = new Uint8Array(W * H); for (let i = 0; i < erase.length; i++) if (m[i * 4 + 3] > 100) erase[i] = m[i * 4] > 128 ? 1 : 2; }
    const edge = pickOf('edge'), msg = { W, H, rgba, erase, opts: { seed: st.seed, story: +$('story').value, size: +$('size').value, loose: 1, sky: pickOf('sky'), edge } }, id = ++job;
    say('Planning brushstrokes'); if (worker) worker.terminate(); worker = null;
    const done = (p) => { if (id !== job) return; if (!p.count) { say('Nothing left to paint. Bring some of the photo back.'); st.plan = null; $('save').disabled = true; return; } st.plan = p; st.edge = edge; $('save').disabled = false; R.load(p); say(''); reveal(); };
    const local = () => setTimeout(() => { if (id !== job) return; try { done(planPainting(msg)); } catch (e) { say('This photo could not be painted: ' + e.message); } }, 30);
    try { const u = URL.createObjectURL(new Blob([planPainting.toString() + ';onmessage=(e)=>{const p=planPainting(e.data);postMessage(p,[p.strokes.buffer,p.under.buffer]);};'], { type: 'text/javascript' })); worker = new Worker(u); worker.onmessage = (e) => { URL.revokeObjectURL(u); done(e.data); }; worker.onerror = (e) => { e.preventDefault(); worker = null; local(); }; worker.postMessage(msg); } catch (e) { worker = null; local(); }
  }
  const later = (ms = 250) => { if (!st.photo) return; clearTimeout(timer); timer = setTimeout(plan, ms); };
  function draw(share = 1) { const [w, h] = screen(); R.draw(w, h, { share, edge: st.edge }); }
  function reveal() { cancelAnimationFrame(anim); clearOver(); if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(); const t0 = performance.now(), go = () => { const t = Math.min(1, (performance.now() - t0) / 1900); draw(t < 1 ? 0.01 + 0.99 * t * t : 1); if (t < 1) anim = requestAnimationFrame(go); }; go(); }
  function finishNow() { cancelAnimationFrame(anim); if (st.plan) draw(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishNow(); });

  async function open(file) {
    if (!file) return; say('Opening photo');
    try {
      const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 3000 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
      st.photo = c; st.mask = document.createElement('canvas'); const q = 1200 / Math.max(c.width, c.height); st.mask.width = Math.round(c.width * q); st.mask.height = Math.round(c.height * q); st.touched = false;
    } catch (e) { say(/heic|heif/i.test(file.name + file.type) ? 'This browser cannot open HEIC. Use Safari, or save the photo as JPEG.' : 'That file could not be opened. Try a JPEG or PNG photo.'); return; }
    st.name = (file.name || 'photo').replace(/\.[^.]+$/, ''); st.view = { z: 1, x: 0.5, y: 0.5 }; $('zoom').value = 1; st.upright = st.photo.height > st.photo.width * 1.05; $('drop').hidden = true; $('drop').style.display = 'none'; side.classList.remove('idle'); size(); plan();
  }

  // ---- overlay: the photo while it moves, the marks while rubbing ----
  function clearOver() { over.width = cv.width || 10; over.height = cv.height || 10; }
  function ghost(a) { const [W, H] = grid(), [w] = screen(); if (over.width !== w) { over.width = w; over.height = screen()[1]; } ox.clearRect(0, 0, over.width, over.height); const P = place(W, H), k = over.width / W, f = st.tool === 'pan' || !st.plan ? [k, 0, 0] : R.lastFit; ox.globalAlpha = a; ox.drawImage(st.photo, P[0] * f[0] + f[1], P[1] * f[0] + f[2], P[2] * f[0], P[3] * f[0]); if (st.tool !== 'pan') { ox.globalAlpha = 0.5; ox.drawImage(st.mask, P[0] * f[0] + f[1], P[1] * f[0] + f[2], P[2] * f[0], P[3] * f[0]); } ox.globalAlpha = 1; return { P, f }; }
  const at = (e) => { const r = over.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * over.width, (e.clientY - r.top) / r.height * over.height]; };
  let last = null, moved = false;
  function ring(p) { ox.lineWidth = 2; ox.strokeStyle = '#2a3052'; ox.beginPath(); ox.arc(p[0], p[1], $('tip').value * over.width / 2, 0, 7); ox.stroke(); ox.strokeStyle = '#fff'; ox.beginPath(); ox.arc(p[0], p[1], $('tip').value * over.width / 2 + 2, 0, 7); ox.stroke(); }
  function rub(a, b) { const { P, f } = ghost(0.35), k = st.mask.width / P[2], to = (p) => [((p[0] - f[1]) / f[0] - P[0]) * k, ((p[1] - f[2]) / f[0] - P[1]) * k], m = st.mask.getContext('2d'), A = to(a), B = to(b); m.lineCap = 'round'; m.lineWidth = $('tip').value * over.width / f[0] * k; m.strokeStyle = st.tool === 'rub' ? '#ff3b30' : '#00b38a'; m.beginPath(); m.moveTo(A[0], A[1]); m.lineTo(B[0] + 0.01, B[1]); m.stroke(); st.touched = true; ghost(0.35); ring(b); }
  over.addEventListener('pointerdown', (e) => { if (!st.photo || e.button) return; finishNow(); over.setPointerCapture(e.pointerId); last = at(e); moved = false; card.classList.add('drag'); if (st.tool !== 'pan') { clearTimeout(timer); rub(last, last); } });
  over.addEventListener('pointermove', (e) => { if (!st.photo) return; const p = at(e); if (!last) { if (st.tool !== 'pan' && st.plan) { cancelAnimationFrame(anim); ghost(0.35); ring(p); } return; } if (st.tool === 'pan') { if (!moved && Math.hypot(p[0] - last[0], p[1] - last[1]) < 4) return; moved = true; const [W, H] = grid(), P = place(W, H), k = W / over.width; st.view.x -= (p[0] - last[0]) * k / P[2]; st.view.y -= (p[1] - last[1]) * k / P[3]; ghost(1); } else rub(last, p); last = p; });
  const up = () => { if (!last) return; last = null; card.classList.remove('drag'); if (st.tool !== 'pan') later(450); else if (moved) plan(); }; over.addEventListener('pointerup', up); over.addEventListener('pointercancel', up);
  over.addEventListener('pointerleave', () => { if (!last && st.tool !== 'pan' && st.plan) { clearOver(); draw(); } });

  // ---- controls ----
  const choose = () => $('file').click(); $('drop').onclick = choose; $('new').onclick = choose; $('file').onchange = (e) => { open(e.target.files[0]); e.target.value = ''; };
  for (const n of ['edge', 'sky']) document.querySelectorAll(`input[name=${n}]`).forEach((i) => i.addEventListener('change', plan));
  $('size').oninput = $('story').oninput = () => later(); $('again').onclick = () => { st.seed = (st.seed * 31 + 17) % 9973; plan(); };
  $('zoom').oninput = (e) => { if (!st.photo) return; finishNow(); st.view.z = +e.target.value; ghost(1); later(400); };
  document.querySelectorAll('input[name=tool]').forEach((i) => i.addEventListener('change', () => { st.tool = pickOf('tool'); card.className = st.tool === 'pan' ? 'pan' : 'brush'; $('zoomRow').hidden = st.tool !== 'pan'; $('brushRow').hidden = st.tool === 'pan'; if (st.plan) { clearOver(); finishNow(); } }));
  $('clear').onclick = () => { if (!st.touched) return; st.mask.getContext('2d').clearRect(0, 0, st.mask.width, st.mask.height); st.touched = false; plan(); };
  $('format').onchange = () => { size(); plan(); }; $('turn').onclick = () => { st.upright = !st.upright; size(); plan(); }; $('bleed').onchange = size;
  let depth = 0; addEventListener('dragenter', (e) => { e.preventDefault(); depth++; document.body.classList.add('over'); }); addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; document.body.classList.remove('over'); } }); addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => { e.preventDefault(); depth = 0; document.body.classList.remove('over'); open([...e.dataTransfer.files].find((f) => f.type.startsWith('image/')) || e.dataTransfer.files[0]); });
  addEventListener('paste', (e) => { const f = [...e.clipboardData.files].find((f) => f.type.startsWith('image/')); if (f) open(f); });
  let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (st.plan) { clearOver(); finishNow(); } else if (!st.photo) draw(); }, 150); });

  // ---- a PNG that knows its printed size ----
  async function stamp(blob) { const b = new Uint8Array(await blob.arrayBuffer()), c = new Uint8Array(21), v = new DataView(c.buffer), ppm = Math.round(DPI / 0.0254); v.setUint32(0, 9); c.set([112, 72, 89, 115], 4); v.setUint32(8, ppm); v.setUint32(12, ppm); c[16] = 1; let r = -1; for (let i = 4; i < 17; i++) { r ^= c[i]; for (let k = 0; k < 8; k++) r = (r >>> 1) ^ (r & 1 ? 0xedb88320 : 0); } v.setUint32(17, ~r >>> 0); return new Blob([b.subarray(0, 33), c, b.subarray(33)], { type: 'image/png' }); }
  async function makeCard() { const bleed = $('bleed').checked, [w, h] = px(bleed), c = document.createElement('canvas'), r = new PostcardRenderer(c); try { r.load(st.plan); r.draw(w, h, { edge: st.edge, bleed: bleed ? Math.round(3 / 25.4 * DPI) : 0 }); const b = await new Promise((f) => c.toBlob(f, 'image/png')); if (!b) throw new Error('the picture was too large for this browser'); return await stamp(b); } finally { r.gl.getExtension('WEBGL_lose_context')?.loseContext(); } }
  // On claude.ai plain downloads are blocked. Use its own save where offered, otherwise show the picture to save by hand.
  const hosted = !!(window.claude && window.claude.use), saver = hosted ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : null; let shown = '';
  async function hand(blob, filename) {
    const d = await Promise.race([saver, new Promise((r) => setTimeout(r, 4000, null))]);
    if (d) try { await d.save({ filename, data: blob }); return; } catch (e) { if (/declin|cancel|denied|abort/i.test((e.code || '') + ' ' + (e.name || '') + ' ' + e.message)) return; }
    if (shown) URL.revokeObjectURL(shown); shown = URL.createObjectURL(blob); $('keepImg').src = shown; $('keep').showModal();
  }
  $('keepX').onclick = () => $('keep').close();
  $('save').onclick = async () => { if (!st.plan) return; $('save').disabled = true; say('Painting at print size'); await new Promise((r) => setTimeout(r, 40)); try { const blob = await makeCard(), name = `${st.name}-painted.png`; if (hosted) { await hand(blob, name); say(''); $('save').disabled = false; return; } const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20000); say(''); } catch (e) { say('Could not save: ' + e.message); } $('save').disabled = false; };

  size(); try { R = new PostcardRenderer(cv); draw(); } catch (e) { say(e.message); $('drop').disabled = true; }
  window.postcards = { open, makeCard, state: st };
})();
