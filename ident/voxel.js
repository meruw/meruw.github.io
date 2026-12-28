/* meruw.dev: small things made of blocks, painted in dots.
 *
 * MERUW.voxel() is a little drawing surface: it knows how to paint a box, seen from any side, in three inks of one colour
 * with the grain of the pond, and what is in front hides what is behind. MERUW.flower has the flowers of flowers4u, block
 * by block; meadow.js (about) and the pages of the blog put them to use.
 *
 * A place is twelve numbers, three rows: right, down and towards the eye. `turn` and `move` make a new one out of another.
 */
(function () {
  'use strict';
  const M = window.MERUW = window.MERUW || {}, { min, max, abs, hypot, sin, cos, ceil, floor, round } = Math, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), pack = c => (255 << 24 | round(c[2]) << 16 | round(c[1]) << 8 | round(c[0])) >>> 0, blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const turn = (m, axis, a) => { const c = cos(a), s = sin(a), [p, q] = [[1, 2], [2, 0], [0, 1]][axis], o = m.slice(); for (let r = 0; r < 12; r += 4) { o[r + p] = m[r + p] * c + m[r + q] * s; o[r + q] = m[r + q] * c - m[r + p] * s; } return o; };
  const move = (m, x, y, z) => { const o = m.slice(); for (let r = 0; r < 12; r += 4) o[r + 3] = m[r] * x + m[r + 1] * y + m[r + 2] * z + m[r + 3]; return o; };
  const grow = (m, x, y = x, z = x) => { const o = m.slice(); for (let r = 0; r < 12; r += 4) { o[r] *= x; o[r + 1] *= y; o[r + 2] *= z; } return o; };
  // the eye looks down a little: `u` dots for each unit, standing at x, y of the picture and `z` in front of the paper
  const stand = (x, y, z, u, down) => [u, 0, 0, x, 0, -u * cos(down), u * sin(down), y, 0, u * sin(down), u * cos(down), z];

  const inks = new Map(); let deep = rgb('#19354d'), pale = rgb('#ffffff'), light = 0;      // three inks for each colour: in the shade, as it is, and in the light
  const ink = c => { let i = inks.get(c); if (!i) { const v = blend(rgb(c), pale, light); inks.set(c, i = [pack(blend(v, deep, .46)), pack(v), pack(blend(v, pale, .34))]); } return i; };
  const mood = (d, p, l) => { deep = rgb(d); pale = rgb(p); light = l; inks.clear(); };

  M.voxel = function () {
    const grain = M.grain; let W = 0, H = 0, img = null, px = null, far = null;
    const v = {
      get w() { return W; }, get h() { return H; }, get dots() { return px; }, get far() { return far; },
      size(w, h) { W = w; H = h; img = new ImageData(w, h); px = new Uint32Array(img.data.buffer); far = new Float32Array(w * h); }, clear() { px.fill(0); far.fill(-1e9); }, show(g) { g.putImageData(img, 0, 0); },
      dot(x, y, z, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (z >= far[i]) { far[i] = z; px[i] = c; } },
      // a box around x, y, z; `here` (0 to 1) is how much of it has arrived, and in a `mild` light it has almost no shade;
      // without a colour it is a hole through which the paper shows
      box(m, [x, y, z], size, colour, here = 1, mild = false) {
        if (here <= 0) return; const three = colour && ink(colour), cx = m[0] * x + m[1] * y + m[2] * z + m[3], cy = m[4] * x + m[5] * y + m[6] * z + m[7], cz = m[8] * x + m[9] * y + m[10] * z + m[11];
        for (let a = 0; a < 3; a++) {
          const b = (a + 1) % 3, c = (a + 2) % 3, h = size[a] / 2, s = m[8 + a] >= 0 ? h : -h, nx = m[a], ny = m[4 + a], nz = m[8 + a], n = hypot(nx, ny, nz) || 1; if (abs(nz) < n * .015) continue;
          const sun = .5 + .5 * ((-.42 * nx - .78 * ny + .46 * nz) / n) * (s < 0 ? -1 : 1), lit = mild ? .66 + .22 * sun : sun, ox = cx + nx * s, oy = cy + ny * s, oz = cz + nz * s, hb = size[b] / 2, hc = size[c] / 2, bx = m[b] * hb, by = m[4 + b] * hb, bz = m[8 + b] * hb, dx = m[c] * hc, dy = m[4 + c] * hc, dz = m[8 + c] * hc, det = bx * dy - by * dx; if (abs(det) < .02) continue;
          const rx = abs(bx) + abs(dx), ry = abs(by) + abs(dy), x0 = max(0, ceil(ox - rx - .5)), x1 = min(W - 1, floor(ox + rx - .5)), y0 = max(0, ceil(oy - ry - .5)), y1 = min(H - 1, floor(oy + ry - .5)), ux = dy / det, uy = -dx / det, vx = -by / det, vy = bx / det;
          for (let j = y0; j <= y1; j++) for (let i = x0, p = (x0 + .5 - ox) * ux + (j + .5 - oy) * uy, q = (x0 + .5 - ox) * vx + (j + .5 - oy) * vy, at = j * W + x0; i <= x1; i++, p += ux, q += vx, at++) {
            if (p < -1 || p > 1 || q < -1 || q > 1) continue; const d = oz + bz * p + dz * q; if (d < far[at]) continue; const g = grain[(j & 63) << 6 | i & 63] / 255; if (here < 1 && g > here) continue; far[at] = d; if (!three) { px[at] = 0; continue; }
            const l = lit + (j - oy) / (ry + 2) * -.1 + (g - .5) * .2; px[at] = three[l < .56 ? 0 : l > .95 ? 2 : 1];
          }
        }
      },
      // a ball of yarn: `roll` turns the strands wound around it
      ball(x, y, z, r, colour, strand, roll) {
        const a = ink(colour), b = ink(strand), c = cos(roll), s = sin(roll); for (let j = max(0, ceil(y - r)); j < min(H, y + r); j++) for (let i = max(0, ceil(x - r)); i < min(W, x + r); i++) {
          const dx = (i + .5 - x) / r, dy = (j + .5 - y) / r, q = 1 - dx * dx - dy * dy, at = j * W + i; if (q < 0 || z < far[at]) continue; const dz = Math.sqrt(q), g = grain[(j & 63) << 6 | i & 63] / 255, u = dx * c + dy * s, w = dy * c - dx * s; far[at] = z;
          const one = u > .1 ? sin((w * .8 + dz * .6) * 11) : sin((u * .75 + w * .5 - dz * .4) * 12), l = .5 + .5 * (-.42 * dx - .78 * dy + .46 * dz) + (g - .5) * .24 + (one > .55 ? .1 : one < -.72 ? -.2 : 0); px[at] = (one > .55 ? b : a)[l < .42 ? 0 : l > .97 ? 2 : 1];
        }
      },
    }; return v;
  };
  Object.assign(M.voxel, { stand, turn, move, grow, mood, pack, rgb });

  // ---- the flowers of flowers4u ----
  // each is a list of blocks, [x, y, z, width, height, depth, tint], inside a square of one unit with its top at 0
  const both = f => [-1, 1].flatMap(f), square = (y, h, t) => [[0, y, 0, 1, h, .92, t], [0, y, 0, .92, h, 1, t]];
  const BLOOMS = {
    rose: [[0, -.4, 0, .96, .16, .8, '#c3a2b4'], [0, -.4, 0, .8, .16, .96, '#c3a2b4'], [-.32, -.24, -.06, .36, .3, .8, '#f2d9e6'], [.08, -.25, -.32, .68, .28, .36, '#dec0d1'], [.32, -.22, .08, .36, .32, .8, '#f8e6ef'], [-.08, -.23, .32, .68, .3, .36, '#e6c7d8'], [-.15, -.11, .03, .22, .18, .5, '#ffffff'], [.04, -.12, .17, .38, .16, .2, '#e7cadb'], [.16, -.1, -.03, .2, .2, .42, '#f9e6f1'], [.01, -.13, -.12, .19, .1, .16, '#b589a1']],
    daisy: [...square(-.17, .1, '#d5d5d5'), ...both(s => [[s * .32, -.12, 0, .36, .14, .3, '#ffffff'], [0, -.12, s * .32, .3, .14, .36, '#ffffff'], ...both(o => [[s * .28, -.15, o * .28, .34, .16, .34, '#efefef']])]), [0, -.07, 0, .4, .14, .4, '#ffce83'], [-.07, -.015, .04, .1, .03, .1, '#ffdf9e']],
    lavender: [-1, 0, 1].flatMap(x => [-1, 0, 1].flatMap(z => { const top = x || z ? -.12 - (x + z + 4) % 3 * .07 : 0; return [[x * .32, top - .53, z * .32, .08, 1.04, .08, '#c4b9cf'], ...Array.from({ length: 7 }, (_, i) => { const w = i === 6 ? .34 : .1 + min(i, 3) * .035; return [x * .32, top - .055 - i * .155, z * .32, w, .11, w, i % 2 ? '#d4c2e7' : '#f1e7ff']; })]; })),
    peony: [...square(-.38, .2, '#bcbcbc'), ...both(s => [[s * .32, -.24, 0, .34, .2, .72, '#eeeeee'], [0, -.24, s * .32, .72, .2, .34, '#dddddd'], ...both(o => [[s * .2, -.13, o * .2, .34, .2, .34, '#f9f9f9']])]), [0, -.07, 0, .32, .14, .32, '#cacaca'], [-.04, -.025, .03, .18, .05, .2, '#ffffff']],
    dahlia: [...square(-.39, .18, '#c79ab6'), ...both(s => [[s * .34, -.25, 0, .32, .2, .26, '#fbd9eb'], [0, -.25, s * .34, .26, .2, .32, '#edc1dc'], ...both(o => [[s * .31, -.26, o * .31, .3, .18, .3, '#deb0cb'], [s * .17, -.14, o * .17, .24, .18, .24, '#ffe5f2']])]), [0, -.08, 0, .22, .16, .22, '#f4ceab']],
    violet: [...square(-.2, .12, '#b9a3d2'), ...both(s => [[s * .23, -.1, -.24, .5, .16, .5, '#e6dbff'], [s * .29, -.13, .13, .42, .14, .42, '#c5b3e5']]), [0, -.08, .28, .58, .16, .44, '#f1deff'], [0, -.04, 0, .17, .08, .19, '#ffe4a4']],
  };
  const hex = c => '#' + c.map(v => round(v).toString(16).padStart(2, '0')).join(''), made = new Map();      // petals take the colour of their flower, times their own tint
  const bloom = (kind, colour) => { const key = kind + colour; if (!made.has(key)) made.set(key, BLOOMS[kind].map(b => ({ at: b.slice(0, 3), size: b.slice(3, 6), colour: hex(rgb(b[6]).map((v, i) => v * rgb(colour)[i] / 255)), out: hypot(b[0], b[2]) }))); return made.get(key); };
  // The same flowers for looking at from nearby, with their petals in rings: [petals, from the heart, long, wide, how far up they stand, tint], outermost first.
  const RINGS = {
    rose: [[6, .2, .32, .36, .42, '#e6c7d8'], [5, .13, .28, .32, .95, '#f8e6ef'], [3, .05, .22, .22, 1.3, '#dec0d1']], daisy: [[11, .13, .4, .13, .12, '#f4f4f4']], peony: [[8, .2, .32, .3, .3, '#dcdcdc'], [7, .15, .27, .26, .75, '#eeeeee'], [5, .08, .24, .2, 1.15, '#ffffff']],
    dahlia: [[11, .2, .32, .15, .18, '#deb0cb'], [9, .13, .27, .14, .6, '#f0cfe2'], [6, .06, .2, .12, 1.05, '#ffe5f2']], violet: [[5, .08, .42, .34, .22, '#e6dbff'], [5, .04, .2, .16, .34, '#c5b3e5']],
  }, HEART = { daisy: [.27, '#f0d79a', '#fbeec4'], violet: [.13, '#f6e3a8', '#fff6d8'] }, tinted = new Map(), tint = (a, b) => { const key = a + b; if (!tinted.has(key)) tinted.set(key, hex(rgb(a).map((v, i) => v * rgb(b)[i] / 255))); return tinted.get(key); };
  // the head of a flower at m; `open` (0 to 1) unfolds it; a `full` one is a square seen from above, as a code needs
  M.flower = (v, m, kind, colour, open, here = 1, full = false) => {
    if (open <= .02) return; if (full || kind === 'lavender') { for (const b of bloom(kind, colour)) { if (!full && abs(b.at[0] * b.at[2]) > .01) continue; const k = min(1, max(0, open * 1.7 - b.out * 1.3)), e = 1 - (1 - k) ** 3; if (e > .05) v.box(m, b.at.map((a, i) => i === 1 ? a : a * (.45 + .55 * e)), b.size.map((s, i) => i === 1 ? s : s * e), b.colour, here); } return; }
    m = move(m, 0, -.2, 0); v.box(m, [0, -.06, 0], [.2, .16, .2], tint('#8fa596', '#c9d6ff'), here); const rings = RINGS[kind], shut = 1 - open;
    rings.forEach(([n, from, long, wide, up, t], k) => { const l = long * (.35 + .65 * open), at = turn(m, 1, k * .42), stands = up + (1.45 - up) * shut * shut, near = tint(colour, t), dark = tint(near, '#cfc4dc'); for (let i = 0; i < n; i++) { const q = turn(move(turn(at, 1, i / n * Math.PI * 2), from * (.4 + .6 * open), k * .05, 0), 2, stands); v.box(q, [l * .28, 0, 0], [l * .56, .08, wide * .72], dark, here); v.box(q, [l * .72, .015, 0], [l * .5, .09, wide], near, here); v.box(q, [l * 1.02, .015, 0], [l * .18, .08, wide * .6], near, here); } });
    const c = HEART[kind]; if (c) { v.box(m, [0, .08, 0], [c[0], .14, c[0]], c[1], here); v.box(turn(m, 1, .785), [0, .08, 0], [c[0], .13, c[0]], c[1], here); v.box(m, [-.02, .16, .02], [c[0] * .45, .05, c[0] * .45], c[2], here); }
  };
  M.flower.kinds = Object.keys(BLOOMS);

  // ---- Molly ----
  // A small cat of blocks in the few colours of her drawing in molly.js: cream, stripes on the forehead and the back, dark
  // tips on the ears, a ringed tail, and her eyes closed, smiling. She walks (`step` turns her legs), sits down (`sit`),
  // hops, bats with a paw (`bat`) and reaches up (`reach`), each from 0 to 1.
  M.cat = (v, here, { step = 0, sit = 0, time = 0, gaze = [0, 0], hop = 0, bat = 0, reach = 0 }) => {
    const FUR = '#e9d8c6', LIGHT = '#fbf3e8', MARK = '#a48d80', EAR = '#6f615e', EYE = '#3f7aa3', BLUSH = '#efb0aa', NOSE = '#c27a6c';
    const s = sit * sit * (3 - 2 * sit), go = (1 - s) * (1 - hop), bob = abs(sin(step)) * .07 * go, mix = (a, b) => a + (b - a) * s, part = (m, at, size, colour) => v.box(m, at, size, colour, 1, true), root = turn(here, 2, reach * .42 + hop * .16);
    const trunk = turn(move(root, mix(0, -.1), mix(1.22, 1.02) + bob, 0), 2, s * .98); part(trunk, [0, 0, 0], [2.05, .92, .95], FUR); for (const x of [-.72, -.32, .08]) part(trunk, [x, .24, 0], [.15, .46, .99], MARK); part(trunk, [.62, -.08, 0], [.86, .82, 1.02], FUR); part(trunk, [1, -.12, 0], [.14, .6, .62], LIGHT);
    const head = turn(turn(move(root, mix(1.22, .62), mix(1.98, 2.42) + bob * .6, 0), 1, gaze[0] - .32), 2, gaze[1] + reach * .3 - bat * .18);
    part(head, [0, 0, 0], [1.16, 1.08, 1.42], FUR); for (const z of [-.24, 0, .24]) part(head, [.2, z ? .44 : .39, z], [.8, z ? .24 : .34, .1], MARK);
    for (const e of [-1, 1]) {
      const twitch = e > 0 && time % 7.9 < .22 ? .12 : 0, z = e * .45 + twitch; part(head, [-.04, .66, z], [.4, .28, .5], FUR); part(head, [-.06, .86, z + e * .04], [.32, .24, .34], EAR); part(head, [-.08, 1.05, z + e * .07], [.2, .18, .16], EAR); part(head, [.17, .7, z], [.06, .26, .22], '#e2b3a6');
      part(head, [.59, .1, e * .4], [.06, .07, .17], EYE); for (const q of [-.12, .12]) part(head, [.59, .03, e * .4 + q], [.06, .09, .07], EYE); part(head, [.59, -.18, e * .5], [.06, .11, .2], BLUSH);
    }
    part(head, [.59, -.12, 0], [.08, .1, .14], NOSE);
    for (const e of [-1, 1]) for (const front of [1, 0]) {
      const paw = front && e > 0 ? max(bat * 1.25, reach * 2.1) : 0, swing = sin(step + (e > 0 ? 0 : Math.PI) + (front ? 0 : Math.PI * .9)) * .62 * go * (paw ? 0 : 1) + (front ? .7 : -.7) * hop + paw, long = front ? mix(.86, 1.12) : mix(.86, .34), leg = turn(move(root, front ? mix(.72, .5) : mix(-.74, -.5), long + bob, e * .3), 2, swing); part(leg, [0, -long * .4, 0], [.32, long * .8, .32], '#dac7b3'); part(leg, [.06, -long + .13, 0], [.42, .26, .34], LIGHT);
      if (!front && s > .1) { part(here, [-.42, .42 * s, e * .42], [.98 * s, .72 * s, .34], '#dfcebc'); part(here, [.02, .13, e * .44], [.5 * s, .24, .32], LIGHT); }
    }
    let tail = turn(move(root, mix(-1, -.78), mix(1.5, .3) + bob, 0), 2, mix(2.05, 2.95)); for (let i = 0; i < 6; i++) { tail = turn(move(tail, i ? .36 : 0, 0, 0), 2, sin(time * 1.5 - i * .7) * .16 + mix(-.12, -.26)); part(tail, [.18, 0, 0], [.42, .24, .24], i > 4 ? EAR : FUR); part(tail, [.26, 0, 0], [.16, .26, .26], i > 4 ? EAR : MARK); }
  };

  // ---- a stage ----
  // A canvas of dots inside `box`, `tall` dots high, that calls draw(v, seconds, since the last picture, still) while it is in sight;
  // once, and again only when something changes, for whoever asked for less motion.
  M.stage = (box, { tall, draw, rate = 30 }) => {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), v = M.voxel(), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let cell = 2, t = 0, last = 0, seen = false, raf = 0; cv.setAttribute('aria-hidden', 'true'); box.prepend(cv);
    const once = dt => { v.clear(); draw(v, t, dt, still); v.show(g); }, fit = () => { if (!box.clientWidth) return; const k = devicePixelRatio || 1, c = max(1, round(2 * k)) / k, w = ceil(box.clientWidth / c), h = tall(w); if (w === v.w && h === v.h) return; cell = c; cv.width = w; cv.height = h; cv.style.width = w * c + 'px'; cv.style.height = h * c + 'px'; v.size(w, h); once(0); };
    const live = ms => { raf = seen ? requestAnimationFrame(live) : 0; if (ms - last < 1000 / rate - 2) return; const dt = min(.05, (ms - last) / 1000); last = ms; t += dt; once(dt); };
    fit(); new ResizeObserver(fit).observe(box); addEventListener('light', () => once(0)); if (!still) new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(live); } }).observe(box);
    return { v, cv, still, again: () => once(0), at: e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.x) / cell, (e.clientY - r.y) / cell]; } };
  };
})();
