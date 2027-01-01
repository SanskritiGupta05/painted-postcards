// Small icons are plain outlines until they are pointed at. Then a painted version is brushed over them, like the month list.
// Icons are named with data-i; the painted ones sit side by side in icons.webp, in this order.
(() => {
  const PAINTED = ['undo', 'redo', 'download', 'look', 'pen', 'plus', 'less', 'picture', 'swap', 'again', 'turn', 'move', 'rub', 'brush', 'loose', 'story', 'thick', 'prev', 'next', 'close', 'dropper'], SAME = { more: 'plus', peek: 'picture' };
  const dress = (svg) => { const k = PAINTED.indexOf(SAME[svg.dataset.i] || svg.dataset.i); if (k < 0 || svg.parentNode.localName === 'x-i') return; const e = document.createElement('x-i'); e.style.setProperty('--i', k); svg.replaceWith(e); e.append(svg, document.createElement('x-p')); };
  const all = (root) => root.querySelectorAll('svg[data-i]').forEach(dress); all(document);
  // some buttons are made later, so they are dressed when the pointer or the keyboard first reaches them
  for (const t of ['pointerover', 'focusin']) document.addEventListener(t, (e) => { const h = e.target instanceof Element && e.target.closest('button,label'); if (h) all(h); });
})();
