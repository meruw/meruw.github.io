/* meruw.dev home page: what the cat dreams.
 *
 * Asleep, the cat lets go of a thread of stardust. It climbs into the sky and gathers into creatures:
 * their stars first, one by one, then the threads between them, then a body of faint light. A few of
 * them swim there at a time, slowly, and come apart into dust again. Nothing here draws: paint()
 * fills a buffer with grains, and air.js sprays them into the sky together with everything else.
 *
 * Everything is measured in window heights, y pointing down. Creatures face right in their own space.
 */
(function () {
  'use strict';
  const { min, max, abs, hypot, sin, cos, exp, random, floor, PI } = Math, TAU = PI * 2;
  const clamp = (v, a, b) => max(a, min(b, v)), soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const GRAIN = 0, STAR = 1, HAZE = 2, FIELDS = 6, MOST = 14000;

  const ring = (cx, cy, rx, ry, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, x = cos(a) * rx, y = sin(a) * ry; return [cx + x * cos(turn) - y * sin(turn), cy + x * sin(turn) + y * cos(turn)]; });
  const mirror = p => p.map(([x, y]) => [-x, y]);
  const fry = (x, y, s) => ({ shut: true, bare: 4, p: [[1, 0], [.4, -.34], [-.3, -.22], [-.95, -.42], [-.7, 0], [-.95, .42], [-.3, .22], [.4, .34]].map(([a, b]) => [x + a * s, y + b * s]) });
  const moon = () => { const p = []; for (let i = 0; i <= 8; i++) { const a = -.95 - (TAU - 1.9) * i / 8; p.push([cos(a) * .86, sin(a) * .86]); } for (let i = 1; i < 5; i++) { const a = .98 + (TAU - 1.96) * i / 5; p.push([.3 + cos(a) * .66, sin(a) * .66]); } return p; };
  const wing = [[.04, -.1], [.3, -.58], [.78, -.8], [.98, -.5], [.72, -.1], [.08, .04]], under = [[.06, .06], [.6, .08], [.72, .42], [.42, .74], [.14, .42]];

  // lines: a shape is shut and holds light, a line is open and does not. box: half its width and height. bare: only every so many points are stars, and no threads. few: a star only at its end.
  const KINDS = {
    koi: { box: [1.1, .55], size: 1, swims: .011, eye: [.68, -.07], lines: [
      { shut: true, p: [[1, .02], [.62, -.27], [.08, -.35], [-.4, -.17], [-.64, -.04], [-1.12, -.46], [-.9, .02], [-1.06, .48], [-.62, .1], [-.32, .24], [.12, .33], [.64, .23]] },
      { p: [[.22, -.35], [-.06, -.62], [-.34, -.2]] }, { p: [[.3, .31], [.02, .62], [-.1, .3]] }],
      move: (x, y, t) => { const b = (1.05 - x) / 2.1; return [x, y + (.015 + .15 * b * b) * sin(x * 2.7 + t * 1.9)]; } },
    whale: { box: [1.2, .72], size: 1.35, swims: .008, eye: [.6, .05], lines: [
      { shut: true, p: [[1, .02], [.86, -.28], [.36, -.43], [-.2, -.34], [-.62, -.16], [-.86, -.3], [-1.24, -.44], [-1.02, -.58], [-.8, -.72], [-.72, -.3], [-.52, .1], [-.05, .32], [.48, .35], [.9, .22]] },
      { p: [[.3, .32], [.02, .68], [-.12, .3]] }, { p: [[.97, .08], [.66, .16], [.4, .1]] }, { p: [[.42, -.46], [.38, -.74], [.18, -.84]] }, { p: [[.44, -.46], [.5, -.76], [.72, -.82]] }],
      move: (x, y, t) => { const b = clamp((.5 - x) / 1.7, 0, 1); return [x, y + .02 * sin(t * .8) + .16 * b * b * sin(x * 1.6 + t * 1.1)]; } },
    jelly: { box: [.6, .95], size: .95, swims: .003, lift: -.003, lines: [
      { shut: true, p: [[-.54, -.14], [-.5, -.5], [-.24, -.8], [.24, -.8], [.5, -.5], [.54, -.14], [.28, -.24], [0, -.13], [-.28, -.24]] },
      ...[-.38, -.13, .13, .38].map((x, i) => ({ p: [[x, -.16], [x * 1.12, .16], [x * .95, .46], [x * 1.15, .78 + .14 * (i % 2)]], few: true }))],
      move: (x, y, t) => { const d = max(0, y + .16), p = sin(t * 1.25); return [x * (1 + .07 * p * (y < 0 ? 1 : .6)) + d * .22 * sin(t * 1.1 - y * 4.2 + x * 2), y - .03 * p]; } },
    butterfly: { box: [1, .85], size: .72, swims: .006, lift: -.003, lines: [
      { shut: true, p: wing }, { shut: true, p: mirror(wing) }, { shut: true, p: under }, { shut: true, p: mirror(under) }, { p: [[0, -.22], [0, .12], [0, .44]] }, { p: [[0, -.22], [.12, -.56], [.3, -.72]] }, { p: [[0, -.22], [-.12, -.56], [-.3, -.72]] }],
      move: (x, y, t) => { const f = .66 + .34 * sin(t * 2.3); return [x * f, y - abs(x) * (1 - f) * .35 + .04 * sin(t * 2.3 + 1)]; } },
    moon: { box: [.9, .9], size: .74, swims: 0, still: true, lines: [{ shut: true, p: moon() }, { shut: true, bare: 9, p: ring(.42, -.04, .1, .1, 8) }], move: (x, y, t) => { const a = .07 * sin(t * .5); return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)]; } },
    paw: { box: [.85, .85], size: .7, swims: 0, still: true, lines: [{ shut: true, p: [[-.44, .42], [-.36, .08], [0, -.1], [.36, .08], [.44, .42], [.2, .62], [0, .54], [-.2, .62]] }, { shut: true, bare: 4, p: ring(-.62, -.14, .14, .2, 8, -.4) }, { shut: true, bare: 4, p: ring(-.24, -.5, .15, .22, 8, -.1) }, { shut: true, bare: 4, p: ring(.24, -.5, .15, .22, 8, .1) }, { shut: true, bare: 4, p: ring(.62, -.14, .14, .2, 8, .4) }],
      move: (x, y, t) => { const s = 1 + .03 * sin(t * 1.3); return [x * s, y * s]; } },
    shoal: { box: [1.1, .6], size: .85, swims: .016, lines: [fry(.7, -.2, .3), fry(.05, .22, .24), fry(-.12, -.34, .2), fry(-.66, .02, .22), fry(-.6, .5, .16)], move: (x, y, t) => [x + .03 * sin(t * .9 + y * 9), y + .035 * sin(x * 7 + t * 3.1) + .03 * sin(t * .7 + x * 2)] }
  };

  // a smooth line through the points, eight steps for each stretch
  function bend(p, shut) {
    const n = p.length, at = i => shut ? p[(i + n) % n] : p[clamp(i, 0, n - 1)], out = [];
    for (let i = 0; i < (shut ? n : n - 1); i++) for (let k = 0; k < 8; k++) { const u = k / 8, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u))); }
    if (!shut) out.push(p[n - 1]); return out;
  }
  const inside = (q, x, y) => { let on = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) on = !on; return on; };
  const jolt = () => (random() + random() + random() - 1.5) / 1.5;

  // A creature as grains: x, y, size, light, hue, what it is, when it arrives (0 to 1), its own chance
  const made = {};
  function make(name) {
    if (made[name]) return made[name];
    const g = [], k = KINDS[name], total = k.lines.reduce((s, l) => s + l.p.length, 0); let first = 0;
    const add = (x, y, size, light, hue, what, when) => g.push(x, y, size, light, hue, what, when, random());
    for (const { p, shut, bare, few } of k.lines) {
      const n = p.length, q = bend(p, shut);
      p.forEach(([x, y], i) => {
        const when = (first + i) / total, big = random(); if (bare && i % bare) return;
        if (shut || i === n - 1 || !few && i) add(x, y, big > .74 ? 40 : big > .4 ? 26 : 17, big > .74 ? 1 : .85, random(), STAR, when);
        const to = shut ? p[(i + 1) % n] : p[i + 1]; if (!to || bare) return;
        const len = hypot(to[0] - x, to[1] - y); for (let s = .05; s < len - .04; s += .017) { const u = s / len; add(x + (to[0] - x) * u + jolt() * .004, y + (to[1] - y) * u + jolt() * .004, 1.6 + .8 * random(), .26 + .3 * random(), .2 + .5 * when, GRAIN, when + u / total); }
      });
      // lit from above, like a glass figure: the upper rim gathers the light, the inside stays almost clear
      const wide = clamp(min(...[0, 1].map(j => max(...p.map(v => v[j])) - min(...p.map(v => v[j])))) / .62, .3, 1), glow = 1 + .9 * (1 - wide);      // small shapes: a thinner light, a little stronger
      const spin = shut && q.reduce((a, v, i) => { const w = q[(i + 1) % q.length]; return a + v[0] * w[1] - w[0] * v[1]; }, 0) > 0 ? 1 : -1;
      for (let i = 0; i < q.length; i++) {
        const a = q[i], b = q[i + 1] || (shut ? q[0] : a), dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy) || 1, nx = -dy / len * spin, ny = dx / len * spin, lit = shut ? .16 + .84 * soft(-.5, .95, nx * .35 + ny * .94) : .5;      // n points inward
        for (let m = 0; m < len * (shut ? 170 : 60); m++) { const u = random(), w = shut ? m % 3 ? .2 * wide * random() ** 2.2 : jolt() * .006 : jolt() * .02; add(a[0] + dx * u + nx * w, a[1] + dy * u + ny * w, 1.2 + 1.3 * random() ** 3, (.12 + .5 * random()) * lit * glow * exp(-max(w, 0) / (.08 * wide)) * (m % 3 ? 1 : 1.5), i / q.length, GRAIN, .3 + .7 * random()); }
        if (shut && i % (wide < .5 ? 4 : 2) === 0) add(a[0] + nx * .08 * wide, a[1] + ny * .08 * wide, (.14 + .08 * random()) * wide, .07 * lit * glow, i / q.length, HAZE, .5 + .5 * random());
      }
      if (shut) {
        const xs = p.map(v => v[0]), ys = p.map(v => v[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), area = (x1 - x0) * (y1 - y0);
        for (let i = 0; i < (wide < .5 ? 1400 : 560) * area; i++) { const x = x0 + (x1 - x0) * random(), y = y0 + (y1 - y0) * random(), up = (y1 - y) / (y1 - y0); if (inside(q, x, y)) { add(x, y, 1.1 + 1.6 * random() ** 4, (.06 + .2 * up * up) * (.4 + 1.2 * random()), .5 + .5 * x, GRAIN, .3 + .7 * random()); if (i % 9 === 0) add(x, y, (.22 + .14 * random()) * wide, .02 + .05 * up * up, .5 + .5 * x, HAZE, .5 + .5 * random()); } }
      }
      first += n;
    }
    if (k.eye) add(...k.eye, 17, 1, .1, STAR, .95);
    return made[name] = Float32Array.from(g);
  }

  const buf = new Float32Array(MOST * FIELDS), shown = []; let bag = [], nextAt = 0, asleep = false;
  function draw_(names) { if (!bag.length) { bag = names.slice(); for (let i = bag.length; i--;) { const j = floor(random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); }

  // Look for a good place: in the open sky, clear of the words, partly behind the cat at most.
  function place(name, env) {
    const k = KINDS[name], { asp, hor, cx, cy, S, text } = env; let best = null, top = -.55;
    for (let i = 0; i < 160; i++) {
      const r = k.size * (.085 + .07 * random()) * env.roomy, w = k.box[0] * r, h = k.box[1] * r, x = random() * asp, y = random() * hor; let v = r * 4 / k.size + random() * .12 ;
      v -= 7 * (max(0, w * .8 - x) + max(0, x + w * .8 - asp) + max(0, h - y + .015) + max(0, y + h + .02 - hor));
      const over = (right, y0, y1) => { const dx = right + (env.roomy < 1 ? .02 : .11) - (x - w), dy = min(y + h - y0, y1 - (y - h)); if (dx > 0 && dy > 0) v -= 1 + 8 * min(dx, dy); }; over(text[0], 0, text[2]); over(env.names, text[3], 1);
      const d = hypot((x - cx) / (S * .95 + w * .85), (y - cy) / (S * 1.05 + h * .85)); if (d < 1) v -= (1 - d) * 5;
      for (const o of shown) { const e = max(abs(x - o.at[0]) / (w + o.w), abs(y - o.at[1]) / (h + o.h)); if (e < 1.15) v -= 1 + (1.15 - e) * 4; }
      if (v > top) { top = v; best = { name, x, y, r, w, h }; }
    }
    return best;
  }

  // Returns how much there is to see; the grains are in `buf`: x, y, size in pixels of an 800 px window, light, hue, what
  function paint(t, env) {
    if (env.asleep && !asleep) nextAt = t + 1.1;
    if (!env.asleep && asleep) shown.forEach(o => { if (!o.end) { o.end = t; o.quick = true; } });      // it woke up: they burst into dust
    asleep = env.asleep;
    if (asleep && t > nextAt && shown.length < env.most) {
      const o = place(draw_(Object.keys(KINDS)), env); nextAt = t + (o ? 2.6 : .4);
      if (o) shown.push(Object.assign(o, { at: [o.x, o.y], g: make(o.name), t0: t, life: 17 + random() * 8, end: 0, side: o.x > env.asp * .5 ? -1 : 1, lean: KINDS[o.name].still ? (random() - .5) * .5 : (random() - .5) * .3, phase: random() * 9, bow: (random() - .5) * .5 }));
    }
    let n = 0;
    for (let q = shown.length; q--;) {
      const o = shown[q], k = KINDS[o.name], age = t - o.t0; if (!o.end && age > o.life) o.end = t;
      const gone = o.end ? t - o.end : -1, fall = o.quick ? 1.1 : 3; if (gone > fall * 1.5) { shown.splice(q, 1); continue; }
      const go = age * k.swims * o.side, ox = o.x + go, oy = o.y + age * (k.lift || 0) + .006 * sin(t * .6 + o.phase), c = cos(o.lean * o.side), s = sin(o.lean * o.side), run = (age * .085 + o.phase) % 1; o.at = [ox, oy];
      const mx = env.from[0], my = env.from[1], bx = (mx + ox) / 2 + o.bow * abs(oy - my), by = min(my, oy) - .1 - .1 * abs(ox - mx);
      for (let i = 0, g = o.g; i < g.length && n < MOST; i += 8) {
        const x = g[i], y = g[i + 1], size = g[i + 2], light = g[i + 3], hue = g[i + 4], what = g[i + 5], when = g[i + 6], luck = g[i + 7];
        const e0 = what === HAZE ? +(age > 3.8) : clamp((age - when * 3.2 - luck * .7) / 2.5, 0, 1); if (!e0) continue; const e = e0 * e0 * (3 - 2 * e0), way = 1 - e;      // the glow does not travel, it wakes up all at once
        const [lx, ly] = k.move(x, y, t + o.phase), fx = lx * o.r * o.side, fy = ly * o.r; let px = ox + fx * c - fy * s, py = oy + fx * s + fy * c, a = light, z = size;
        if (way > 0) {                              // on its way up from the cat, in one winding thread
          const b0 = way * way, b1 = 2 * way * e, b2 = e * e, w = way * e * 4, u = e * 9 + o.phase; px = mx * b0 + bx * b1 + px * b2 + w * (.02 * sin(u) + .028 * (luck - .5)); py = my * b0 + by * b1 + py * b2 + w * (.012 * cos(u * 1.3) + .028 * (hue - .5));
          a *= soft(0, .12, e) * (what === GRAIN ? 1 + .8 * w : 1); if (what === STAR) { z *= .22 + .78 * soft(.86, 1, e); }
        }
        if (what === HAZE) a *= soft(3.8, 8, age);
        else if (what === STAR) { const lit = age - when * 3.2 - luck * .7 - 2.4; if (lit > 0) { const f = exp(-lit * 2.4); a *= 1 + f; z *= 1 + .9 * f; } a *= .68 + .32 * sin(t * (.9 + 1.6 * luck) + luck * 40); }
        else { a *= .66 + .34 * sin(t * (1 + 2.4 * luck) + luck * 60); const d = abs(when - run); a *= 1 + 1.3 * exp(-d * d * 260); }      // a light runs along the threads
        if (gone >= 0) { const f = clamp((gone - luck * fall * .45) / fall, 0, 1); if (f >= 1) continue; const far = f * (2 - f), v = o.quick ? .16 : .07, an = luck * 37 + hue * 9; px += far * v * (cos(an) * .7 + .5 + (o.quick ? fx / o.r * .5 : 0)); py += far * v * (sin(an) * .6 - .35) + (o.quick ? f * f * .06 : 0); a *= (1 - f) * (1 - f); if (what !== GRAIN) z *= 1 - .5 * f; }
        const j = n++ * FIELDS; buf[j] = px; buf[j + 1] = py; buf[j + 2] = what === HAZE ? z * o.r * 800 * 2 : z * (what === STAR ? .55 + o.r * 3.2 : 1); buf[j + 3] = a; buf[j + 4] = clamp(hue + .35 * sin(t * .5 + x * 2 + o.phase), 0, 1); buf[j + 5] = what;
      }
    }
    return n;
  }
  window.MERUW = window.MERUW || {}; window.MERUW.dreams = { paint, buf, FIELDS, MOST, KINDS, shown, make };
})();
