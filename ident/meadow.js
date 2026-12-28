/* meruw.dev: the meadow of the about page.
 *
 * Three of the projects in one place. A ball of yarn rolls by and leaves its thread behind, and Molly goes after it, as
 * the cat of Oniria does; the flowers of flowers4u come up along the thread, as high as the words leave room for; and the butterfly is
 * the Lorenz attractor of Butterfly Effect, two wings of orbits, computed as it flies. A click plants one more flower,
 * up to a few.
 * Everything is painted in dots by voxel.js, with the grain of the pond at the foot of the page.
 */
(function () {
  'use strict';
  const M = window.MERUW, box = document.querySelector('.meadow'), root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches; if (!box || !M || !M.grain || !M.voxel) return;
  const { min, max, abs, hypot, sin, cos, round, ceil, exp, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), soft = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, spring = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - exp(-5.2 * u) * cos(7.2 * u) * (1 - u), { stand, turn, move, mood, pack, rgb } = M.voxel;
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), v = M.voxel(), grain = M.grain; cv.setAttribute('aria-hidden', 'true'); box.append(cv);
  const chance = (i, k) => { const s = sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const COLOURS = { rose: ['#b77fa6', '#8f6fb0'], daisy: ['#eef1fa', '#dfe3f8'], lavender: ['#7d7fc4', '#8f79bd'], peony: ['#c98bb0', '#e9d3e6'], dahlia: ['#8b62a8', '#6f5aa6'], violet: ['#6474bd', '#7a74c4'] };
  const DAY = { stem: '#4b7f8c', leaf: '#6b9ba3', yarn: '#e58aa6', band: '#f5bccb', wing: ['#b9a8dd', '#88a5cf', '#567eb0', '#33659a', '#234c71'] }, NIGHT = { stem: '#3d6f80', leaf: '#5f929d', yarn: '#e58aa6', band: '#f5bccb', wing: ['#4b4680', '#38669b', '#7596c8', '#b3c6ec', '#ffffff'] };
  let sown = -9, W = 0, H = 0, cell = 2, ground = 0, pal = DAY, inks = [], flowers = [], planted = [], slim = false, room = [0, 0], rest = 0, stop = 0, t = 0, last = 0, seen = false, raf = 0, hand = null, high = null;
  const line = x => ground + sin(x * .021 + 1.2) * 3.4 + sin(x * .0083) * 4.6;      // where the thread lies

  // ---- where everything goes ----
  function fit() {
    const k = devicePixelRatio || 1, r = box.getBoundingClientRect(), c = max(1, round(2 * k)) / k, w = ceil(r.width / c), h = ceil(r.height / c); if (w === W && h === H) return; cell = c; W = cv.width = w; H = cv.height = h; cv.style.width = w * c + 'px'; cv.style.height = h * c + 'px'; v.size(w, h); g.imageSmoothingEnabled = false;
    slim = r.width < 760; const at = q => { const b = document.querySelector(q).getBoundingClientRect(); return { left: (b.left - r.x) / c, right: (b.right - r.x) / c, top: (b.top - r.y) / c, low: (b.bottom - r.y) / c }; }, head = at('.top h1 span'), who = at('.who'), bar = at('header.site'), menu = at('header.site nav'); room = [head, who, bar, menu]; ground = h - (slim ? 16 : 20) / c; rest = slim ? w * .3 : w * .53; stop = slim ? w * .74 : w * .735;
    const top = x => x < who.right + 14 ? who.low + 14 : x < head.right + 10 ? head.low + 16 : bar.low + 34, step = slim ? 15 : 23, kinds = M.flower.kinds; flowers = [];
    for (let i = 0, x = step * .4; x < w + 8; i++, x += step * (.62 + .8 * chance(i, 1))) {
      if (!slim && abs(x - rest - 6) < 30 || slim && abs(x - rest) < 24) continue; const tall = ground - top(x), rise = slim ? .55 + .45 * x / w : .5 + .5 * soft((x / w - .3) / .55), back = i % 3 === 1, kind = kinds[floorOf(chance(i, 2) * 6)], size = (slim ? 15 : 20) + (slim ? 12 : 25) * chance(i, 3) * (.35 + .65 * rise);
      flowers.push({ x, back, kind, size: min(size, tall * .36) * (back ? .74 : 1) * (kind === 'lavender' ? .8 : 1), h: max(9, tall * rise * (.3 + .7 * chance(i, 4)) * (back ? 1.02 : .92)), colour: COLOURS[kind][i & 1], yaw: chance(i, 5) * 1.2 - .6, lean: 0, push: 0, born: null, tilt: .78 + .3 * chance(i, 6) });
    }
    if (still) paint(60);
  }
  const floorOf = Math.floor;
  function dress() { const night = root.dataset.now === 'dark'; pal = night ? NIGHT : DAY; mood(night ? '#101b33' : '#1c3a63', '#ffffff', night ? .12 : 0); inks = pal.wing.map(c => pack(rgb(c))); }

  // ---- a flower ----
  function flower(f, age, time, here) {
    const up = spring(age / 1.5), open = soft((age - .75) / 1.1); if (up <= 0) return; const foot = line(f.x), h = f.h * up, away = hand ? clamp(1 - hypot(hand[0] - f.x, (hand[1] - foot + h) * .8) / 58, 0, 1) * (f.x < hand[0] ? -1 : 1) : 0; f.push += (away - f.push) * .09;
    const lean = (sin(time * .8 + f.x * .035) * .05 + sin(time * 1.7 + f.x * .11) * .018 + f.push * .3) * h, bend = q => f.x + lean * q * q, z = f.back ? -60 : 20 + f.x % 7, thick = max(2, f.size * .1), n = max(3, ceil(h / 9)); let m;
    for (let i = 0; i < n; i++) { const q = (i + .5) / n, x = bend(q), d = (bend(q + .5 / n) - bend(q - .5 / n)) / (h / n); m = turn(turn(stand(x, foot - h * q, z, 1, .3), 2, -d), 1, f.yaw); v.box(m, [0, 0, 0], [thick, h / n + 1.5, thick], pal.stem, here); }
    for (const [q, side] of [[.24, 1], [.4, -1], [.58, 1]]) { if (h * (1 - q) < f.size * .8) continue; const l = f.size * .3 * soft((age - .3 - q) / .7); m = turn(turn(stand(bend(q), foot - h * q, z, 1, .3), 1, f.yaw + (side < 0 ? PI : 0) + .4), 2, .5); v.box(m, [l * .62, 0, 0], [l * 1.2, thick * .7, l * .62], pal.leaf, here); }
    m = turn(turn(stand(bend(1), foot - h, z + 6, f.size, f.kind === 'lavender' ? .25 : f.tilt + .28), 2, -f.push * .5 - sin(time * .8 + f.x * .035) * .1), 1, f.yaw); M.flower(v, move(m, 0, f.kind === 'lavender' ? 1.1 : .2, 0), f.kind, f.colour, open, here); f.top = [bend(1), foot - h - f.size * .5];
  }

  // ---- the yarn ----
  function yarn(x, time) {
    const r = slim ? 8.5 : 12.5; v.ball(x, line(x) - r + 1, 120, r, pal.yarn, pal.band, x / r);
  }
  function thread(to) { const c = pack(rgb(pal.yarn)); for (let x = 0; x < min(W, to); x++) { const y = line(x); v.dot(x, y, 60, c); if (grain[(x & 63) | 640] > 90) v.dot(x, y + 1, 60, c); } }

  // ---- the butterfly ----
  const TW = 150, TH = 104, MANY = 46, STEP = .0045, orbits = new Float32Array(TW * TH), P = new Float32Array(MANY * 3); for (let i = 0; i < MANY; i++) { P[i * 3] = (i % 2 ? 1 : -1) * (6 + sin(i * 3.7) * 4); P[i * 3 + 1] = P[i * 3] + cos(i * 5.1) * 3; P[i * 3 + 2] = 24 + sin(i * 2.3) * 9; }
  function flow(steps, keep) {
    for (let i = 0; i < orbits.length; i++) orbits[i] *= keep;
    for (let i = 0; i < MANY; i++) { let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (let n = 0; n < steps; n++) { const dx = 10 * (y - x), dy = x * (28 - z) - y, dz = x * y - 8 / 3 * z; x += dx * STEP; y += dy * STEP; z += dz * STEP; const a = TW / 2 + (x + y * .06) * 3.7 | 0, b = TH / 2 - (z - 24.5) * 2.05 | 0; if (a >= 0 && b >= 0 && a < TW && b < TH) orbits[b * TW + a]++; } P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
  }
  // It goes its own way, and now and then it comes down on a letter of the first line of the title, folds its wings and
  // rests there; the word gives a little under it. It never comes to the hand, where it would be in the way.
  const fly = { x: 0, y: 0, vx: 0, vy: 0, flap: 0, size: 1, open: 1, on: null, last: -1, until: 5.5 }, title = document.querySelector('.top h1 span'), words = title.textContent.split(' ').map((w, i, all) => { const s = document.createElement('span'); s.className = 'word'; s.textContent = w; return i < all.length - 1 ? [s, ' '] : [s]; }).flat(); title.replaceChildren(...words);
  let perches = [];      // the tops of the tall letters of the first line, and the word each belongs to
  function letters() {
    if (slim) { perches = flowers.filter(f => f.top && !f.back && f.h > 60).map(f => ({ word: null, x: f.top[0], y: f.top[1] + 4 })); return; }      // where the words are close together, on the flowers
    const r = cv.getBoundingClientRect(), all = [...title.children], first = all[0].getBoundingClientRect(), size = parseFloat(getComputedStyle(title).fontSize), range = document.createRange(); perches = [];
    for (const w of all) { const b = w.getBoundingClientRect(); if (Math.abs(b.top - first.top) > size * .4) break; [...w.textContent].forEach((c, i) => { if (!/[AIldb]/.test(c)) return; range.setStart(w.firstChild, i); range.setEnd(w.firstChild, i + 1); const q = range.getBoundingClientRect(); perches.push({ word: w, x: (q.left + q.width / 2 - r.x) / cell, y: (b.top + b.height / 2 - size * (c === 'l' || c === 'd' || c === 'b' ? .43 : .36) - r.y) / cell }); }); }
  }
  const rest_ = w => { for (const s of title.children) s.classList.toggle('held', s === w); };
  function butterfly(here) {
    const open = fly.open, size = fly.size * (slim ? .62 : 1), lift = .12 + (1 - open) * .8, tilt = clamp(fly.vx * .05, -.3, .3), words = room[slim ? 1 : 3];      // it fades before it reaches the menu, or the words above it on a phone
    for (let b = 0; b < TH; b++) for (let a = 0; a < TW; a++) { const o = orbits[b * TW + a]; if (o < .35) continue; const l = 1 - exp(-(o ** 1.1) * (slim ? .17 : .3)), u = (a - TW / 2) * size, x = fly.x + u * (.2 + .8 * open) | 0, y = fly.y + (b - TH / 2) * size - abs(u) * lift + u * tilt | 0, n = grain[(y & 63) << 6 | x & 63] / 255; if (l * 1.1 * here < n || y < words.low + 12 && x > words.left - 6 && x < words.right + 6 && (y - words.low - 1) / 11 <= n) continue; v.dot(x, y, 400, inks[clamp(l * 5.4 + (n - .5) * 1.4 | 0, 0, 4)]); }
  }
  function wander(dt) {
    const right = room[0].right || W * .5, cx = slim ? W * .62 : (right + W * .97) / 2, wide = slim ? W * .2 : (W * .97 - right) * .3, low = slim ? room[1].low : room[2].low, tall = ground - low, spot = fly.on;
    if (t > fly.until) { if (spot) { fly.on = null; rest_(null); fly.until = t + 9 + 6 * chance(t | 0, 1); fly.vy -= 60; } else { letters(); if (perches.length) { let i = chance(t | 0, 2) * perches.length | 0; if (i === fly.last) i = (i + 1) % perches.length; fly.last = i; fly.on = perches[i]; fly.until = t + 9 + 3 * chance(t | 0, 3); } } }
    const small = .5, foot = 44 * small * (slim ? .62 : 1), to = spot ? [spot.x, spot.y - foot] : [cx + sin(t * .31) * wide, max(low + (TH * .5 + TW * .3) * (slim ? .62 : 1), low + tall * (slim ? .24 : .27) + sin(t * .53 + 1) * tall * .1)], far = hypot(to[0] - fly.x, to[1] - fly.y), down = spot && far < 7; if (down) rest_(spot.word);
    const pull = spot ? 2.2 : .9, drag_ = spot ? 2.6 : 1.5, arc = spot && far > 40 ? -26 : 0; fly.vx += ((to[0] - fly.x) * pull - fly.vx * drag_) * dt; fly.vy += ((to[1] + arc - fly.y) * pull - fly.vy * drag_) * dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt; fly.size += ((spot ? small : 1) - fly.size) * dt * (spot ? 1.3 : .8);
    fly.flap += dt * (down ? 1.1 : 3.4 + min(7, hypot(fly.vx, fly.vy) * .09) + max(0, -fly.vy) * .08); const beat = down ? .3 + .26 * (.5 + .5 * cos(fly.flap)) : .66 + .34 * cos(fly.flap); fly.open += (beat - fly.open) * min(1, dt * (down ? 5 : 30));
  }

  // ---- a picture ----
  const SPEED = 108; let paces = 0, sat = 0, look = [0, 0], cx = 0;
  function paint(time) {
    dress(); v.clear(); const ball = still ? stop : stop + (-24 - stop) * (1 - soft(clamp(time / (slim ? 2.2 : 3.4), 0, 1) ** .72)), calm = still ? 1 : 0; for (const f of flowers) { if (f.born === null && (still || ball > f.x || f.x > stop && time > (slim ? 2 : 3) + (f.x - stop) / 150)) f.born = time + chance(f.x, 7) * .5; }
    thread(still || time > 6 ? W : max(ball, (time - (slim ? 2 : 3)) * 170 + stop * .2)); for (const f of [...flowers, ...planted]) if (f.born !== null) flower(f, still ? 9 : time - f.born, still ? 2 : time, f.back ? .5 : 1);
    const dx = fly.x - cx, dy = line(cx) - 40 - fly.y; look[0] += (clamp(dx > 0 ? .35 : 1.15, -.2, 1.2) * -1 * calmly() + .0 - look[0]) * .05; look[1] += (clamp(dy / 260, -.1, .5) * calmly() - look[1]) * .05; yarn(ball, time); M.cat(v, turn(stand(cx, line(cx) + 1.5, 160, slim ? 11.5 : 15.5, .2), 1, -.62), { step: paces * 6.2, sit: still ? 1 : sat, time: still ? 2 : time, gaze: still ? [.1, .35] : look }); butterfly(still ? 1 : soft((time - 1.2) / 1.6)); v.show(g);
  }
  const calmly = () => soft(sat);
  function live(ms) {
    raf = seen ? requestAnimationFrame(live) : 0; if (ms - last < 32 || root.classList.contains('typing')) return; const dt = min(.05, (ms - last) / 1000); last = ms; t += dt;
    const left = rest - cx, go = min(SPEED, left * 2.4 + 5); if (left > .6) { cx += go * dt; paces += go * dt / (slim ? 11.5 : 15.5) * .34; } else sat = min(1, sat + dt / .9); wander(dt); flow(5, .982); paint(t);
  }

  // ---- hands ----
  const here = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.x) / cell, (e.clientY - r.y) / cell]; };
  fit(); cx = still ? rest : -34; fly.x = still ? W * .78 : W * 1.04; fly.y = still ? H * .3 : slim ? room[1].low + 24 : H * .2; if (still) { flow(420, 1); for (let i = 0; i < orbits.length; i++) orbits[i] *= .3; paint(60); } new ResizeObserver(() => { const was = W; fit(); if (was !== W && t > 5) { cx = rest; for (const f of flowers) f.born = t - 9; } if (still) { cx = rest; paint(60); } }).observe(box); addEventListener('light', () => still && paint(60));
  const top = document.querySelector('.top'); top.addEventListener('click', e => {
    if (e.target.closest('a') || String(getSelection())) return; const [x, y] = here(e), h = line(x) - y; if (abs(x - cx) < 26 && h > 0 && h < 62) return dispatchEvent(new CustomEvent('molly', { detail: [e.clientX, e.clientY] })); if (h < 14 || y < room[2].low + 8 || planted.length >= 7 || t - sown < .9 && !still || planted.some(f => abs(f.x - x) < (slim ? 14 : 20))) return; sown = t; const i = planted.length      // a few, never one on top of another
      + 40 + (t * 10 | 0), kind = M.flower.kinds[floorOf(chance(i, 2) * 6)]; planted.push({ x, back: false, kind, size: (slim ? 20 : 28) + 14 * chance(i, 3), h: h, colour: COLOURS[kind][i & 1], yaw: chance(i, 5) * 1.2 - .6, push: 0, born: still ? 0 : t, tilt: .6 }); if (still) paint(60);
  });
  if (still) return; addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const p = here(e), over = abs(p[0] - cx) < 26 && line(p[0]) - p[1] > 0 && line(p[0]) - p[1] < 62; hand = p[1] < H + 20 ? p : null; if (over !== (top.style.cursor === 'pointer')) top.style.cursor = over ? 'pointer' : ''; }); document.addEventListener('pointerleave', () => { hand = null; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(live); } }).observe(box);
})();
