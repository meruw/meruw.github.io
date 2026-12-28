/* meruw.dev: leaving a page through a dithered wave.
 *
 * A plain click on a link sends rings of the palette's colours out from the pointer, cut into dots by
 * an ordered (Bayer) pattern. The rings carry the page's own colour behind them, so by the time the
 * next page is asked for there is nothing left of this one. Going back plays it in reverse.
 */
(function () {
  'use strict';
  const quiet = matchMedia('(prefers-reduced-motion: reduce)'), OUT = 620, IN = 520, CELL = 6;
  const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map(v => (v + .5) / 64);
  let cv = null, busy = false, from = null, wear = null;

  function colours() {
    if (wear) return wear; const set = window.MERUW && window.MERUW.lights, css = getComputedStyle(document.documentElement);
    return set || [css.getPropertyValue('--c0').trim() || '#234', '#fff', '#fff', '#fff'];
  }
  function sheet() {
    if (!cv) { cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9999;pointer-events:none'; }
    cv.width = innerWidth; cv.height = innerHeight; document.body.append(cv); return cv.getContext('2d');
  }
  // u runs from 0, the page untouched, to 1, the page covered
  function wave(g, u, x0, y0, [ground, ...lights]) {
    const W = cv.width, H = cv.height, far = Math.hypot(Math.max(x0, W - x0), Math.max(y0, H - y0)), band = Math.max(190, far * .42), front = u * (far + band);
    const heaps = [ground, ...lights].map(() => new Path2D()); g.clearRect(0, 0, W, H);
    for (let y = 0, j = 0; y < H; y += CELL, j++) for (let x = 0, i = 0; x < W; x += CELL, i++) {
      const dx = x - x0, dy = y - y0, d = Math.hypot(dx, dy) + 16 * Math.sin(Math.atan2(dy, dx) * 5 + u * 5) + 10 * Math.sin(x * .013 + y * .009 + u * 9), e = (front - d) / band;
      if (e <= 0) continue; const b = BAYER[(j & 7) << 3 | i & 7];
      if (e >= 1) { heaps[0].rect(x, y, CELL, CELL); continue; }
      if (e * e * 1.15 > b) heaps[0].rect(x, y, CELL, CELL);      // the ground closes in behind the rings
      const ring = Math.sin(e * Math.PI) * (.62 + .38 * Math.cos(e * 19)); if (ring <= b * .96) continue;
      const k = Math.min(lights.length - 1, Math.floor(e * lights.length + (b - .5) * .8 + .1)), s = CELL * Math.min(1, .45 + (ring - b) * 1.1), q = (CELL - s) / 2; heaps[1 + Math.max(0, k)].rect(x + q, y + q, s, s);
    }
    heaps.forEach((p, i) => { g.fillStyle = [ground, ...lights][i]; g.fill(p); });
  }
  function play(x, y, a, b, span, done) {
    const g = sheet(), set = colours(), t0 = performance.now();
    (function go() { const u = Math.min(1, (performance.now() - t0) / span), e = a < b ? u * u * (1.6 - .6 * u) : u * (2 - u); wave(g, a + (b - a) * e, x, y, set); if (u < 1) requestAnimationFrame(go); else done(); })();
  }
  function clear() { busy = false; if (cv) cv.remove(); }

  addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target && a.target !== '_self' || a.hasAttribute('download')) return;
    const to = new URL(a.href, location.href); if (!/^https?:$/.test(to.protocol) || to.origin === location.origin && to.pathname === location.pathname && to.search === location.search) return;
    if (quiet.matches) return;
    e.preventDefault(); if (busy) return; busy = true;
    const r = a.getBoundingClientRect(), key = !e.detail; from = key ? [r.x + Math.min(r.width, 200) / 2, r.y + r.height / 2] : [e.clientX, e.clientY];
    wear = a.dataset.wave ? a.dataset.wave.split(',') : null; try { sessionStorage.setItem('from', from.map((v, i) => v / [innerWidth, innerHeight][i])); } catch {}      // a link can lead into other colours; the next page may start where this one was touched
    play(...from, 0, 1, OUT, () => { location.href = to.href; setTimeout(clear, 4000); });      // if the next page never comes, give this one back
  });
  // the water of the about page takes a moment to prepare: it is begun when somebody points at the way there
  let begun = false;
  for (const kind of ['pointerover', 'focusin']) addEventListener(kind, e => { const a = e.target.closest && e.target.closest('a[data-ahead]'); if (!a || begun || quiet.matches) return; begun = true; const s = document.createElement('script'); s.src = a.dataset.ahead; s.onload = () => { const p = window.MERUW.pond(document.createElement('canvas')); let n = 0; (function wait() { if (p && !p.ready && n++ < 90) setTimeout(wait, 40); })(); }; document.head.append(s); });
  // back again, from the browser's cache: the page is still covered, so uncover it
  addEventListener('pageshow', e => { if (e.persisted && cv && cv.isConnected) play(...(from || [innerWidth / 2, innerHeight / 2]), 1, 0, IN, clear); });
  window.MERUW = window.MERUW || {}; window.MERUW.leave = { play, clear };
})();
