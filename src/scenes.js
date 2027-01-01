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
  const tulips = make(51, (k) => {
    const { c, R } = k; k.sky('#9ccbe8', '#eef5f4'); k.hill((x) => 428 + Math.sin(x / 190) * 9, '#8aa97c', '#789a66', 900, ['#729463', '#a0bd86'], 8);
    k.poly('#7c9c48', [[0, 462], [1200, 462], [1200, 800], [0, 800]]); const rows = ['#e0668a', '#f2c14e', '#d9563f', '#f3a3b4', '#9a6fb0', '#f2c14e', '#e0668a', '#e8795a', '#f7e6d8', '#d9563f'], n = rows.length;
    rows.forEach((col, i) => { const u0 = (i + 0.08) / n, u1 = (i + 0.74) / n, top = (u) => 420 + u * 560, low = (u) => -900 + u * 3000; k.poly(col, [[top(u0), 466], [top(u1), 466], [low(u1), 800], [low(u0), 800]]); for (let q = 0; q < 300; q++) { const t = Math.pow(k.r(), 0.7), u = u0 + (u1 - u0) * k.r(), x = top(u) + (low(u) - top(u)) * t, y = 466 + 334 * t; c.fillStyle = k.r() < 0.22 ? '#6f9143' : k.r() < 0.5 ? '#fff3e2' : col; c.globalAlpha = k.r() < 0.5 ? 0.45 : 0.9; c.beginPath(); c.ellipse(x, y, 2 + t * 7, 2 + t * 8, 0, 0, 7); c.fill(); } c.globalAlpha = 1; });
    k.bush(70, 455, 60, 34, LEAF); k.bush(330, 458, 52, 28, LEAF);
    k.poly('#f3e6cf', [[172, 280], [238, 280], [268, 505], [142, 505]]); k.poly('#cdb79c', [[218, 280], [238, 280], [268, 505], [228, 505]]); k.poly('#a85b41', [[160, 284], [205, 226], [250, 284]]); k.poly('#a85b41', [[146, 470], [264, 470], [268, 505], [142, 505]]); k.poly('#4a6b85', [[190, 340], [214, 340], [214, 372], [190, 372]]); k.poly('#4d7f8c', [[190, 440], [218, 440], [218, 505], [190, 505]]);
    for (let i = 0; i < 4; i++) { c.save(); c.translate(205, 290); c.rotate(0.5 + i * Math.PI / 2); k.poly('#7b4a38', [[-4, 0], [4, 0], [4, 160], [-4, 160]]); k.poly('#fbf4e4', [[6, 34], [36, 34], [36, 158], [6, 158]]); c.strokeStyle = '#b98a6a'; c.lineWidth = 3; for (let y = 50; y < 158; y += 22) { c.beginPath(); c.moveTo(5, y); c.lineTo(36, y); c.stroke(); } c.restore(); }
    c.fillStyle = '#5c3a2c'; c.beginPath(); c.arc(205, 290, 10, 0, 7); c.fill();
  });
  // a beach at sunset with an ice cream truck. 
  // [colour, outline, 1 = sky piece or truck that stays painted when the sky is left as bare paper]
  const E = (x, y, a, b = a) => `M${x - a} ${y}A${a} ${b} 0 1 1 ${x + a} ${y}A${a} ${b} 0 1 1 ${x - a} ${y}Z`;
  const SKYLINE = [['#f3b58e', 'M560 196C640 168 760 166 850 182C930 176 1010 190 1040 206C950 222 690 226 560 196Z', 1], ['#e28f9c', 'M640 238C710 222 800 224 872 236C820 252 700 254 640 238Z', 1], ['#f6c98a', 'M270 232C330 212 420 212 486 228C540 226 580 236 596 246C500 258 350 260 270 232Z', 1],
    ['#f9d08f', 'M250 400C280 352 350 322 470 318C590 322 660 352 690 400Z', 1], ['#ee7f3f', 'M352 400A118 118 0 0 1 588 400Z', 1], ['#f8b24c', 'M382 400A88 88 0 0 1 558 400Z', 1]];
  const PALM = [['#8a5a3c', 'M150 640C168 540 176 430 222 318L242 326C204 440 200 545 194 640Z'], ...[['#3f7a4c', 'M232 318C190 262 130 250 84 284C130 284 180 296 232 318Z'], ['#4f8d52', 'M232 318C178 300 120 322 98 376C140 344 186 328 232 318Z'], ['#3f7a4c', 'M232 318C226 262 262 218 322 214C284 244 256 280 232 318Z'], ['#67a35a', 'M232 318C272 276 336 280 364 322C322 308 276 308 232 318Z'], ['#4f8d52', 'M232 318C278 318 316 356 314 408C290 370 262 340 232 318Z'], ['#67a35a', 'M232 318C206 270 176 226 138 214C188 208 226 262 232 318Z']], ['#6b4534', E(224, 326, 11) + E(242, 330, 11)]];
  const TRUCK = [['#c4905f', E(872, 690, 205, 15)], ['#ee8c9a', 'M690 668V572L724 486C728 476 734 472 744 472H800V668Z', 1], ['#a9d8d8', 'M712 566L740 496H784V566Z', 1], ['#fff0d2', 'M794 440C794 430 800 426 808 426H1042C1052 426 1056 432 1056 440V668H794Z', 1], ['#ee8c9a', 'M794 604H1056V668H794Z', 1], ['#5b4a68', 'M836 486H1014V566H836Z', 1], ['#c9774e', 'M824 564H1026V580H824Z', 1],
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => [i % 2 ? '#fff6e4' : '#d9563f', `M${820 + i * 30} 458H${850 + i * 30}V490A15 15 0 0 1 ${820 + i * 30} 490Z`, 1]), ['#4a4258', E(752, 668, 33) + E(986, 668, 33), 1], ['#f3e6cf', E(752, 668, 14) + E(986, 668, 14), 1], ['#f6d06a', E(700, 606, 11), 1],
    ['#d99a4e', 'M882 342H968L925 432Z', 1], ['#f08fa6', E(925, 318, 52, 40), 1], ['#8fd0b8', E(925, 274, 38, 30), 1], ['#d9483a', E(925, 240, 11), 1]];
  const SHADE = [['#c4905f', E(470, 752, 92, 10)], ['#7b4a38', 'M456 610L462 610L478 750L470 750Z'], ...[['#d9563f', 'M352 640C362 590 408 560 458 556L398 652C382 640 366 636 352 640Z'], ['#fff0d2', 'M398 652L458 556L470 648C446 636 420 638 398 652Z'], ['#d9563f', 'M470 648L458 556L538 630C516 626 490 632 470 648Z'], ['#fff0d2', 'M538 630L458 556C512 558 556 580 578 616C562 614 548 620 538 630Z']]];
  const SHORE = 'M0 622C160 590 300 596 430 580C600 560 760 566 900 548C1020 534 1120 530 1200 520', FOAM = ['M0 560C180 532 330 548 480 528C640 508 800 522 940 504C1060 490 1140 492 1200 482', 'M0 500C200 482 360 496 540 478C720 464 900 474 1200 446'];
  const beach = make(71, (k) => {
    const { c, R } = k, paint = (list) => list.forEach(([col, d]) => { c.fillStyle = col; c.fill(new Path2D(d)); }); c.fillStyle = '#fcf3e4'; c.fillRect(0, 0, W, H); paint(SKYLINE);
    const g = c.createLinearGradient(0, 400, 0, 620); g.addColorStop(0, '#b8705f'); g.addColorStop(0.28, '#5f8796'); g.addColorStop(0.7, '#3f98a3'); g.addColorStop(1, '#7cc6bd'); c.fillStyle = g; c.fillRect(0, 400, W, 260);
    for (let i = 0; i < 900; i++) { const t = k.r(), y = 404 + t * 210, x = R(-20, W), sun = Math.abs(x - 470) < 60 + t * 90 && k.r() < 0.75; c.strokeStyle = sun ? k.pick(['#f8b24c', '#ffd98a', '#ee7f3f']) : k.pick(t < 0.3 ? ['#c98572', '#7a8a98', '#a8707a'] : ['#2f7f92', '#62b3b5', '#8fd0c6', '#4a9cab']); c.lineWidth = 1.5 + t * 4; const l = 14 + t * 46; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); }
    FOAM.forEach((d, i) => { c.strokeStyle = '#2f7f92'; c.lineWidth = 9 - i * 3; c.save(); c.translate(0, 9); c.stroke(new Path2D(d)); c.restore(); c.strokeStyle = '#fff8ea'; c.lineWidth = 11 - i * 4; c.stroke(new Path2D(d)); });
    c.fillStyle = '#c99a6a'; c.fill(new Path2D(SHORE + 'V800H0Z')); c.save(); c.translate(0, 16); const s = c.createLinearGradient(0, 560, 0, 800); s.addColorStop(0, '#f0c98c'); s.addColorStop(1, '#e2ab6b'); c.fillStyle = s; c.fill(new Path2D(SHORE + 'V800H0Z')); c.restore(); c.strokeStyle = '#fff8ea'; c.lineWidth = 18; c.stroke(new Path2D(SHORE));
    for (let i = 0; i < 1500; i++) { const y = R(650, 800), x = R(0, W); c.strokeStyle = k.pick(['#f6d9a2', '#d99c5e', '#eebc7c', '#f9e2b4']); c.lineWidth = R(2, 4); c.beginPath(); c.moveTo(x, y); c.lineTo(x + R(8, 26), y + R(-3, 3)); c.stroke(); }
    paint(PALM); paint(TRUCK); paint(SHADE); for (const [x, y, col] of [[250, 720, '#d9563f'], [640, 742, '#fff0d2'], [1090, 742, '#ee8c9a'], [330, 764, '#fff0d2'], [150, 748, '#ee8c9a']]) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 11, 8, 0.3, 0, 7); c.fill(); }
  });
  const keep = () => { const m = document.createElement('canvas'); m.width = W; m.height = H; const c = m.getContext('2d'); c.fillStyle = '#000'; for (const [, d, k] of [...SKYLINE, ...TRUCK]) if (k) c.fill(new Path2D(d)); return m; };
  // the two pages that peek out in the welcome
  window.WELCOME = { february: tulips, march: beach, keep };
  window.SCENES = [
    { id: 'hill', name: 'Cottage hill', draw: cottage, crop: 470, glow: '#cfe0a4' }, { id: 'lake', name: 'Lake', draw: lake, crop: 552, glow: '#b3daee' }, { id: 'harbour', name: 'Harbour', draw: harbour, crop: 60, glow: '#f7cdb9' },
  ];
})();
