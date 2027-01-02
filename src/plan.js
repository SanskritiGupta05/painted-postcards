// Painted Postcards, part 1: reading a photo and planning every brushstroke.
// Runs in a worker. Input: photo pixels. Output: a list of strokes plus an underpainting.
// Colour families, noise and brush numbering follow the MIT licensed Painted World engine.
function planPainting(job) {
  const { W, H, rgba, erase } = job, o = job.opts, N = W * H, L = Math.max(W, H);
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  let s0 = (o.mix || o.seed || 7) >>> 0; // mix reshuffles the strokes but keeps the outline
  const rnd = () => { s0 = (s0 + 0x6d2b79f5) | 0; let t = Math.imul(s0 ^ (s0 >>> 15), 1 | s0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.86;
  const h2 = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return (a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g) * 2 - 1; };
  const lum = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;

  // ---- 1. colour: spread the values, then sort them into warm light and cool shade ----
  const raw = new Float32Array(N * 3), hist = new Uint32Array(256);
  for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) raw[i * 3 + k] = rgba[i * 4 + k] / 255; hist[Math.round(lum(raw[i * 3], raw[i * 3 + 1], raw[i * 3 + 2]) * 255)]++; }
  const pct = (p) => { let c = 0; for (let i = 0; i < 256; i++) { c += hist[i]; if (c >= N * p) return i / 255; } return 1; };
  const lo = Math.min(pct(0.01), 0.18), hi = Math.max(pct(0.99), 0.7), mid = clamp((pct(0.5) - lo) / (hi - lo), 0.08, 0.92);
  const story = o.story, target = 0.54, gam = 1 + (clamp(Math.log(target) / Math.log(mid), 0.5, 1.25) - 1) * (0.3 + 0.5 * story);
  const img = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const j = i * 3; let c = [0, 1, 2].map((k) => clamp((raw[j + k] - lo) / (hi - lo)));
    const l0 = Math.max(lum(c[0], c[1], c[2]), 0.004), l1 = Math.pow(l0, gam), m = l1 / l0;
    // brighten without washing out: part scale, part lift
    c = c.map((x) => clamp(x * m * 0.8 + (x + l1 - l0) * 0.2));
    const l = lum(c[0], c[1], c[2]), mx = Math.max(c[0], c[1], c[2]), sat = mx - Math.min(c[0], c[1], c[2]);
    const up = 1 + story * (0.5 * smooth(0.15, 0.5, l) * (1 - smooth(0.1, 0.5, sat)) - 0.12 * smooth(0.6, 0.9, sat)); c = c.map((x) => l + (x - l) * up);
    // pigments are duller than pixels: hold strong colours back, and take the neon out of greens
    { const a = Math.max(c[0], c[1], c[2]), z = Math.min(c[0], c[1], c[2]), ch = a - z, green = smooth(0.02, 0.2, c[1] - Math.max(c[0], c[2])), yel = smooth(0.1, 0.4, Math.min(c[0], c[1]) - c[2]), blue = smooth(0.02, 0.2, c[2] - Math.max(c[0], c[1])), cap = 0.36 - 0.07 * Math.max(green, yel * 0.7) - 0.1 * blue * (1 - smooth(0.3, 0.6, l)), k = ch > cap ? (cap + (ch - cap) * 0.42) / ch : 1, m2 = lum(c[0], c[1], c[2]), kk = 1 + (k - 1) * story; c = c.map((x) => m2 + (x - m2) * kk); c[0] += green * 0.05 * story; c[2] += green * 0.012 * story; }
    const lit = smooth(0.14, 0.58, l), dk = Math.pow(1 - l, 1.6);
    const warm = [c[0] * 1.05 + 0.022, c[1] * 1.015 + 0.016, c[2] * 0.94 + 0.008], cool = [c[0] * 0.80 + l * 0.08 + 0.255 * dk, c[1] * 0.82 + l * 0.07 + 0.262 * dk, c[2] * 0.74 + l * 0.17 + 0.345 * dk];
    for (let k = 0; k < 3; k++) img[j + k] = clamp(c[k] + (cool[k] + (warm[k] - cool[k]) * lit - c[k]) * (0.25 + 0.75 * story));
  }

  // gather the colours toward a small set of mixed paints
  if (story > 0.02) {
    const K = 18, pal = [], S = []; for (let i = 0; i < 5000; i++) S.push(Math.floor(rnd() * N) * 3);
    const D = (a, i) => { const r = a[0] - img[i], g = a[1] - img[i + 1], b = a[2] - img[i + 2]; return r * r * 0.8 + g * g * 1.4 + b * b * 0.7; };
    pal.push([img[S[0]], img[S[0] + 1], img[S[0] + 2]]); const best = S.map((i) => D(pal[0], i));
    while (pal.length < K) { let sum = 0; for (const b of best) sum += b; let r = rnd() * sum, q = 0; while (q < S.length - 1 && (r -= best[q]) > 0) q++; const p = [img[S[q]], img[S[q] + 1], img[S[q] + 2]]; pal.push(p); S.forEach((i, z) => { best[z] = Math.min(best[z], D(p, i)); }); }
    for (let it = 0; it < 7; it++) { const a = pal.map(() => [0, 0, 0, 0]); for (const i of S) { let b = 0, bd = 9; for (let k = 0; k < K; k++) { const d = D(pal[k], i); if (d < bd) { bd = d; b = k; } } a[b][0] += img[i]; a[b][1] += img[i + 1]; a[b][2] += img[i + 2]; a[b][3]++; } a.forEach((x, k) => { if (x[3]) pal[k] = [x[0] / x[3], x[1] / x[3], x[2] / x[3]]; }); }
    const pull = 0.42 * story; for (let i = 0; i < N * 3; i += 3) { let b = 0, bd = 9; for (let k = 0; k < K; k++) { const d = D(pal[k], i); if (d < bd) { bd = d; b = k; } } for (let k = 0; k < 3; k++) img[i + k] += (pal[b][k] - img[i + k]) * pull; }
  }

  // ---- 2. flat patches with hard edges, at three sizes (Kuwahara, summed-area tables) ----
  const w1 = W + 1, T4 = new Float64Array(w1 * (H + 1) * 4);
  for (let y = 0; y < H; y++) { const row = [0, 0, 0, 0]; for (let x = 0; x < W; x++) { const j = (y * W + x) * 3, q = ((y + 1) * w1 + x + 1) * 4, l = lum(img[j], img[j + 1], img[j + 2]); row[0] += img[j]; row[1] += img[j + 1]; row[2] += img[j + 2]; row[3] += l * l; for (let k = 0; k < 4; k++) T4[q + k] = T4[q - w1 * 4 + k] + row[k]; } }
  const patches = (R) => {
    const out = new Float32Array(N * 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let bv = 1e9, br = 0, bg = 0, bb = 0;
      for (let q = 0; q < 4; q++) {
        const xa = q & 1 ? x : Math.max(0, x - R), xb = q & 1 ? Math.min(W - 1, x + R) : x, ya = q & 2 ? y : Math.max(0, y - R), yb = q & 2 ? Math.min(H - 1, y + R) : y;
        const a = (ya * w1 + xa) * 4, b = (ya * w1 + xb + 1) * 4, c = ((yb + 1) * w1 + xa) * 4, d = ((yb + 1) * w1 + xb + 1) * 4, n = (xb - xa + 1) * (yb - ya + 1);
        const r = (T4[d] - T4[b] - T4[c] + T4[a]) / n, g = (T4[d + 1] - T4[b + 1] - T4[c + 1] + T4[a + 1]) / n, u = (T4[d + 2] - T4[b + 2] - T4[c + 2] + T4[a + 2]) / n, l = lum(r, g, u), v = (T4[d + 3] - T4[b + 3] - T4[c + 3] + T4[a + 3]) / n - l * l;
        if (v < bv) { bv = v; br = r; bg = g; bb = u; }
      }
      const j = (y * W + x) * 3; out[j] = br; out[j + 1] = bg; out[j + 2] = bb;
    }
    return out;
  };
  const u = L / 1100, K1 = patches(Math.max(1, Math.round(1.6 * u))), K2 = patches(Math.round(4 * u)), K3 = patches(Math.round(9 * u));

  // ---- 3. which way things run ----
  const blur = (a, r) => { const t = new Float32Array(N), z = 1 / (2 * r + 1); for (let p = 0; p < 2; p++) {
    for (let y = 0; y < H; y++) { let s = 0; const at = (x) => a[y * W + clamp(x, 0, W - 1)]; for (let x = -r; x <= r; x++) s += at(x); for (let x = 0; x < W; x++) { t[y * W + x] = s * z; s += at(x + r + 1) - at(x - r); } }
    for (let x = 0; x < W; x++) { let s = 0; const at = (y) => t[clamp(y, 0, H - 1) * W + x]; for (let y = -r; y <= r; y++) s += at(y); for (let y = 0; y < H; y++) { a[y * W + x] = s * z; s += at(y + r + 1) - at(y - r); } } } return a; };
  const field = (src, r) => {
    const A = new Float32Array(N), B = new Float32Array(N), E = new Float32Array(N), l = new Float32Array(N); for (let i = 0; i < N; i++) l[i] = lum(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, gx = (l[i + 1] - l[i - 1]) * 2 + l[i + 1 - W] - l[i - 1 - W] + l[i + 1 + W] - l[i - 1 + W], gy = (l[i + W] - l[i - W]) * 2 + l[i + W - 1] - l[i - W - 1] + l[i + W + 1] - l[i - W + 1]; A[i] = gx * gx - gy * gy; B[i] = 2 * gx * gy; E[i] = gx * gx + gy * gy; }
    return [blur(A, r), blur(B, r), blur(E, r)];
  };
  const F1 = field(K1, Math.max(1, Math.round(2.4 * u))), F2 = field(K2, Math.round(8 * u));
  const grain = new Float32Array(N), detail = new Float32Array(N), leafy = new Float32Array(N), angF = new Float32Array(N), angB = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, j = i * 3, e = F2[2][i], coh = Math.hypot(F2[0][i], F2[1][i]) / (e + 0.002); detail[i] = Math.sqrt(e); grain[i] = smooth(0.05, 0.25, detail[i]) * (1 - smooth(0.25, 0.6, coh)) * (1 - smooth(0.5, 0.95, detail[i]) * 0.6);
    leafy[i] = smooth(0.0, 0.07, blurG(j)) * smooth(0.12, 0.35, detail[i]) * (1 - smooth(0.35, 0.7, coh));
    function blurG() { return K3[j + 1] - Math.max(K3[j] * 0.93, K3[j + 2]); }
    // quiet ground is brushed across the view, wandering slightly
    const rest = noise(x / (190 * u), y / (70 * u)) * 0.22, rc = Math.cos(2 * rest), rs = Math.sin(2 * rest);
    const pick = (F, w) => { const q = Math.hypot(F[0][i], F[1][i]) + 1e-9, k = smooth(0.0015 * w, 0.03 * w, q); return Math.atan2(-F[1][i] / q * k + rs * (1 - k), -F[0][i] / q * k + rc * (1 - k)) / 2; };
    angB[i] = pick(F2, 1); angF[i] = pick(F1, 1.6);
  }

  // ---- 4. where there is paint at all ----
  const land = new Uint8Array(N).fill(1); let skyShare = 0;
  {
    const sky = new Uint8Array(N), q = new Int32Array(N); let a = 0, b = 0;
    const rawK = (i) => { const j = i * 3; return [raw[j], raw[j + 1], raw[j + 2]]; };
    const like = (i) => { const [r, g, z] = rawK(i), l = lum(r, g, z), sat = Math.max(r, g, z) - Math.min(r, g, z); return detail[i] < 0.62 && ((z > r * 1.04 && z > g * 1.0 && l > 0.3) || (sat < 0.13 && l > 0.62) || (l > 0.72 && r > z && sat < 0.3)); };
    for (let x = 0; x < W; x++) if (like(x)) { sky[x] = 1; q[b++] = x; }
    while (a < b) { const i = q[a++], x = i % W; for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i + W, i - W]) if (n >= 0 && n < N && !sky[n] && n < N * 0.8) { const d = Math.abs(raw[n * 3] - raw[i * 3]) + Math.abs(raw[n * 3 + 1] - raw[i * 3 + 1]) + Math.abs(raw[n * 3 + 2] - raw[i * 3 + 2]); if (d < 0.22 && like(n)) { sky[n] = 1; q[b++] = n; } } }
    // water can be as pale and blue as sky, and a sail or a gap in the trees lets one run into the other. Look for a shore
    // or a horizon: a nearly level line that most columns meet, with open sky above it. Nothing under that line is sky
    const floor = new Int32Array(W).fill(H);
    if (b > N * 0.04) {
      const COLS = 72, thick = Math.max(2, Math.round(5 * u)), band = Math.round(22 * u), gap = Math.max(2, Math.round(3 * u)), xs = Array.from({ length: COLS }, (_, c) => Math.floor((c + 0.5) * W / COLS));
      const shore = xs.map((x) => { const last = new Int32Array(H).fill(-1e6), open = new Int32Array(H); let run = 0, l = -1e6, n = 0; for (let y = 0; y < H; y++) { if (sky[y * W + x]) { run = 0; n++; } else if (++run >= thick && n) l = y; last[y] = l; open[y] = n; } const under = new Float32Array((H + 1) * 3); for (let y = H - 1; y >= 0; y--) { const i = y * W + x, s = sky[i]; under[y * 3] = under[y * 3 + 3] + s; under[y * 3 + 1] = under[y * 3 + 4] + s * raw[i * 3]; under[y * 3 + 2] = under[y * 3 + 5] + s * raw[i * 3 + 2]; } return { last, open, under }; });
      let found = null;
      for (let y = Math.round(H * 0.12); y < H * 0.9 && !found; y += 2) for (const s of [0, 0.015, -0.015, 0.03, -0.03, 0.05, -0.05]) {
        let wall = 0, down = 0, up = 0, open = 0;
        for (let c = 0; c < COLS; c++) {
          const x = xs[c], yy = Math.round(y + s * (x - W / 2)); if (yy < gap || yy >= H - gap) continue;
          if (shore[c].open[yy] > H * 0.06) open++;
          if (yy - shore[c].last[yy] <= band) { wall++; continue; }
          const p = rawK((yy - gap) * W + x), q = rawK((yy + gap) * W + x); if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 0.1) { if (lum(...p) > lum(...q)) down++; else up++; }
        }
        if (open >= COLS * 0.6 && wall + Math.max(down, up) >= COLS * 0.86) {
          // a level bank of cloud is not a shore: what lies under the line has to be blue like water, and more than a sliver behind a hill
          let wet = 0, red = 0, blue = 0; for (let c = 0; c < COLS; c++) { const q = shore[c].under, yy = clamp(Math.round(y + s * (xs[c] - W / 2)), 0, H) * 3; wet += q[yy]; red += q[yy + 1]; blue += q[yy + 2]; }
          if (wet > COLS * H * 0.03 && blue > red * 1.02) { found = [y, s]; break; }
        }
      }
      if (found) for (let x = 0; x < W; x++) { floor[x] = clamp(Math.round(found[0] + found[1] * (x - W / 2)), 0, H); for (let y = floor[x]; y < H; y++) if (sky[y * W + x]) { sky[y * W + x] = 0; b--; } }
    }
    const above = (i) => i < floor[i % W] * W;
    skyShare = b / N;
    if (skyShare > 0.04 && o.sky === 'paper') {
      // gaps between leaves count as sky too; specks inside the sky do not count as land
      const near = blur(Float32Array.from(sky), Math.round(12 * u));
      for (let i = 0; i < N; i++) { const [r, g, z] = rawK(i), l = lum(r, g, z); if (above(i) && (sky[i] || (near[i] > 0.16 && z > r * 1.02 && z > g * 0.98 && l > 0.5) || near[i] > 0.9)) land[i] = 0; }
      const edge = blur(Float32Array.from(sky), Math.max(2, Math.round(5 * u))); for (let i = 0; i < N; i++) if (land[i] && above(i) && edge[i] > 0.02) { const j = i * 3; if (raw[j + 2] > raw[j] * 1.12 && raw[j + 2] > raw[j + 1] * 1.03 && raw[j + 2] > 0.3) land[i] = 0; }
      const fat = Float32Array.from(land, (v) => 1 - v), e = Math.max(1, Math.round(1.6 * u)); blur(fat, e); for (let i = 0; i < N; i++) if (land[i] && fat[i] > 0.3) { const j = i * 3; if (lum(raw[j], raw[j + 1], raw[j + 2]) > 0.42 || fat[i] > 0.5) land[i] = 0; }
    }
  }
  if (erase) for (let i = 0; i < N; i++) { if (erase[i] === 1) land[i] = 0; else if (erase[i] === 2) land[i] = 1; }
  const open = o.sky === 'paper' && skyShare > 0.04, sm = Math.min(W, H) / 2, inside = new Float32Array(N), S = o.seed * 3.1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x + 0.5) / W * 2 - 1, ny = (y + 0.5) / H * 2 - 1; let d = 1e3;
    if (o.edge === 'island') {
      const p = ny < 0 && open ? 7 : 2.7, r = Math.pow(Math.pow(Math.abs(nx), p) + Math.pow(Math.abs(ny), p), 1 / p), t = Math.atan2(ny, nx);
      d = (0.955 - r + noise(Math.cos(t) * 1.7 + S, Math.sin(t) * 1.7) * 0.055 + noise(Math.cos(t) * 6 + S, Math.sin(t) * 6 + 9) * 0.022) * sm;
    } else if (o.edge === 'torn') {
      const ex = (1 - Math.abs(nx)) * W / 2, ey = (1 - Math.abs(ny)) * H / 2, n1 = noise(x / (60 * u) + S, y / (13 * u)) * 11, n2 = noise(x / (110 * u), y / (60 * u) + S) * 8; d = Math.min(ex - (26 + n1) * u, ey - (24 + n2) * u);
    }
    if (erase && erase[y * W + x] === 2) d = Math.max(d, 4); inside[y * W + x] = d;
  }

  if (open) { // leave out loose scraps that floated free when the sky went
    const seen = new Uint8Array(N), q = new Int32Array(N), ok = (i) => land[i] && inside[i] > 0; let all = 0; for (let i = 0; i < N; i++) if (ok(i)) all++;
    for (let s = 0; s < N; s++) if (ok(s) && !seen[s]) { let a = 0, b = 0; q[b++] = s; seen[s] = 1; while (a < b) { const i = q[a++], x = i % W; for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i + W, i - W]) if (n >= 0 && n < N && !seen[n] && ok(n)) { seen[n] = 1; q[b++] = n; } } if (b < all * 0.03) for (let k = 0; k < b; k++) if (!erase || erase[q[k]] !== 2) land[q[k]] = 0; }
  }

  // ---- 5. strokes, from broad to small. Smaller ones only where the picture still needs them ----
  const cv = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) cv[i] = K3[i] * 0.9;
  const size = o.size * L, out = [], marks = []; let count = 0;
  const layers = [
    { w: 0.03, l: 0.13, T: 0, ref: K3, ang: angB, tol: 0.17, keep: 1, br: [0, 0, 1, 2] },
    { w: 0.0165, l: 0.075, T: 0.05, ref: K3, ang: angB, tol: 0.13, keep: 0.6, br: [0, 1, 1, 2] },
    { w: 0.0088, l: 0.04, T: 0.055, ref: K2, ang: angB, tol: 0.12, keep: 0.12, br: [0, 1, 1, 2, 7] },
    { w: 0.005, l: 0.03, T: 0.07, ref: K2, ang: angF, tol: 0.13, keep: 0, br: [0, 1, 0, 2] },
    { w: 0.003, l: 0.019, T: 0.085, ref: K1, ang: angF, tol: 0.14, keep: 0, br: [0, 1] },
  ];
  const diff = (a, i, r, g, b) => Math.abs(a[i] - r) * 0.8 + Math.abs(a[i + 1] - g) * 1.2 + Math.abs(a[i + 2] - b) * 0.7;
  layers.forEach((Y, li) => {
    const wid0 = Y.w * size, len = Y.l * size, step = Math.max(1.6, wid0 * (li < 2 ? 0.62 : 0.86)), nx = Math.ceil(W / step), ny = Math.ceil(H / step), cells = new Uint32Array(nx * ny);
    for (let i = 0; i < cells.length; i++) cells[i] = i; for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
    for (const cell of cells) {
      const cx = (cell % nx) * step, cy = Math.floor(cell / nx) * step; let bx = 0, by = 0, be = -1, sum = 0;
      for (let k = 0; k < 5; k++) { const x = Math.min(W - 1, Math.floor(cx + rnd() * step)), y = Math.min(H - 1, Math.floor(cy + rnd() * step)), i = (y * W + x) * 3, e = diff(cv, i, Y.ref[i], Y.ref[i + 1], Y.ref[i + 2]); sum += e; if (e > be) { be = e; bx = x; by = y; } }
      const i0 = by * W + bx, j0 = i0 * 3; if (!land[i0] || inside[i0] < 0) continue;
      // grain is not detail: ask for more before painting small marks into plain texture
      if (li && sum / 5 < Y.T * o.loose * (1 + (li > 1 ? 1.5 * grain[i0] : 0)) && rnd() > Y.keep) continue;
      const rim = o.edge !== 'full' && inside[i0] < 46 * u && li < 3, wid = rim ? wid0 * [0.5, 0.62, 0.9][li] : wid0; if (rim && li === 2 && rnd() < 0.5) continue;
      const r = Y.ref[j0], g = Y.ref[j0 + 1], b = Y.ref[j0 + 2], leaf = li >= 1 && li < 4 && rnd() < leafy[i0] * 0.75;
      // walk along the form both ways, stop where the colour changes
      const want = len * (0.7 + rnd() * 0.6) * (leaf ? 0.42 : 1), a0 = leaf ? Math.PI * (0.5 + gauss() * 0.55) : Y.ang[i0] + gauss() * (li < 2 ? 0.1 : 0.07), ends = [], st = Math.max(1, wid * 0.2);
      for (const sgn of [-1, 1]) {
        let x = bx, y = by, dx = Math.cos(a0) * sgn, dy = Math.sin(a0) * sgn, go = 0;
        while (go < want / 2) {
          const X = x + dx * st, Yy = y + dy * st, xi = Math.round(X), yi = Math.round(Yy); if (xi < 0 || yi < 0 || xi >= W || yi >= H) { if (o.edge === 'full') { x = X; y = Yy; go += st; if (go < want / 2 && (X < -wid || Yy < -wid || X > W + wid || Yy > H + wid)) break; continue; } break; }
          const i = yi * W + xi; if (!land[i] || inside[i] < -wid * 0.8) break; if (diff(Y.ref, i * 3, r, g, b) > Y.tol) break;
          x = X; y = Yy; go += st; if (!leaf) { const a = Y.ang[i]; let ux = Math.cos(a), uy = Math.sin(a); if (ux * dx + uy * dy < 0) { ux = -ux; uy = -uy; } dx += (ux - dx) * 0.35; dy += (uy - dy) * 0.35; const q = Math.hypot(dx, dy) || 1; dx /= q; dy /= q; }
        }
        ends.push([x, y, go]);
      }
      const run = ends[0][2] + ends[1][2]; if (li > 0 && li < 4 && run < wid * 1.1 && !leaf) continue; // the next size down will do it better
      let [x0, y0] = ends[0], [x2, y2] = ends[1], ex = x2 - x0, ey = y2 - y0, el = Math.hypot(ex, ey);
      if (el < wid * 2) { const a = a0, k = wid * (leaf ? 0.75 : 1.15); x0 = bx - Math.cos(a) * k; y0 = by - Math.sin(a) * k; x2 = bx + Math.cos(a) * k; y2 = by + Math.sin(a) * k; ex = x2 - x0; ey = y2 - y0; el = Math.hypot(ex, ey); }
      // narrow the brush when it would cross an edge sideways
      let wd = wid * (0.8 + rnd() * 0.45), mx = (x0 + x2) / 2, my = (y0 + y2) / 2; const px = -ey / el, py = ex / el, reach = (sg) => { for (let d = 1; d < wd / 2; d++) { const X = Math.round(bx + px * d * sg), Yy = Math.round(by + py * d * sg); if (X < 0 || Yy < 0 || X >= W || Yy >= H) return wd / 2; const i = Yy * W + X; if (!land[i] || diff(Y.ref, i * 3, r, g, b) > Y.tol * 1.25) return d; } return wd / 2; };
      const ra = reach(-1), rb = reach(1), off = (rb - ra) / 2; if (ra + rb < wd * 0.32 && li < 4) continue; wd = Math.max(ra + rb, 1.6 * u); x0 += px * off; y0 += py * off; x2 += px * off; y2 += py * off;
      let qx = bx + px * off, qy = by + py * off; // keep the bend gentle
      const qk = clamp(((qx - x0) * ex + (qy - y0) * ey) / (el * el), 0.3, 0.7), sx = x0 + ex * qk, sy = y0 + ey * qk, bend = clamp((qx - sx) * px + (qy - sy) * py, -el * 0.16, el * 0.16); mx = (x0 + x2) / 2 + px * bend * 2; my = (y0 + y2) / 2 + py * bend * 2;
      const v = 1 + gauss() * (li < 2 ? 0.045 : 0.06), h = gauss() * 0.022, C = [clamp(r * v + h), clamp(g * v + h * 0.2), clamp(b * v - h)], br = leaf ? (rnd() < 0.72 ? 6 : 4) : rim ? [0, 2, 2, 7][Math.floor(rnd() * 4)] : Y.br[Math.floor(rnd() * Y.br.length)];
      out.push(x0, y0, x2, y2, mx, my, wd * (br === 7 ? 1.1 : 1.18), rnd(), C[0], C[1], C[2], br); count++;
      // keep a rough copy of the canvas, so the next layer knows what is missing
      const n = Math.ceil(el), hw = wd * 0.42; for (let k = 0; k <= n; k++) { const t = k / n, X = x0 * (1 - t) * (1 - t) + 2 * mx * t * (1 - t) + x2 * t * t, Yy = y0 * (1 - t) * (1 - t) + 2 * my * t * (1 - t) + y2 * t * t; for (let d = -hw; d <= hw; d++) { const xi = Math.round(X + px * d), yi = Math.round(Yy + py * d); if (xi >= 0 && yi >= 0 && xi < W && yi < H) { const i = (yi * W + xi) * 3; cv[i] = C[0]; cv[i + 1] = C[1]; cv[i + 2] = C[2]; } } }
    }
    marks.push(count);
  });

  // ---- 6. underpainting, a little darker, ending just inside the brush ends ----
  const under = new Uint8ClampedArray(N * 4), lip = 10 * u; let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, ok = land[i] && inside[i] > (o.edge === 'full' ? -1 : lip); for (let k = 0; k < 3; k++) under[i * 4 + k] = K3[i * 3 + k] * 236; under[i * 4 + 3] = ok ? 255 : 0; if (land[i] && inside[i] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  return { strokes: new Float32Array(out), count, layerEnds: marks, under, box: x1 > x0 ? [x0, y0, x1, y1] : [0, 0, W, H], skyShare, W, H };
}

// The same, with some parts painted differently. Each part is a box in planning units plus its own options:
// the whole picture is planned again that way, and only the strokes that belong to the box are swapped in.
function paintParts(job) {
  let a = planPainting(job);
  for (const { box: [x0, y0, x1, y1], opts } of job.parts || []) {
    if (!a.count) break; const b = planPainting({ ...job, opts: { ...job.opts, ...opts } }), out = [], ends = [];
    const put = (p, li, want) => { for (let i = li ? p.layerEnds[li - 1] : 0; i < p.layerEnds[li]; i++) { const o = i * 12, s = p.strokes, x = (s[o] + s[o + 2]) / 2, y = (s[o + 1] + s[o + 3]) / 2; if ((x >= x0 && x < x1 && y >= y0 && y < y1) === want) for (let k = 0; k < 12; k++) out.push(s[o + k]); } };
    for (let li = 0; li < a.layerEnds.length; li++) { put(a, li, false); put(b, li, true); ends.push(out.length / 12); }
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(a.H, y1); y++) { const l = Math.max(0, Math.round(x0)), r = Math.min(a.W, Math.round(x1)); if (r > l) a.under.set(b.under.subarray((y * a.W + l) * 4, (y * a.W + r) * 4), (y * a.W + l) * 4); }
    a = { ...a, strokes: new Float32Array(out), count: out.length / 12, layerEnds: ends };
  }
  return a;
}
