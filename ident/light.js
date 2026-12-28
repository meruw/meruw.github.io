/* meruw.dev: day or night on the pages of paper.
 *
 * The switch is a small window on the sky, in squares like the cat of the header: by day a sun and a cloud, and when it is
 * touched the sun goes down, the sky turns, the moon comes up and the stars come out one by one. The system's setting
 * decides until then; afterwards the choice is kept in this browser. The new light spreads from the switch like a ring on
 * water, where the browser can do that, and just changes where it cannot.
 */
(function () {
  'use strict';
  const root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)'), still = matchMedia('(prefers-reduced-motion: reduce)'), nav = document.querySelector('header.site nav'), b = document.createElement('button');
  const now = () => root.dataset.theme || (night.matches ? 'dark' : 'light');

  // ---- the window ----
  const W = 24, H = 11, cv = document.createElement('canvas'), g = cv.getContext('2d'), { round, min, max, abs, floor } = Math, soft = (a, z, v) => { v = min(1, max(0, (v - a) / (z - a))); return v * v * (3 - 2 * v); };
  const SUN = ['.###.', '#####', '#####', '#####', '.###.'], MOON = ['..##..', '.##...', '##....', '##...#', '.#####', '..###.'], CLOUD = ['..##...', '.#####.', '#######'], STARS = [[4, 3], [9, 6], [12, 2], [6, 8]], GRAIN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], CUT = [3, 1, 1];
  let sky = -1, goal = 0, over = false, since = 0, last = 0, timer = 0; cv.width = W; cv.height = H;
  function paint() {
    const put = (rows, x, y, c) => { g.fillStyle = c; rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') g.fillRect(x + i, y + j, 1, 1); }); }, t = over && !still.matches ? (performance.now() - since) / 1000 : 0, dusk = soft(0, .55, sky) * 1.5, dark = soft(.3, .95, sky) * 1.5;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (GRAIN[(y & 3) * 4 + (x & 3)] + .5) / 16 + y / H * .5; g.fillStyle = q < dark ? '#22355a' : q < dusk ? '#a99fd6' : y > 6 || y === 6 && x & 1 ? '#dce8fb' : '#c6d9f5'; g.fillRect(x, y, 1, 1); }
    STARS.forEach(([x, y], i) => { if (sky < .7 + i * .09 || t && floor(t * 3) % 5 === i) return; g.fillStyle = i & 1 ? '#8fa6d6' : '#eef2fd'; g.fillRect(x, y, 1, 1); });
    put(SUN, 4 + round(sky * 3), 3 + round(soft(0, .6, sky) * 9), '#f8e3a4'); put(MOON, 15, 3 + round((1 - soft(.4, 1, sky)) * 9), '#f6ebca'); put(CLOUD, 11 + round(soft(0, .6, sky) * 14 + (t ? 1 + Math.sin(t * 1.6 - 1.57) : 0)), 6, '#ffffff');
    for (let y = 0; y < H; y++) { const n = CUT[min(y, H - 1 - y)] || 0; g.clearRect(0, y, n, 1); g.clearRect(W - n, y, n, 1); }
  }
  function live() { const ms = performance.now(), dt = min(.1, (ms - last) / 1000) / 1.1; last = ms; sky = abs(goal - sky) <= dt ? goal : sky + (goal > sky ? dt : -dt); paint(); timer = sky !== goal || over ? setTimeout(live, 55) : 0; }
  function wake() { if (still.matches || sky < 0) { sky = goal; return paint(); } if (!timer) { last = performance.now(); live(); } }
  function look(on) { over = on; since = performance.now(); wake(); }

  // ---- the light ----
  b.className = 'light'; b.type = 'button'; b.append(cv); cv.setAttribute('aria-hidden', 'true'); nav.append(b);
  function show() { root.dataset.now = now(); goal = now() === 'dark' ? 1 : 0; wake(); b.setAttribute('aria-label', goal ? 'Switch to day' : 'Switch to night'); b.title = b.getAttribute('aria-label'); const bar = document.querySelector('meta[name="theme-color"]'); if (bar) bar.content = goal ? '#12131a' : '#ffffff'; dispatchEvent(new CustomEvent('light', { detail: now() })); }
  function turn() { root.dataset.theme = now() === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('light', root.dataset.theme); } catch {} show(); }
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') look(true); }); b.addEventListener('pointerleave', () => { if (over) look(false); });
  b.addEventListener('click', () => {
    if (!document.startViewTransition || still.matches || root.dataset.ripple === undefined) return turn();
    const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(turn).ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.35, 0, .25, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  });
  night.addEventListener('change', show); show();
})();
