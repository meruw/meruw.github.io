/* meruw.dev home page: the projects, as the cat's toys.
 *
 * One small thing made of characters for each project, like the cat, all in sight at once. The cat looks at the one
 * that is pointed at; a click opens the project. The links are ordinary ones that follow their toys around, so the
 * keyboard and a reader find them, and without this script they are still a list of links.
 *
 * To add a project, add its line to the list in the page. The field arranges itself: with more of them it makes more
 * columns and smaller toys, down to a size at which they can still be told apart, and from there on it can be pulled
 * up and down. `data-toy` names a toy of toys.js; without one it is a cardboard box.
 */
(function () {
  'use strict';
  const root = document.documentElement, menu = document.querySelector('#menu'), works = document.querySelector('#works'), foot = document.querySelector('footer'), head = document.querySelector('header'), links = [...works.querySelectorAll('li:not(.back) > a')], back = works.querySelector('.back a'), door = document.querySelector('a[href="#works"]');
  const { min, max, abs, hypot, sin, cos, floor, round, ceil, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, visit = () => window.MERUW.visit, inWorks = () => location.hash === '#works', extra = window.MERUW.extra = { quiet: false, gaze: null };
  const things = links.map((a, i) => ({ a, i, name: a.dataset.toy || 'box', x: 0, y: 0, r: 0, up: 0, big: 0, dim: 0, show: 0, here: 0, wide: .5 + (i * .618034) % 1 * .5 }));
  let since = -9, calmAt = 0, on = null, drag = null, pull = 0, pulled = 0, reach = 0; function again() { if (still && visit()) visit().paint(); }      // without motion there is a new picture only when something changes

  // ---- where they go ----
  // Rows of k and k - 1 in turns, like a honeycomb: of all the ways to fill the room, the one with the largest toys.
  let plan = null;
  function arrange({ W, H, S, cx, cy }) {
    const slim = W < 760, key = [W, H, links.length, head.offsetHeight].join(), n = links.length; if (plan && plan.key === key) return plan; const top = head.getBoundingClientRect().bottom, low = foot.getBoundingClientRect().top, left = slim ? W * .035 : max(20, W * .036), room = { x: left, y: slim ? (cy + S * 1.36) : top + 18, w: slim ? W - left * 2 : cx - S * 1.14 - left, h: 0 }; room.h = (slim ? low - 14 : low - 34) - room.y;
    const most = slim ? 44 : S * .3, least = slim ? 27 : 38, name = r => clamp(r * .25, slim ? 11 : 12.5, 16), tall = r => r * 2.12 + name(r) * 1.5 + r * .2; let best = null;
    for (let k = min(n, 2); k <= 9; k++) for (const more of [0, 1]) {      // which kind of row comes first
      const rows = []; for (let left_ = n, i = more; left_ > 0; i++) { const q = min(left_, max(1, i % 2 ? k - 1 : k)); rows.push(q); left_ -= q; } const fits = (room.w / k) / 2.16, r = min(most, fits, (() => { let a = 5, b = most; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (tall(m) * rows.length <= room.h) a = m; else b = m; } return a; })()), lone = rows[rows.length - 1] === 1 && n > 2 ? .93 : 1;
      if (!best || r * lone > best.score + .01) best = { k, rows, r, score: r * lone, more };
    }
    let { k, rows, r } = best; const crowded = r < least; if (crowded) { r = least + 3; k = max(2, floor(room.w / (r * 2.16))); rows = []; for (let left_ = n, i = 0; left_ > 0; i++) { const q = min(left_, max(1, i % 2 ? k - 1 : k)); rows.push(q); left_ -= q; } }
    const step = crowded ? tall(r) : min(room.h / rows.length, tall(r) * 1.22), over = max(0, step * rows.length - room.h), y0 = room.y + (over ? 0 : (room.h - step * rows.length) * (slim ? .25 : .5)) + r * 1.1, spots = []; const gap = room.w / k;
    rows.forEach((q, j) => { const start = room.x + room.w / 2 - gap * (q - 1) / 2; for (let i = 0; i < q; i++) spots.push([start + gap * i, y0 + step * j]); });
    const jog = min(.14, (gap / r - 2.1) * .5, (step - tall(r)) / r * .5 + .02); works.style.setProperty('--name', name(r).toFixed(1) + 'px'); works.style.setProperty('--wide', (gap - 6).toFixed(0) + 'px'); pull = clamp(pull, 0, over);
    return plan = { key, r, spots, over, step, jog: max(0, jog), room, slim };
  }

  // ---- their pictures, from the worker ----
  // They come pose by pose, the middle one of every toy first, so each can be seen at once and sways further as more come.
  const toys = {}; let asked = 0, worker = null;
  function keep({ name, p, cols, rows, poses, N, K, C, O, ...rest }) {
    const n = cols * rows; let t = toys[name]; if (!t || t.cols !== cols) t = toys[name] = { cols, rows, poses, ...rest, from: p, to: p, N: new Int8Array(n * poses * 3), K: new Uint8Array(n * poses), C: new Uint8Array(n * poses), O: new Uint8Array(n * poses) };
    t.N.set(N, p * n * 3); t.K.set(K, p * n); t.C.set(C, p * n); t.O.set(O, p * n); t.from = Math.min(t.from, p); t.to = Math.max(t.to, p); if (t.from === t.to) again();
  }
  function carve(cols) { if (asked && abs(cols - asked) <= asked * .12) return; asked = cols; if (worker) worker.terminate(); worker = new Worker(here); worker.onmessage = e => keep(e.data); worker.postMessage({ names: [...new Set(things.map(q => q.name))], cols }); }
  const here = new URL('toys.js' + new URL(document.currentScript.src).search, document.currentScript.src);

  // ---- from the menu to the toys and back ----
  let busy = 0;
  function go(hash) { clearTimeout(busy); root.classList.add('turning'); busy = setTimeout(() => { location.hash = hash; }, still ? 0 : 260); }
  function arrive() { const v = visit(); pick(null); pull = pulled = 0; since = performance.now(); plan = null; v.room(); extra.quiet = inWorks(); requestAnimationFrame(() => root.classList.remove('turning')); again(); }
  door.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go('works'); }); back.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); go(''); });
  addEventListener('hashchange', arrive); addEventListener('load', () => { if (inWorks()) arrive(); });
  addEventListener('keydown', e => { if (!inWorks()) return; if (e.key === 'Escape') return go(''); const d = /Arrow(Right|Down)/.test(e.key) ? 1 : /Arrow(Left|Up)/.test(e.key) ? -1 : 0; if (d) { e.preventDefault(); const i = links.indexOf(document.activeElement); links[i < 0 ? d > 0 ? 0 : links.length - 1 : (i + d + links.length) % links.length].focus({ preventScroll: true }); } });
  const pick = a => { if (on) delete on.dataset.on; on = a; if (a) { a.dataset.on = ''; if (window.MERUW.spell) window.MERUW.spell(a.querySelector('small')); } again(); };
  for (const q of things) {
    const { a } = q; a.setAttribute('aria-label', a.querySelector('b').textContent + ': ' + a.querySelector('small').textContent); a.addEventListener('pointerenter', () => { if (!drag || !drag.far) pick(a); }); a.addEventListener('pointerleave', () => { if (on === a) pick(null); }); a.addEventListener('blur', () => { if (on === a) pick(null); });
    a.addEventListener('focus', () => { pick(a); if (plan && plan.over) { const y = plan.spots[q.i][1] - pull, { room, r, step } = plan; pull = clamp(pull + (y < room.y + r * 1.3 ? y - room.y - r * 1.3 : y > room.y + room.h - step ? y - room.y - room.h + step : 0), 0, plan.over); again(); } });
    a.addEventListener('click', e => { if (drag && drag.far) { e.preventDefault(); e.stopPropagation(); } });
  }
  // when they do not all fit, the field is pulled with the wheel or a finger
  addEventListener('wheel', e => { if (inWorks() && plan && plan.over) { pull = clamp(pull + e.deltaY * (e.deltaMode ? 24 : 1), 0, plan.over); again(); } }, { passive: true });
  addEventListener('pointerdown', e => { drag = inWorks() && plan && plan.over ? { y: e.clientY, from: pull, far: false } : null; }, true); addEventListener('pointermove', e => { if (!drag || !e.buttons) return; const d = drag.y - e.clientY; if (abs(d) > 8) { drag.far = true; if (e.pointerType === 'touch') pick(null); } if (drag.far) { pull = clamp(drag.from + d, 0, plan.over); again(); } });

  // ---- the toys ----
  extra.stand = E => {
    if (asked && !inWorks() && things.every(q => q.up < .004)) { extra.gaze = extra.write = null; return; }      // the menu is up and they are all put away: nothing to measure
    const { S, H, clock } = E, lit = visit().lit(), shown = inWorks() && lit, p = arrange(E), { r: size, spots, room, over, jog } = p; if (!lit) since = performance.now() + 900;      // not over the opening: they come once the place and the cat do
    root.classList.toggle('pulling', shown && over > 0); if (!lit) calmAt = clock + .8; if (inWorks() || clock > calmAt) carve(clamp(round(size * 2.34 / (p.slim ? 2.6 : 3.4)), 26, 60)); pulled += (pull - pulled) * (still ? 1 : .16); reach = size; let any = false; const calm = still ? 0 : 1;
    for (const q of things) {
      const t = (performance.now() - since) / 1000 - .1 - min(q.i, 14) * .055, mine = on === q.a; q.up += ((shown && (t > 0 || still) ? 1 : 0) - q.up) * (still ? 1 : shown ? .05 : .14); if (q.up < .004) { q.a.style.visibility = 'hidden'; q.ready = false; continue; } any = true;
      q.big += ((mine ? 1 : 0) - q.big) * (still ? 1 : .12); q.dim += ((on && !mine ? 1 : 0) - q.dim) * (still ? 1 : .08); q.r = size * (1 + .13 * q.big); const j = q.i * 2.399;
      q.x = spots[q.i][0] + size * jog * cos(j) + calm * sin(clock * .5 + q.i * 2) * size * .03; q.y = spots[q.i][1] - pulled + size * jog * sin(j) + calm * sin(clock * .72 + q.i * 1.9) * size * .06 + (1 - q.up) * size * .7;
      q.here += ((toys[q.name] ? 1 : 0) - q.here) * (still ? 1 : .07); q.show = q.up * q.here * (over ? soft(room.y - size * .5, room.y + size * .8, q.y) * soft(room.y + room.h + size * .1, room.y + room.h - size * 1.1, q.y) : 1);
      const { style } = q.a; style.visibility = ''; style.pointerEvents = q.show < .3 ? 'none' : ''; style.width = size * 2.06 + 'px'; style.height = size * 2.2 + 'px'; style.transform = `translate(${q.x - size * 1.03}px, ${q.y - size * 1.1}px)`; style.opacity = soft(.2, 1, q.show); style.setProperty('--grown', (q.r - size) * 1.05 + 'px'); q.ready = q.show > .02 && !!toys[q.name];
    }
    const seen = on && things.find(q => q.a === on); extra.gaze = shown && seen ? { x: seen.x, y: seen.y } : null; extra.write = any ? () => { for (const q of things) if (q.ready) letters(q, E); } : null;
  };
  // Light on the picture of its surface: a lamp up on the left, the star of the page, and a bright rim, as on the cat.
  function letters(q, { put, RAMP, DOT, dim, gl, star, clock }) {
    const t = toys[q.name], { cols, rows, poses, N, K, C, O } = t, tick = still ? 0 : clock, swing = t.flap ? .5 - .5 * cos(tick * 2.7 + q.i) : .5 + (.42 + .06 * q.big) * sin(tick * (.42 + .1 * q.wide) + q.i * 1.7), at = clamp(round(swing * (poses - 1)), t.from, t.to) * cols * rows, gw = q.r * t.view * 2 / cols * .9, gh = gw * 11 / 7.5, x0 = q.x - cols * gw / 2, y0 = q.y - rows * gh / 2, all = soft(.05, .95, q.show) * (1 - .55 * q.dim), up = dim * (1 + .08 * q.big);
    let sx = star.x - q.x, sy = q.y - star.y; const far = hypot(sx, sy, q.r * 2.2), sz = q.r * 2.2 / far, near = .3 / (1 + (far / q.r / 5) ** 2); sx /= far; sy /= far; const twinkle = .86 + .14 * sin(tick * 2.1 + q.i * 2);
    for (const pass of gl ? [0, 1] : [1]) for (let v = 0, i = at; v < rows; v++) for (let u = 0; u < cols; u++, i++) {
      const fill = C[i]; if (!fill) continue; const x = x0 + (u + .5) * gw, y = y0 + (v + .5) * gh, k = K[i]; if (!pass) { if ((u + v) % 2 === 0) put(x, y, DOT, 0, .62 * all, gh * 3.1, -9, 0); continue; } if (k === 3) continue;
      const nx = N[i * 3] / 127, ny = N[i * 3 + 1] / 127, nz = N[i * 3 + 2] / 127, rim = 1 - clamp(nz, 0, 1), key = max(0, nx * -.5 + ny * .5 + nz * .707), spec = max(0, nx * -.33 + ny * .42 + nz * .845) ** 26;
      let l = k === 5 ? .97 * twinkle : k === 4 ? rim ** 1.6 * 1.05 + spec * .95 : (.38 + .58 * key + .2 * max(0, nx * .75 + ny * .1 + nz * .3) + .22 * rim ** 3 + near * max(0, nx * sx + ny * sy + nz * sz)) * (.18 + .82 * O[i] / 255) * (k === 6 ? .5 : 1) + spec * .12; l = clamp(l * up, 0, 1); if (l < .05) continue;
      const tint = k === 2 || k === 5 ? 1 : 0, hue = nz * .9 + ny * .45 + nx * .25 + (rows / 2 - v) / rows * -.5 + clock * .035 + q.i * .13, film = clamp(.16 + .95 * rim * rim + .3 * rim, 0, .9), a = all * (.3 + .7 * fill / 4); if (l > .6 && (u + v) % 2) put(x, y, DOT, tint, (l - .4) * (.17 + .1 * q.big) * a, gh * 6.5, hue, min(1, film + .3)); put(x, y, min(RAMP.length - 1, floor(l * RAMP.length)), tint, (.7 + .3 * l) * a, gh * 1.7, hue, film);
    }
    if (t.falls && !still) for (let i = 0; i < 4; i++) { const [fx, a, b] = t.falls, u = (tick * .9 + i / 4) % 1; put(q.x + fx * q.r * .9, q.y - (a + (b - a) * u * u) * q.r * .9, 3, 1, all * .9, gh * 1.5, 0, 0); }
  }
})();
