// Three little places, drawn in code and painted with the same engine as your photos. They fill the calendar type cards.
(function () {
  const W = 1200, H = 800;
  const make = (seed, fn) => () => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); let s = seed;
    const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const k = {
      c, r, R: (a, b) => a + (b - a) * r(), pick: (a) => a[Math.floor(r() * a.length)],
      sky(a, b) { const g = c.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); },
      poly(col, pts) { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); },
      // rolling ground under y(x), lit from the left, with grass strokes
      hill(y, top, low, blades, cols, len = 14) {
        const g = c.createLinearGradient(0, 300, 0, H); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = g; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, y(x)); c.lineTo(W, H); c.fill();
        for (let i = 0; i < blades; i++) { const x = r() * W, t = Math.pow(r(), 0.8), y0 = y(x), yy = y0 + (H - y0) * t, l = len * (0.4 + t); c.strokeStyle = k.pick(cols); c.lineWidth = 1.5 + t * 2.5; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + k.R(-4, 5), yy - l * k.R(0.6, 1.3)); c.stroke(); }
      },
      // a leafy mass: dark underneath, light on the sunny side
      bush(x, y, w, h, cols) { for (let i = 0; i < 260; i++) { const a = r() * 6.283, q = Math.sqrt(r()), dx = Math.cos(a) * q, dy = Math.sin(a) * q, l = (-dx * 0.5 - dy * 0.8 + 1) / 2 + k.R(-0.18, 0.18); c.fillStyle = cols[Math.max(0, Math.min(cols.length - 1, Math.floor(l * cols.length)))]; c.beginPath(); c.ellipse(x + dx * w, y + dy * h, w * 0.13 + 3, h * 0.09 + 3, k.R(-1, 1), 0, 7); c.fill(); } },
      cypress(x, y, h, cols) { for (let i = 0; i < 300; i++) { const t = r(), w = h * 0.15 * Math.sin(Math.PI * Math.pow(t, 0.62)) + 2, d = k.R(-1, 1), l = (1 - d) / 2 + k.R(-0.2, 0.2); c.fillStyle = cols[Math.max(0, Math.min(cols.length - 1, Math.floor(l * cols.length)))]; c.beginPath(); c.ellipse(x + d * w, y - h * (1 - t), 5, 13, d * 0.25, 0, 7); c.fill(); } },
      sheep(x, y, z, dir = 1) { c.fillStyle = '#4a5a35'; c.beginPath(); c.ellipse(x + 4 * z, y + 24 * z, 36 * z, 7 * z, 0, 0, 7); c.fill(); c.strokeStyle = '#4b423f'; c.lineWidth = 5 * z; for (const d of [-17, -8, 10, 19]) { c.beginPath(); c.moveTo(x + d * z, y + 8 * z); c.lineTo(x + d * z, y + 25 * z); c.stroke(); } for (const [col, oy, q] of [['#bdb6b4', 5, 1], ['#f4eee0', -2, 0.94]]) { c.fillStyle = col; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; c.beginPath(); c.arc(x + Math.cos(a) * 21 * z * q, y + oy * z + Math.sin(a) * 9 * z, 13 * z * q, 0, 7); c.fill(); } } c.fillStyle = '#4b423f'; c.beginPath(); c.ellipse(x + 34 * z * dir, y - 5 * z, 11 * z, 8 * z, 0.5 * dir, 0, 7); c.fill(); },
      flowers(n, x0, x1, y0, y1, cols) { for (let i = 0; i < n; i++) { const y = k.R(y0, y1), z = 2.5 + (y - 500) / 90; c.fillStyle = k.pick(cols); c.beginPath(); c.ellipse(k.R(x0, x1), y, z * 1.2, z, 0, 0, 7); c.fill(); } },
    };
    fn(k); return cv;
  };
  const LEAF = ['#33552f', '#41693a', '#5b8443', '#7fa34e', '#a5bf62'];

  const cottage = make(11, (k) => {
    const { c, R } = k; k.sky('#7fb2dd', '#dcecf4');
    k.hill((x) => 330 + Math.sin(x / 260) * 34, '#8fae93', '#7f9f78', 500, ['#7d9f82', '#a2bd9c'], 6);
    k.hill((x) => 395 - Math.sin(x / 330 + 0.4) * 62, '#a9b85c', '#87a046', 2600, ['#8ea54a', '#b9c669', '#7c963f', '#c9d07a'], 9);
    k.bush(640, 330, 62, 58, LEAF); k.bush(1010, 372, 74, 62, LEAF);
    // cottage: sunny front, shaded gable, thatch
    k.poly('#f3e8d2', [[715, 305], [885, 305], [885, 392], [715, 392]]); k.poly('#cfae92', [[885, 305], [945, 292], [945, 376], [885, 392]]); k.poly('#cfae92', [[885, 305], [912, 238], [945, 292]]);
    k.poly('#d08d3c', [[695, 312], [742, 232], [912, 228], [893, 312]]); for (let i = 0; i < 260; i++) { const t = k.r(), x = R(700 + 42 * (1 - t), 890 + 18 * (1 - t)); c.strokeStyle = k.pick(['#e0a550', '#bb7630', '#eab863']); c.lineWidth = 3; c.beginPath(); c.moveTo(x, 234 + t * 68); c.lineTo(x - 5, 246 + t * 68); c.stroke(); }
    k.poly('#a85b41', [[832, 196], [862, 196], [862, 240], [832, 240]]); k.poly('#4d7f8c', [[784, 332], [814, 332], [814, 392], [784, 392]]); for (const x of [736, 840]) k.poly('#6a86a0', [[x, 330], [x + 26, 330], [x + 26, 358], [x, 358]]);
    k.hill((x) => 545 - Math.sin(x / 420 + 1.3) * 82, '#9cae49', '#6d8636', 6500, ['#7f9740', '#a9b954', '#6b8438', '#c2c768', '#5c7a3a'], 18);
    k.poly('#e6cf9b', [[776, 398], [818, 398], [770, 480], [690, 560], [660, 660], [720, 800], [500, 800], [540, 650], [610, 540], [735, 460]]);
    for (let i = 0; i < 240; i++) { c.fillStyle = k.pick(['#d6b87e', '#f2e0b4', '#c7a970']); const t = k.r(); c.beginPath(); c.ellipse(596 + (1 - t) * 78 + R(-35, 35) * (0.4 + t), 520 + t * 270, 9, 4, 0, 0, 7); c.fill(); }
    k.bush(705, 386, 30, 24, LEAF); k.bush(930, 392, 36, 26, LEAF); k.sheep(330, 560, 1.45); k.sheep(880, 560, 1.2, -1); k.sheep(1010, 640, 1.7, -1); k.sheep(190, 480, 0.95);
    k.flowers(90, 60, 460, 640, 790, ['#e2694f', '#f2c14e', '#f7efe0']); k.flowers(70, 780, 1150, 690, 790, ['#e2694f', '#f2c14e']);
  });

  const lake = make(23, (k) => {
    const { c, R } = k; k.sky('#8fbfe6', '#e2f0f6');
    k.poly('#8b9fc4', [[0, 330], [150, 250], [300, 300], [470, 210], [640, 305], [820, 235], [990, 300], [1200, 240], [1200, 400], [0, 400]]); k.poly('#a9badb', [[470, 210], [430, 262], [380, 350], [520, 350], [500, 270]]);
    k.hill((x) => 352 + Math.sin(x / 170) * 10, '#7ea36a', '#6b9560', 900, ['#6c9259', '#95b475'], 6);
    const g = c.createLinearGradient(0, 372, 0, 640); g.addColorStop(0, '#9ed0dc'); g.addColorStop(1, '#3f8fae'); c.fillStyle = g; c.fillRect(0, 372, 1200, 300);
    for (let i = 0; i < 900; i++) { const t = k.r(), y = 376 + t * 280; c.strokeStyle = k.pick(['#b9e0e4', '#5ba5bf', '#357f9f', '#7fc0cf']); c.lineWidth = 1.5 + t * 3; const x = R(0, 1200), l = 12 + t * 44; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); }
    k.poly('#d2ebe8', [[700, 452], [792, 452], [775, 540], [720, 540]]); k.poly('#fbf4e4', [[742, 270], [742, 432], [668, 432]]); k.poly('#e8795a', [[752, 292], [752, 432], [812, 432]]); k.poly('#7b4a38', [[672, 440], [822, 440], [798, 466], [696, 466]]);
    k.hill((x) => 640 - Math.pow(Math.max(0, x - 520) / 680, 1.4) * 150 - Math.pow(Math.max(0, 430 - x) / 430, 1.5) * 165, '#8fb158', '#5f8a45', 5200, ['#6f974a', '#a4bf62', '#567f42', '#bccb74'], 17);
    const CY = ['#2f5a45', '#3d6f4d', '#558a55', '#7da75f']; k.cypress(110, 560, 370, CY); k.cypress(205, 590, 275, CY); k.cypress(275, 625, 185, CY); k.cypress(1120, 540, 250, CY);
    k.sheep(900, 570, 1.25, -1); k.sheep(1010, 615, 1.5); k.sheep(745, 670, 1.7, -1);
    k.flowers(150, 40, 620, 690, 795, ['#f0b7c4', '#e0668a', '#fbf4e4']); k.flowers(80, 860, 1180, 690, 795, ['#f0b7c4', '#f2c14e']);
  });

  const harbour = make(37, (k) => {
    const { c, R } = k; k.sky('#8cc4e2', '#e6f2f2'); k.hill((x) => 270 + Math.sin(x / 210 + 2) * 46, '#7fa27a', '#6d9468', 1500, ['#6c9464', '#9ab884'], 8);
    const cols = [['#e9a59a', '#c97f7c'], ['#f2d27c', '#d3ac5c'], ['#8fbcc4', '#6b99a8'], ['#f3e6cf', '#cfc2b8'], ['#e58a63', '#bf6a4e'], ['#a9c08a', '#86a06e'], ['#eebfb0', '#cb9790']]; let x = 60;
    cols.forEach(([a, b], i) => { const w = [150, 130, 165, 140, 150, 135, 150][i], h = [190, 235, 175, 220, 200, 245, 180][i], y = 480, t = y - h; k.poly(a, [[x, t], [x + w, t], [x + w, y], [x, y]]); k.poly(b, [[x + w - 26, t], [x + w, t], [x + w, y], [x + w - 26, y]]); k.poly('#8d5148', [[x - 8, t + 4], [x + w / 2, t - 58], [x + w + 8, t + 4]]); k.poly('#b26a55', [[x - 8, t + 4], [x + w / 2, t - 58], [x + w / 2 - 6, t + 4]]);
      for (let r = 0; r < Math.floor((h - 70) / 58); r++) for (const q of [0.24, 0.62]) { k.poly('#fbf4e4', [[x + w * q - 5, t + 22 + r * 58], [x + w * q + 31, t + 22 + r * 58], [x + w * q + 31, t + 62 + r * 58], [x + w * q - 5, t + 62 + r * 58]]); k.poly('#4a6b85', [[x + w * q, t + 27 + r * 58], [x + w * q + 26, t + 27 + r * 58], [x + w * q + 26, t + 57 + r * 58], [x + w * q, t + 57 + r * 58]]); }
      k.poly(['#3f6f7c', '#a5493f', '#f3e6cf'][i % 3], [[x + w * 0.42, y - 50], [x + w * 0.62, y - 50], [x + w * 0.62, y], [x + w * 0.42, y]]); x += w; });
    k.poly('#d9c7a2', [[0, 478], [1200, 478], [1200, 520], [0, 520]]); k.poly('#9d8f97', [[0, 520], [1200, 520], [1200, 552], [0, 552]]);
    const g = c.createLinearGradient(0, 552, 0, 800); g.addColorStop(0, '#6fb0bb'); g.addColorStop(1, '#2f7a94'); c.fillStyle = g; c.fillRect(0, 552, 1200, 248);
    for (let i = 0; i < 1500; i++) { const t = k.r(), y = 558 + t * 242, X = R(0, 1200), col = cols[Math.max(0, Math.min(6, Math.floor((X - 60) / 146)))][0]; c.globalAlpha = 0.75; c.strokeStyle = k.r() < 0.42 * (1 - t) ? col : k.pick(['#8fcbd0', '#4f98ab', '#2b6f8a', '#bfe2dd']); c.lineWidth = 2 + t * 4; c.beginPath(); c.moveTo(X, y); c.lineTo(X + 14 + t * 46, y); c.stroke(); } c.globalAlpha = 1;
    const boat = (x, y, z, a, b) => { k.poly('#28627a', [[x - 80 * z, y + 30 * z], [x + 90 * z, y + 30 * z], [x + 60 * z, y + 46 * z], [x - 60 * z, y + 46 * z]]); k.poly(a, [[x - 92 * z, y - 12 * z], [x + 102 * z, y - 18 * z], [x + 74 * z, y + 32 * z], [x - 66 * z, y + 32 * z]]); k.poly('#fbf4e4', [[x - 94 * z, y - 18 * z], [x + 104 * z, y - 25 * z], [x + 101 * z, y - 12 * z], [x - 91 * z, y - 5 * z]]); k.poly(b, [[x - 22 * z, y - 62 * z], [x + 36 * z, y - 62 * z], [x + 36 * z, y - 19 * z], [x - 22 * z, y - 17 * z]]); k.poly('#4a6b85', [[x - 12 * z, y - 53 * z], [x + 10 * z, y - 53 * z], [x + 10 * z, y - 32 * z], [x - 12 * z, y - 32 * z]]); };
    boat(330, 660, 1.35, '#d9563f', '#f2d27c'); boat(860, 635, 1.05, '#3f7f8c', '#f3e6cf'); k.bush(35, 440, 46, 60, LEAF); k.bush(1150, 445, 60, 56, LEAF);
  });
  window.SCENES = [
    { id: 'hill', name: 'Cottage hill', draw: cottage, crop: 470, glow: '#cfe0a4' }, { id: 'lake', name: 'Lake', draw: lake, crop: 552, glow: '#b3daee' }, { id: 'harbour', name: 'Harbour', draw: harbour, crop: 60, glow: '#f7cdb9' },
  ];
})();
