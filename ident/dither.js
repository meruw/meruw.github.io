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
  let cv = null, busy = false, from = null;

  function colours() {
    const set = window.MERUW && window.MERUW.lights, css = getComputedStyle(document.documentElement);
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
if (a.dataset.ahead) return dive(a, to);
    play(...from, 0, 1, OUT, () => { location.href = to.href; setTimeout(clear, 4000); });      // if the next page never comes, give this one back
  });
  // ---- into the water ----
  // The about page opens out of a painted pond, and its water already opens here, in a circle from where the link was
  // touched. The next page starts from the same picture. The pond takes a moment to prepare, so it is begun when the page
  // is at rest, or when somebody points at the way there; if it is late, a drop falls first.
  let pond = null, asked = false; const sea = document.createElement('canvas'); sea.setAttribute('aria-hidden', 'true');
  function prepare(a) { if (asked || quiet.matches) return; asked = true; const s = document.createElement('script'); s.src = a.dataset.ahead; s.onload = () => { pond = window.MERUW.pond(sea); let n = 0; (function wait() { if (pond && !pond.ready && !pond.dead && n++ < 120) setTimeout(wait, 40); })(); }; document.head.append(s); }
  function cover() { sea.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;pointer-events:none;image-rendering:pixelated'; pond.size(innerWidth, innerHeight, true); document.body.append(sea); }
  const reach = (x, y) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 90, dark = () => { let t = null; try { t = localStorage.getItem('light'); } catch {} return (t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) ? 1 : 0; };
  function dive(a, to) {
    prepare(a); const [x, y] = from, t0 = performance.now(), night = dark(); let g = null;
    (function wait() {
      const late = (performance.now() - t0) / 1000; if (pond && pond.ready) { if (cv) cv.remove(); return opened(); } if (late > 1.4 || pond && pond.dead) return location.href = to.href;
      if (late > .03) { g = g || sheet(); g.clearRect(0, 0, cv.width, cv.height); for (let i = 0; i < 3; i++) { const age = late - i * .16; if (age <= 0) continue; g.strokeStyle = `rgba(223,230,247,${.7 * Math.exp(-age * 1.6)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, age * 90, age * 66, 0, 0, 7); g.stroke(); } } requestAnimationFrame(wait);
    })();
    function opened() {
      cover(); pond.touch(x, y, 1.3); const t1 = performance.now(), far = reach(x, y), SPAN = 820;
      (function go() {
        const ms = performance.now() - t1, u = Math.min(1, ms / SPAN), s = ms / 1000; if (u < 1) { pond.open(x, y, far * u * (.35 + .65 * u)); pond.draw(s, 1, night); return requestAnimationFrame(go); }
        pond.open(); pond.draw(s, 1, night); try { sessionStorage.setItem('sea', JSON.stringify({ url: sea.toDataURL(), w: innerWidth, h: innerHeight, dw: parseFloat(sea.style.width), dh: parseFloat(sea.style.height), s, x, y, night })); } catch {}
        location.href = to.href; setTimeout(() => { clear(); sea.remove(); }, 4000);
      })();
    }
  }
  for (const kind of ['pointerover', 'focusin', 'pointerdown']) addEventListener(kind, e => { const a = e.target.closest && e.target.closest('a[data-ahead]'); if (a) prepare(a); });
  (function rest(n) { const a = document.querySelector('a[data-ahead]'), v = window.MERUW && window.MERUW.visit; if (!a || quiet.matches || asked || n > 60) return; if (v && v.lit()) return setTimeout(() => (window.requestIdleCallback || setTimeout)(() => prepare(a)), 3200); setTimeout(rest, 700, n + 1); })(0);
  // back again, from the browser's cache: the page is still covered, so uncover it
  addEventListener('pageshow', e => {
    if (!e.persisted || !sea.isConnected || !pond) return; const [x, y] = from, far = reach(x, y), t0 = performance.now(), night = dark(); busy = false;
    (function shut() { const u = Math.min(1, (performance.now() - t0) / 560); if (u >= 1 || pond.dead) return sea.remove(); pond.open(x, y, far * (1 - u) ** 1.6); pond.draw(u * .5, 1, night); requestAnimationFrame(shut); })();
  });
  addEventListener('pageshow', e => { if (e.persisted && cv && cv.isConnected) play(...(from || [innerWidth / 2, innerHeight / 2]), 1, 0, IN, clear); });
  window.MERUW = window.MERUW || {}; window.MERUW.leave = { play, clear };
})();
