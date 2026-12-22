/* meruw.dev home page: two places too rich to draw sixty times a second.
 *
 * They are painted once per visit and handed to air.js as a sheet, which gives them life: it lets them
 * sway, lights them from the star and mirrors them in the water. `lake` draws a meadow and its cypresses,
 * petal by petal; `field` sows daisies up to the horizon.
 */
(function () {
  'use strict';
  const { PI, sin, cos, min, max, abs, hypot } = Math, TAU = PI * 2;

  const dice = seed => { let s = seed; const rnd = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return [rnd, (a, b) => a + (b - a) * rnd()]; };
  const mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p), css = (c, a = 1) => `rgba(${c.map(v => Math.round(min(1, max(0, v)) * 255))},${a})`, clamp = (v, a, b) => max(a, min(b, v)), soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  // ---- a field of daisies by moonlight ----
  // Far away the flowers run together into a band of light; nearer the grass is almost black and each one
  // stands alone on its stalk. The sheet is empty above `line`, where the field begins.
  function field(W, H, { room, line, cx, S }) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), [rnd, near] = dice(67), U = H / 800; x.lineCap = 'round';
    const m = max(...room), hue = room.map(v => (v / m) ** 1.25), sky = mix(hue, [.5, .72, 1], .5), pale = mix(hue, [.94, .97, 1], .9), soil = [.022, .026, .038], leaf = mix(soil, [.16, .2, .2], .42), deep = H - line;
    const lot = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, wave = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, s1 = u * u * (3 - 2 * u), s2 = v * v * (3 - 2 * v); return (lot(i, j) * (1 - s1) + lot(i + 1, j) * s1) * (1 - s2) + (lot(i, j + 1) * (1 - s1) + lot(i + 1, j + 1) * s1) * s2; };
    // how thickly they grow at a place: in drifts, thinner the nearer they are
    const drift = (px, d) => { const z = 1 / (d + .02), a = (px - cx) / H * z; return .62 * wave(a * .32 + 9, z * .3) + .38 * wave(a * 1.1 + 3, z * .8 + 5); };
    let g = x.createLinearGradient(0, line, 0, line + deep); g.addColorStop(0, css(mix(soil, sky, .6))); g.addColorStop(.06, css(mix(soil, sky, .3))); g.addColorStop(.13, css(mix(soil, sky, .1))); g.addColorStop(.24, css(mix(soil, hue, .05))); g.addColorStop(1, css(soil)); x.fillStyle = g; x.fillRect(0, line, W, deep);

    // a daisy seen from the side it leans to; r its reach, flat how much of its face we see
    function daisy(px, py, r, flat, turn, dim) {
      const n = r < 4 * U ? 9 : 13 + Math.floor(rnd() * 5), from = rnd() * TAU, list = []; for (let i = 0; i < n; i++) list.push(from + (i + near(-.22, .22)) / n * TAU); list.sort((a, b) => sin(a) - sin(b));
      x.save(); x.translate(px, py); x.rotate(turn); x.scale(1, flat);
      for (const a of list) {
        const l = r * near(.84, 1.06) * (sin(a) < 0 ? .94 : 1.04), w = r * (n < 10 ? .22 : .165), lit = near(.72, 1.05) * (.86 + .14 * cos(a + 2)) * dim, tip = mix(sky, pale, .9).map(v => v * lit), root = mix(hue.map(v => v * .4), sky, .45).map(v => v * lit); x.save(); x.rotate(a);
        if (r > 5 * U) { const q = x.createLinearGradient(r * .12, 0, l, 0); q.addColorStop(0, css(root)); q.addColorStop(.42, css(mix(root, tip, .72))); q.addColorStop(1, css(tip)); x.fillStyle = q; } else x.fillStyle = css(mix(root, tip, .74));
        x.beginPath(); x.moveTo(r * .1, 0); x.bezierCurveTo(l * .35, -w * .7, l * .62, -w * 1.05, l * .9, -w * .62); x.quadraticCurveTo(l * 1.05, 0, l * .9, w * .62); x.bezierCurveTo(l * .62, w * 1.05, l * .35, w * .7, r * .1, 0); x.fill();
        if (r > 8 * U) { x.strokeStyle = css(root, .45); x.lineWidth = max(.4, r * .018); x.beginPath(); x.moveTo(r * .25, -w * .2); x.quadraticCurveTo(l * .6, -w * .42, l * .88, -w * .2); x.moveTo(r * .25, w * .2); x.quadraticCurveTo(l * .6, w * .4, l * .88, w * .22); x.stroke(); } x.restore();
      }
      x.restore(); const hx = px, hy = py - r * .07, hr = r * .25; x.fillStyle = css([.52 * dim, .3 * dim, .06 * dim]); x.beginPath(); x.ellipse(hx, hy + hr * .12, hr, hr * (.45 + .5 * flat), turn, 0, TAU); x.fill(); x.fillStyle = css([1 * dim, .77 * dim, .27 * dim]); x.beginPath(); x.ellipse(hx - hr * .06, hy - hr * .06, hr * .84, hr * (.36 + .44 * flat), turn, 0, TAU); x.fill();
      if (r > 8 * U) for (let i = 0; i < 26; i++) { const a = rnd() * TAU, d = hr * .8 * Math.sqrt(rnd()); x.fillStyle = css(rnd() < .5 ? [1, .9, .55] : [.72, .45, .1], .75); x.fillRect(hx + cos(a) * d, hy + sin(a) * d * (.42 + .44 * flat), r * .035, r * .035); }
    }
    // the band of light: strokes too small to be flowers any more
    for (let i = 0, n = W * H / (44 * U * U); i < n; i++) {
      const d = .0012 + .085 * Math.pow(rnd(), 1.55), px = rnd() * W, thick = drift(px, d); if (rnd() > .1 + 1.25 * soft(.2 + d * 2.2, .62 + d * 2, thick) + .5 * soft(.02, 0, d)) continue;
      const z = (.0007 + d * .046) * H * near(.6, 1.4), k = rnd(); x.fillStyle = css(k < .1 ? mix(hue, sky, .4) : mix(sky, pale, .3 + .7 * rnd()), near(.45, 1)); x.fillRect(px, line + d * H, z * near(1.3, 2.8), max(.7, z * near(.45, .8)));
    }
    // grass and flowers together, from the back to the front
    const things = [], end = deep / H * 1.08; for (let i = 0, n = W / U * 5.2; i < n; i++) things.push([1 / near(1 / .035, 1 / end) * (rnd() < .5 ? 1 : near(1, 2.2)), 0]); for (let i = 0, n = W / U * 1.25; i < n; i++) things.push([1 / near(1 / .05, 1 / end), 1]); things.sort((a, b) => a[0] - b[0]);
    for (const [d, kind] of things) {
      const px = near(-.02, 1.02) * W, py = line + d * H, k = d * H; if (py > H * 1.08) continue; const t = min(1, d / .42);
      if (!kind) { for (let i = 0; i < 3; i++) { const l = k * near(.12, .34), b = near(-.5, .5) * l, qx = px + near(-.12, .12) * k, c = mix(leaf, mix(sky, [.5, .6, .55], .4), rnd() ** 4 * .5 * (1 - .5 * t)); x.strokeStyle = css(c, near(.25, .7)); x.lineWidth = max(.5, k * near(.004, .011)); x.beginPath(); x.moveTo(qx, py + l * .4); x.quadraticCurveTo(qx + b * .2, py - l * .3, qx + b, py - l * .62); x.stroke(); } continue; }
      const thick = drift(px, d); if (rnd() > soft(.34 + .3 * t, .74 + .16 * t, thick) * (1.15 - .75 * t) + .03) continue; const r = k * near(.05, .078) * (d < .12 ? 1.15 : 1), flat = near(.3, .72), fall = near(-.35, .35), l = k * near(.3, .55), qy = py - k * near(0, .08);
      x.strokeStyle = css(mix(leaf, [.24, .33, .26], .35), .8); x.lineWidth = max(.5, k * .008); x.beginPath(); x.moveTo(px, qy); x.quadraticCurveTo(px - fall * l * .1, qy + l * .5, px + fall * l * .5, qy + l); x.stroke(); if (k > 90 * U) { x.beginPath(); for (let i = 1; i < 4; i++) { const v = i / 4, e = i % 2 ? 1 : -1, ax = px + fall * l * .4 * v * v, ay = qy + l * v; x.moveTo(ax, ay); x.quadraticCurveTo(ax + e * k * .03, ay - k * .02, ax + e * k * .05, ay - k * .05); } x.stroke(); }
      daisy(px, qy, r, flat, fall * .8, near(.78, 1));
    }
    // seeds and petals caught in the wind: short strokes of light
    for (let i = 0; i < W / U * .7; i++) { const d = near(.05, end), px = rnd() * W, l = (1.4 + d * 13) * U * near(.4, 1.3), a = -1.05 + near(-.45, .45); x.strokeStyle = css(mix(sky, pale, near(.5, 1)), near(.35, .95)); x.lineWidth = max(.6, (.6 + d * 2.6) * U * near(.5, 1)); const py = line + d * H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + cos(a) * l, py + sin(a) * l); x.stroke(); }
    return cv;
  }

  // ---- a meadow at the edge of the water ----
  // W, H in pixels of the sheet; line: where the water begins, in pixels; one, two, room as in air.js
  function lake(W, H, { room, one, two, line, cx, S, left }) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.lineCap = x.lineJoin = 'round';
    const [rnd, near] = dice(41);
    const U = H / 800, peak = max(...room), hue = room.map(v => v / peak), haze = mix(mix(room, one, .35), [0, 0, 0], .35), night = room.map(v => v * .1);
    // cypresses: flames of dark, paler the farther they stand
    function cypress(px, h, w, far) {
      const c = mix(night, haze, far * .62), g = x.createLinearGradient(0, line - h, 0, line); g.addColorStop(0, css(c, .96)); g.addColorStop(.75, css(mix(c, haze, .18), .96)); g.addColorStop(1, css(mix(c, haze, .5), .7)); x.fillStyle = g; x.beginPath(); x.moveTo(px, line - h);
      for (const side of [1, -1]) for (let i = 0; i <= 46; i++) { const t = side > 0 ? i / 46 : 1 - i / 46, wide = w * Math.pow(sin(PI * Math.pow(t * .93 + .015, .62)), .8) * (t < .05 ? t * 12 : 1); x.lineTo(px + side * (wide * (.86 + .2 * rnd()) + .6), line - h + h * t - rnd() * 5 * U); }
      x.fill(); x.strokeStyle = css(mix(c, haze, .3), .35); x.lineWidth = .8 * U; for (let i = 0; i < h / (3.2 * U); i++) { const t = rnd(), wide = w * Math.pow(sin(PI * Math.pow(t * .93 + .015, .62)), .8), qx = px + near(-.85, .85) * wide, qy = line - h + h * t; x.beginPath(); x.moveTo(qx, qy + 5 * U); x.quadraticCurveTo(qx + near(-1, 1) * U, qy, qx + near(-2, 2) * U, qy - near(5, 12) * U); x.stroke(); }
    }
    for (const [px, h, w, far] of [[.05, .27, .013, .8], [.085, .34, .016, .7], [.115, .24, .012, .85], [.2, .2, .011, .95], [.79, .3, .014, .8], [.835, .47, .021, .45], [.875, .56, .025, .3], [.915, .43, .02, .5], [.95, .33, .016, .7]]) cypress(px * W, h * H * (W < H ? .78 : 1), w * min(H * 1.1, W * .72), far);
    const veil = x.createLinearGradient(0, line - H * .2, 0, line); veil.addColorStop(0, css(haze, 0)); veil.addColorStop(1, css(mix(haze, one, .25), .42)); x.fillStyle = veil; x.fillRect(0, line - H * .2, W, H * .2);

    // one open flower, seen at a slant: notched petals with their folds, a crown of stamens
    function flower(px, py, r, c, dim, a) {
      x.save(); x.translate(px, py); x.rotate(a); x.scale(1, near(.42, .95)); const n = rnd() < .5 ? 8 : 9, from = rnd() * TAU, dark = mix(c, night, .72);
      for (let i = 0; i < n; i++) {
        x.save(); x.rotate(from + i / n * TAU + near(-.08, .08)); const l = r * near(.86, 1.1), w = l * .34, g = x.createLinearGradient(0, 0, l, 0); g.addColorStop(0, css(mix(dark, c, .2), dim)); g.addColorStop(.45, css(mix(dark, c, .72), dim)); g.addColorStop(1, css(mix(c, [1, 1, 1], .22), dim)); x.fillStyle = g;
        x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .3, -w * .5, l * .55, -w * 1.15, l * .94, -w * .62); x.lineTo(l * .9, -w * .2); x.lineTo(l, 0); x.lineTo(l * .9, w * .24); x.lineTo(l * .95, w * .6); x.bezierCurveTo(l * .55, w * 1.15, l * .3, w * .5, 0, 0); x.fill();
        if (r > 4 * U) { x.strokeStyle = css(mix(c, [1, 1, 1], .6), .4 * dim); x.lineWidth = max(.4, r * .03); x.beginPath(); for (const k of [-.45, 0, .45]) { x.moveTo(l * .16, w * k * .3); x.quadraticCurveTo(l * .55, w * k * 1.2, l * .9, w * k * .95); } x.stroke(); } x.restore();
      }
      const m = r * .2; x.fillStyle = css(mix([.55, .3, .08], night, .3), dim); x.beginPath(); x.arc(0, 0, m, 0, TAU); x.fill(); for (let i = 0; i < 16; i++) { const q = rnd() * TAU, d = m * near(.3, 1.25); x.fillStyle = css(mix([1, .78, .3], [1, 1, .8], rnd()), dim); x.fillRect(cos(q) * d - r * .025, sin(q) * d - r * .025, r * .055, r * .055); } x.restore();
    }
    // stalks in rows, the far ones hazy; flowers at their tips, fine leaves along them
    const white = mix([1, .97, .92], one, .14), rose = mix(two, [.78, .16, .42], .5), tones = [white, white, white, mix(white, two, .35), rose, mix(rose, white, .4)], rows = 6;
    for (let row = 0; row < rows; row++) {
      const t = row / (rows - 1), dim = .42 + .58 * t, count = W / U / (13 - 3.4 * t), leafy = mix(mix(haze, [.16, .22, .1], .45 + .3 * t), night, .1 + .28 * t);
      for (let i = 0; i < count; i++) {
        const px = near(-.02, 1.02) * W, away = min(1, abs(px - cx) / S / 1.7), tall = (.32 + .68 * away) * H * (.25 - .12 * t) * near(.34, 1.15), foot = line - (1 - t) * 7 * U, bow = near(-.3, .3) * tall, r = near(3.4, 6.4) * U * (.8 + 1.15 * t) * (rnd() < .1 ? 1.5 : 1), tx = px + bow, ty = foot - tall;
        x.strokeStyle = css(leafy, .55 + .4 * t); x.lineWidth = (.55 + .45 * t) * U; x.beginPath(); x.moveTo(px, foot); x.quadraticCurveTo(px + bow * .15, foot - tall * .55, tx, ty); x.stroke();
        x.lineWidth *= .7; x.beginPath(); for (let k = 0; k < 5; k++) { const u = near(.1, .85), qx = px + bow * u * u, qy = foot - tall * u, d = rnd() < .5 ? -1 : 1, l = near(5, 13) * U * (1.2 - u * .6); for (let m = 1; m < 4; m++) { x.moveTo(qx, qy); x.quadraticCurveTo(qx + d * l * .4 * m / 3, qy - l * .3, qx + d * l * m / 3, qy - l * near(.2, 1)); } } x.stroke();
        const k = rnd(); if (k < .74) flower(tx, ty, r, tones[Math.floor(rnd() * tones.length)], dim, near(-.5, .5)); else if (k < .9) { x.fillStyle = css(mix(tones[Math.floor(rnd() * 6)], leafy, .35), dim); x.beginPath(); x.ellipse(tx, ty, r * .3, r * .5, bow * .004, 0, TAU); x.fill(); }
      }
    }
    // the bank: a dark ragged line where the grass meets the water
    x.fillStyle = css(night, 1); x.beginPath(); x.moveTo(0, line + 2); for (let px = 0; px <= W; px += 2.2 * U) x.lineTo(px, line - (3.5 + 2 * sin(px / U * .011) + rnd() * (rnd() < .12 ? 9 : 3.4)) * U); x.lineTo(W, line + 2); x.fill();
    return cv;
  }
  window.MERUW = window.MERUW || {}; window.MERUW.skies = { lake, field };
})();
