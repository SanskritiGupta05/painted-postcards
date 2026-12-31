// The landing page: paints each little scene with the studio's own engine, slowly enough to watch.
(function () {
  const $ = (id) => document.getElementById(id), cv = $('cv'), brush = $('brush'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const PH = 640, BROAD = 3400, MIDDLE = 2400, FINE = 2800, HOLD = 4200, S = 12;
  const PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.500"/><rect x="14" y="5" width="4" height="14" rx="1.500"/></svg>', PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.800c0-1 1-1.500 1.800-1l9 6.200c.7.500.7 1.500 0 2l-9 6.200c-.8.500-1.800 0-1.800-1z"/></svg>';
  let step = 0; let R = null, run = 0, now = -1, paused = false; const sources = SCENES.map((s) => s.draw()), plans = [];
  try { R = new PostcardRenderer(cv); } catch (e) { /* no WebGL2: show the pictures themselves */ }
  const say = (t, p, done) => { const s = $('state'); s.lastElementChild.textContent = t; s.style.setProperty('--p', p + '%'); s.classList.toggle('done', !!done); };
  const size = () => { const w = Math.round(Math.min(1300, cv.clientWidth * Math.min(2, devicePixelRatio || 1))) || 900; return [w, Math.round(w * cv.clientHeight / cv.clientWidth)]; };
  const draw = (share) => { const [w, h] = size(); R.draw(w, h, { share, under: false, edge: 'island', long: $('sheet').clientWidth * w / cv.clientWidth }); };
  // each picture is painted as a postcard one time round and as a calendar page the next
  function month(p) { const m = $('month'), k = Math.min(2, devicePixelRatio || 1), w = Math.round(m.clientWidth * k), h = Math.round(m.clientHeight * k), d = Month.next(), x = m.getContext('2d'); if (!w) return; R.draw(w, h, { blank: true, long: $('sheet').clientWidth * k }); m.width = w; m.height = h; x.drawImage(cv, 0, 0); Month.draw(x, 0, 0, w, h, { year: d.getFullYear(), month: d.getMonth(), color: Month.accent(p) }); }

  // order each layer so the paint travels across the card with the brush
  function arrange(p) {
    const a = p.strokes, out = new Float32Array(a.length); let from = 0;
    p.layerEnds.forEach((to, l) => {
      const key = (i) => { const x = a[i * S + 4] / p.W, y = a[i * S + 5] / p.H; if (l === 0) { const row = Math.floor(y * 6); return row + (row % 2 ? 1 - x : x) * 0.98; } return x + Math.sin(i * 12.9898) * 0.05; };
      const idx = []; for (let i = from; i < to; i++) idx.push([key(i), i]); idx.sort((m, n) => m[0] - n[0]); idx.forEach(([, i], k) => out.set(a.subarray(i * S, i * S + S), (from + k) * S)); from = to;
    }); p.strokes = out;
    // seven paints that differ most from each other
    const pick = [], C = (i) => [out[i * S + 8], out[i * S + 9], out[i * S + 10]], n = p.layerEnds[1], D = (m, q) => Math.hypot(m[0] - q[0], m[1] - q[1], m[2] - q[2]); pick.push(C(Math.floor(n / 2)));
    while (pick.length < 7) { let b = null, bd = -1; for (let i = 0; i < n; i += 5) { const c = C(i), d = Math.min(...pick.map((q) => D(c, q))); if (d > bd) { bd = d; b = c; } } pick.push(b); }
    p.paints = pick.sort((m, q) => (m[0] - m[2]) - (q[0] - q[2])); p.near = (i) => { const c = C(i); let b = 0; pick.forEach((q, k) => { if (D(c, q) < D(c, pick[b])) b = k; }); return b; }; return p;
  }
  function plan(i, cal) {
    const at = i * 2 + (cal ? 1 : 0), PW = cal ? 518 : 960; if (plans[at]) return plans[at]; const c = document.createElement('canvas'); c.width = PW; c.height = PH; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(sources[i], cal ? SCENES[i].crop : 0, 0, PW * 1.25, 800, 0, 0, PW, PH);
    const msg = { W: PW, H: PH, rgba: x.getImageData(0, 0, PW, PH).data, opts: { seed: 7, story: 0.8, size: 1.1, loose: 1, sky: 'paper', edge: 'island' } };
    return (plans[at] = new Promise((ok, no) => { const here = () => setTimeout(() => { try { ok(planPainting(msg)); } catch (e) { no(e); } }, 0);
      try { const u = URL.createObjectURL(new Blob([planPainting.toString() + ';onmessage=(e)=>{const p=planPainting(e.data);postMessage(p,[p.strokes.buffer,p.under.buffer]);};'], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = (e) => { w.terminate(); URL.revokeObjectURL(u); ok(e.data); }; w.onerror = (e) => { e.preventDefault(); here(); }; w.postMessage(msg); } catch (e) { here(); } }).then(arrange));
  }
  // a clock that stops while paused or out of sight. step(ms) returns true when finished
  const clock = (id, step) => new Promise((ok) => { let t = 0, last = performance.now(); const go = (n) => { if (id !== run) return ok(false); const d = Math.min(50, Math.max(0, n - last)); last = n; if (!paused) t += d; if (step(t, d)) return ok(true); requestAnimationFrame(go); }; requestAnimationFrame(go); });
  const paints = (list) => { const box = $('paints'); box.replaceChildren(...list.map((c, i) => { const b = document.createElement('b'), t = i / (list.length - 1) * 2 - 1; b.style.setProperty('--c', `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`); b.style.top = i / list.length * 100 + '%'; b.style.right = -26 * (1 - t * t) + 'px'; b.style.transitionDelay = i * 40 + 'ms'; return b; })); box.offsetWidth; box.childNodes.forEach((b) => b.classList.add('in')); setTimeout(() => box.childNodes.forEach((b) => (b.style.transitionDelay = '0ms')), 600); };

  async function show(i) {
    const id = ++run, sc = SCENES[i], cal = !!R && step++ % 2 === 1, done = cal ? 'Calendar page ready' : 'Postcard ready'; now = i; document.querySelectorAll('#tray .pic').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); brush.classList.remove('on'); $('glow').style.setProperty('--g', sc.glow); cv.setAttribute('aria-label', sc.name + (cal ? ', being painted onto a calendar page stroke by stroke' : ', being painted onto a postcard stroke by stroke'));
    $('src').getContext('2d').drawImage(sources[i], 0, 0, 480, 320);
    if (!R) { cv.width = 1200; cv.height = 800; cv.getContext('2d')?.drawImage(sources[i], 0, 0); say(sc.name, 100, true); return; }
    if (!still.matches) $('photo').animate([{ opacity: 0, transform: 'translateY(26px) rotate(-5deg) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.23,1,.32,1)' });
    cv.classList.add('gone'); $('month').classList.add('gone'); say('Reading the picture', 4); let p;
    try { [p] = await Promise.all([plan(i, cal), Month.ready(), new Promise((r) => setTimeout(r, still.matches ? 260 : 900))]); } catch (e) { if (id === run) say(sc.name, 100, true); return; }
    if (id !== run) return; $('sheet').classList.toggle('cal', cal); R.load(p); if (cal) month(p); $('month').classList.remove('gone'); paints(p.paints);
    if (still.matches) { draw(1); cv.classList.remove('gone'); say(done, 100, true); return; }
    draw(0); cv.classList.remove('gone');
    const E = p.layerEnds, seg = [[E[1], BROAD, 'Broad strokes'], [E[2], MIDDLE, 'Shapes and shade'], [p.count, FINE, 'Small details']], total = BROAD + MIDDLE + FINE; let from = 0, before = 0, bx = null, by = null, dot = 0;
    for (const [to, ms, label] of seg) {
      const dots = $('paints').childNodes; const ok = await clock(id, (t, d) => {
        const k = Math.min(1, t / ms), head = Math.min(p.count - 1, Math.floor(from + (to - from) * k)); draw(head / p.count); say(label, 4 + (before + t) / total * 96);
        const [f, ox, oy] = R.lastFit, z = cv.clientWidth / cv.width, wide = from === 0; let sx = p.strokes[head * S + 2], sy = p.strokes[head * S + 3]; if (!wide) sy = (0.56 + 0.2 * Math.sin((before + t) / 330)) * p.H;
        const X = cv.offsetLeft + (sx * f + ox) * z, Y = cv.offsetTop + (sy * f + oy) * z, e = 1 - Math.exp(-d / (wide ? 55 : 130)); if (bx === null) { bx = X; by = Y; } bx += (X - bx) * e; by += (Y - by) * e; brush.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px)`; brush.classList.add('on');
        if ((dot += d) > 420) { dot = 0; const n = p.near(head); dots.forEach((b, j) => b.classList.toggle('use', j === n)); $('bristle').setAttribute('fill', `rgb(${p.paints[n].map((v) => Math.round(v * 255)).join(' ')})`); }
        return k >= 1; });
      if (!ok) return; from = to; before += ms;
    }
    draw(1); brush.classList.remove('on'); $('paints').childNodes.forEach((b) => b.classList.remove('use')); say(done, 100, true); const next = (i + 1) % SCENES.length; plan(next, step % 2 === 1);
    if (await clock(id, (t) => t > HOLD)) show(next);
  }

  SCENES.forEach((s, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.className = 'pic'; b.setAttribute('aria-label', 'Paint: ' + s.name); c.width = 162; c.height = 108; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(sources[i], 0, 0, 162, 108); b.append(c); b.onclick = () => { hold(false); show(i); }; $('tray').append(b); });
  const h = document.createElement('button'); h.type = 'button'; h.id = 'hold'; const hold = (v) => { paused = v; h.innerHTML = v ? PLAY : PAUSE; h.setAttribute('aria-label', v ? 'Play the painting' : 'Pause the painting'); }; h.onclick = () => hold(!paused); hold(false); if (R && !still.matches) $('tray').append(h);
  addEventListener('resize', () => { if (R && R.plan && $('state').classList.contains('done')) draw(1); }); still.addEventListener('change', () => { step = 0; show(now); });
  show(0);
})();
