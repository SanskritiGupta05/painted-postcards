// Small icon movements. An icon plays its own once when the pointer arrives on its button, on a tap, or on keyboard focus.
// Icons are named with data-i; numbers pick the shape inside the icon that moves, and -1 is the whole icon.
(() => {
  const OUT = 'cubic-bezier(.23,1,.32,1)', IN_OUT = 'cubic-bezier(.65,0,.35,1)', still = matchMedia('(prefers-reduced-motion: reduce)');
  const turn = (...a) => a.map((d) => `rotate(${d}deg)`), move = (...a) => a.map(([x, y]) => `translate(${x}px,${y}px)`), grow = (...a) => a.map((s) => `scale(${s})`);
  const wave = [-1, move([0, 0], [2.5, 0], [-2, 0], [0, 0]), 480], picture = [[1, move([0, 0], [0, 6], [0, 0]), 520], [2, move([0, 0], [0, 1.6], [0, 0]), 420]];
  const MOVES = {
    undo: [[-1, turn(0, -32, 0), 420]], redo: [[-1, turn(0, 32, 0), 420]],
    download: [[0, move([0, 0], [0, 3.5], [0, -1], [0, 0]), 460]],
    pen: [[-1, turn(0, -12, 8, 0), 420]], plus: [[-1, turn(0, 90), 360]],
    picture, peek: picture, swap: [[1, ['rotate(0) scale(1)', 'rotate(90deg) scale(1.25)', 'rotate(180deg) scale(1)'], 460]],
    again: [[-1, turn(0, 360), 620, IN_OUT]],
    turn: [[1, turn(0, -24, 0), 440], [0, turn(0, -8, 0), 440]],
    move: [[0, move([0, 0], [0, -2], [0, 0]), 400], [1, move([0, 0], [2, 0], [0, 0]), 400], [2, move([0, 0], [0, 2], [0, 0]), 400], [3, move([0, 0], [-2, 0], [0, 0]), 400]],
    rub: [[-1, move([0, 0], [-2.5, 1], [2.5, -1], [-1.5, 0.5], [0, 0]), 520]], brush: [[-1, turn(0, -16, 12, -5, 0), 560]],
    loose: [wave], story: [[-1, ['scaleX(1)', 'scaleX(.72)', 'scaleX(1.06)', 'scaleX(1)'], 460]],
    thick: [[1, ['scaleY(1)', 'scaleY(.62)', 'scaleY(1.12)', 'scaleY(1)'], 460]],
    less: [[-1, grow(1, 0.62, 1), 300]], more: [[-1, turn(0, 90), 360]],
  };
  const css = document.createElement('style'); css.textContent = '[data-i] *{transform-box:fill-box;transform-origin:center}'; document.head.append(css);
  const go = (el, frames, duration, easing = OUT, delay = 0) => { if (!el || (el.iconMove && el.iconMove.playState === 'running')) return; el.iconMove = el.animate(frames, { duration, easing, delay }); };
  function play(host) {
    if (!host || still.matches || host.disabled) return;
    if (host.matches('select.chip')) { const x = getComputedStyle(host).backgroundPositionX; return go(host, [0, -2.5, 2, 0].map((y) => ({ backgroundPosition: `${x} calc(50% + ${y}px)` })), 420); }
    for (const svg of host.querySelectorAll('[data-i]')) for (const [part, t, ms, ease, wait] of MOVES[svg.dataset.i] || []) go(part < 0 ? svg : svg.children[part], { transform: t }, ms, ease, wait);
  }
  const hostOf = (n) => n instanceof Element && n.closest('button,a,label,select');
  document.addEventListener('pointerover', (e) => { const h = hostOf(e.target); if (h && !(e.relatedTarget instanceof Node && h.contains(e.relatedTarget))) play(h); });
  document.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) play(hostOf(e.target)); });
})();
